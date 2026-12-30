import { getAdminFirestore } from './firebaseAdmin.ts';
import { MuseumService } from './museumService.ts';
import { FirestoreDataStore, InMemoryDataStore, type MuseumDataStore } from './store.ts';

/**
 * The prototype keeps its data in the server's memory, so it needs no database and no
 * database permissions. Every restart begins again with the sample day.
 * Set DATA_STORE=firestore to save the data in the Firebase project instead.
 */
export async function openDataStore(
  kind = process.env.DATA_STORE,
): Promise<{ store: MuseumDataStore; service: MuseumService }> {
  if (kind === 'firestore') {
    const store = new FirestoreDataStore(getAdminFirestore());
    return { store, service: new MuseumService(store) };
  }
  const store = new InMemoryDataStore();
  const service = new MuseumService(store);
  await service.loadSampleDay();
  return { store, service };
}
