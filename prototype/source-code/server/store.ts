import type { Firestore, Transaction } from 'firebase-admin/firestore';

export interface DocRefLike {
  collection: string;
  id: string;
}

export interface TransactionContext {
  get<T>(collection: string, id: string): Promise<T | null>;
  set<T extends Record<string, unknown>>(collection: string, id: string, data: T): void;
  delete(collection: string, id: string): void;
}

export interface BatchWriteOp {
  type: 'set' | 'delete';
  collection: string;
  id: string;
  data?: Record<string, unknown>;
}

export interface MuseumDataStore {
  getDoc<T>(collection: string, id: string): Promise<T | null>;
  getDocsByIds<T>(collection: string, ids: string[]): Promise<Map<string, T>>;
  queryEqualLimitOne<T>(collection: string, field: string, value: string): Promise<T | null>;
  queryEqual<T>(collection: string, field: string, value: string, limit?: number): Promise<T[]>;
  listAllDocs<T>(collection: string, limit?: number): Promise<T[]>;
  runTransaction<R>(fn: (tx: TransactionContext) => Promise<R>): Promise<R>;
  deleteWhereLessThan(collection: string, field: string, threshold: string): Promise<number>;
  clearCollections(collections: string[]): Promise<void>;
  commitBatches(ops: BatchWriteOp[]): Promise<void>;
}

const MAX_BATCH_OPS = 400; // Safely under Firestore's 500-operation batch limit

export class FirestoreDataStore implements MuseumDataStore {
  private readonly db: Firestore;

  constructor(db: Firestore) {
    this.db = db;
  }

  async getDoc<T>(collection: string, id: string): Promise<T | null> {
    const snap = await this.db.collection(collection).doc(id).get();
    return snap.exists ? (snap.data() as T) : null;
  }

  async getDocsByIds<T>(collection: string, ids: string[]): Promise<Map<string, T>> {
    const map = new Map<string, T>();
    if (ids.length === 0) return map;
    const refs = ids.map((id) => this.db.collection(collection).doc(id));
    const snaps = await this.db.getAll(...refs);
    for (const snap of snaps) {
      if (snap.exists) {
        map.set(snap.id, snap.data() as T);
      }
    }
    return map;
  }

  async queryEqualLimitOne<T>(
    collection: string,
    field: string,
    value: string,
  ): Promise<T | null> {
    const snap = await this.db
      .collection(collection)
      .where(field, '==', value)
      .limit(1)
      .get();
    if (snap.empty) return null;
    return snap.docs[0].data() as T;
  }

  async queryEqual<T>(
    collection: string,
    field: string,
    value: string,
    limit: number = 500,
  ): Promise<T[]> {
    const snap = await this.db
      .collection(collection)
      .where(field, '==', value)
      .limit(limit)
      .get();
    return snap.docs.map((doc) => doc.data() as T);
  }

  async listAllDocs<T>(collection: string, limit: number = 500): Promise<T[]> {
    const snap = await this.db.collection(collection).limit(limit).get();
    return snap.docs.map((doc) => doc.data() as T);
  }

  async runTransaction<R>(fn: (tx: TransactionContext) => Promise<R>): Promise<R> {
    return this.db.runTransaction(async (fsTx: Transaction) => {
      const ctx: TransactionContext = {
        get: async <T>(collection: string, id: string): Promise<T | null> => {
          const ref = this.db.collection(collection).doc(id);
          const snap = await fsTx.get(ref);
          return snap.exists ? (snap.data() as T) : null;
        },
        set: <T extends Record<string, unknown>>(
          collection: string,
          id: string,
          data: T,
        ) => {
          const ref = this.db.collection(collection).doc(id);
          fsTx.set(ref, data);
        },
        delete: (collection: string, id: string) => {
          const ref = this.db.collection(collection).doc(id);
          fsTx.delete(ref);
        },
      };
      return fn(ctx);
    });
  }

  async deleteWhereLessThan(
    collection: string,
    field: string,
    threshold: string,
  ): Promise<number> {
    let totalDeleted = 0;
    while (true) {
      const snap = await this.db
        .collection(collection)
        .where(field, '<', threshold)
        .limit(MAX_BATCH_OPS)
        .get();
      if (snap.empty) break;
      const batch = this.db.batch();
      for (const doc of snap.docs) {
        batch.delete(doc.ref);
      }
      await batch.commit();
      totalDeleted += snap.size;
      if (snap.size < MAX_BATCH_OPS) break;
    }
    return totalDeleted;
  }

  async clearCollections(collections: string[]): Promise<void> {
    for (const col of collections) {
      while (true) {
        const snap = await this.db.collection(col).limit(MAX_BATCH_OPS).get();
        if (snap.empty) break;
        const batch = this.db.batch();
        for (const doc of snap.docs) {
          batch.delete(doc.ref);
        }
        await batch.commit();
        if (snap.size < MAX_BATCH_OPS) break;
      }
    }
  }

  async commitBatches(ops: BatchWriteOp[]): Promise<void> {
    for (let i = 0; i < ops.length; i += MAX_BATCH_OPS) {
      const slice = ops.slice(i, i + MAX_BATCH_OPS);
      const batch = this.db.batch();
      for (const op of slice) {
        const ref = this.db.collection(op.collection).doc(op.id);
        if (op.type === 'set' && op.data) {
          batch.set(ref, op.data);
        } else if (op.type === 'delete') {
          batch.delete(ref);
        }
      }
      await batch.commit();
    }
  }
}

/**
 * Deterministic in-memory transactional store mirroring Firestore semantics
 * (reads-before-writes, atomic commit/rollback, serialized transactions) for fast unit tests.
 */
export class InMemoryDataStore implements MuseumDataStore {
  private readonly collections = new Map<string, Map<string, Record<string, unknown>>>();
  private txChain: Promise<unknown> = Promise.resolve();

  private getCol(name: string): Map<string, Record<string, unknown>> {
    let col = this.collections.get(name);
    if (!col) {
      col = new Map();
      this.collections.set(name, col);
    }
    return col;
  }

  private clone<T>(val: T): T {
    return structuredClone(val);
  }

  async getDoc<T>(collection: string, id: string): Promise<T | null> {
    const val = this.getCol(collection).get(id);
    return val ? (this.clone(val) as T) : null;
  }

  async getDocsByIds<T>(collection: string, ids: string[]): Promise<Map<string, T>> {
    const out = new Map<string, T>();
    const col = this.getCol(collection);
    for (const id of ids) {
      const val = col.get(id);
      if (val) out.set(id, this.clone(val) as T);
    }
    return out;
  }

  async queryEqualLimitOne<T>(
    collection: string,
    field: string,
    value: string,
  ): Promise<T | null> {
    const col = this.getCol(collection);
    for (const doc of col.values()) {
      if (doc[field] === value) {
        return this.clone(doc) as T;
      }
    }
    return null;
  }

  async queryEqual<T>(
    collection: string,
    field: string,
    value: string,
    limit: number = 500,
  ): Promise<T[]> {
    const col = this.getCol(collection);
    const out: T[] = [];
    for (const doc of col.values()) {
      if (doc[field] === value) {
        out.push(this.clone(doc) as T);
        if (out.length >= limit) break;
      }
    }
    return out;
  }

  async listAllDocs<T>(collection: string, limit: number = 500): Promise<T[]> {
    const col = this.getCol(collection);
    const out: T[] = [];
    for (const doc of col.values()) {
      out.push(this.clone(doc) as T);
      if (out.length >= limit) break;
    }
    return out;
  }

  async runTransaction<R>(fn: (tx: TransactionContext) => Promise<R>): Promise<R> {
    const execute = async (): Promise<R> => {
      const pendingOps: BatchWriteOp[] = [];
      let hasWritten = false;
      const ctx: TransactionContext = {
        get: async <T>(collection: string, id: string): Promise<T | null> => {
          if (hasWritten) {
            throw new Error('Firestore transactions require all reads before writes');
          }
          return this.getDoc<T>(collection, id);
        },
        set: <T extends Record<string, unknown>>(
          collection: string,
          id: string,
          data: T,
        ) => {
          hasWritten = true;
          pendingOps.push({ type: 'set', collection, id, data: this.clone(data) });
        },
        delete: (collection: string, id: string) => {
          hasWritten = true;
          pendingOps.push({ type: 'delete', collection, id });
        },
      };

      const result = await fn(ctx);
      // Commit atomically only if fn succeeded
      for (const op of pendingOps) {
        const col = this.getCol(op.collection);
        if (op.type === 'set' && op.data) {
          col.set(op.id, this.clone(op.data));
        } else if (op.type === 'delete') {
          col.delete(op.id);
        }
      }
      return result;
    };

    const next = this.txChain.then(execute, execute);
    this.txChain = next.catch(() => undefined);
    return next;
  }

  async deleteWhereLessThan(
    collection: string,
    field: string,
    threshold: string,
  ): Promise<number> {
    const col = this.getCol(collection);
    let deleted = 0;
    for (const [id, doc] of Array.from(col.entries())) {
      const v = doc[field];
      if (typeof v === 'string' && v < threshold) {
        col.delete(id);
        deleted++;
      }
    }
    return deleted;
  }

  async clearCollections(collections: string[]): Promise<void> {
    for (const col of collections) {
      this.getCol(col).clear();
    }
  }

  async commitBatches(ops: BatchWriteOp[]): Promise<void> {
    for (const op of ops) {
      const col = this.getCol(op.collection);
      if (op.type === 'set' && op.data) {
        col.set(op.id, this.clone(op.data));
      } else if (op.type === 'delete') {
        col.delete(op.id);
      }
    }
  }

  // Test inspection helpers
  listCollection(collection: string): Array<{ id: string; data: Record<string, unknown> }> {
    return Array.from(this.getCol(collection).entries()).map(([id, data]) => ({
      id,
      data: this.clone(data),
    }));
  }
}
