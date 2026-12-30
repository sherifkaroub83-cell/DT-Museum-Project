import { describe, expect, it } from 'vitest';
import { openDataStore } from '../dataStore.ts';
import { InMemoryDataStore } from '../store.ts';

describe('Prototype data without a database', () => {
  it('starts with the sample day in memory', async () => {
    const { store, service } = await openDataStore('');
    expect(store).toBeInstanceOf(InMemoryDataStore);
    expect((await service.getResults()).tickets).toBe(262);
  });
});
