import type { AddressInfo } from 'net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ArtistPhotoService } from '../artistPhotos.ts';
import { createApiApp } from '../createApp.ts';
import { MuseumService } from '../museumService.ts';
import { InMemoryDataStore } from '../store.ts';

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5]);
const good = {
  imageBase64: JPEG.toString('base64'),
  shows: 'artist',
  credit: 'Test photographer, CC BY 4.0',
  sourceUrl: 'https://example.com/photo',
  permission: 'free-licence',
  confirmed: true,
};

describe('Artist photos', () => {
  let base = '';
  let close: () => Promise<unknown>;
  let service: MuseumService;

  beforeEach(async () => {
    const store = new InMemoryDataStore();
    service = new MuseumService(store);
    const app = createApiApp({
      service,
      photos: new ArtistPhotoService(store),
      verifyToken: async (email) => ({ uid: email, email, emailVerified: true }),
      getStaffConfig: () => ({ managers: ['m@x.co'], gateAndDeskStaff: ['s@x.co'] }),
    });
    const server = app.listen(0);
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/artists`;
    close = () => new Promise((done) => server.close(done));
  });
  afterEach(() => close());

  const post = (path: string, body: unknown, who = 'm@x.co') =>
    fetch(`${base}/admin/photos/${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(who ? { Authorization: `Bearer ${who}` } : {}),
      },
      body: JSON.stringify(body),
    });
  const list = async () => (await (await fetch(`${base}/photos`)).json()).photos;

  it('lets a manager add, replace and remove a photo', async () => {
    expect(await list()).toEqual({});
    expect((await post('mahmoud-said', good)).status).toBe(200);
    const first = (await list())['mahmoud-said'];
    expect(first).toEqual({
      version: expect.any(String),
      shows: 'artist',
      credit: good.credit,
      sourceUrl: good.sourceUrl,
    });

    const image = await fetch(`${base}/photos/mahmoud-said?v=${first.version}`);
    expect(image.headers.get('content-type')).toContain('image/jpeg');
    expect(Buffer.from(await image.arrayBuffer()).equals(JPEG)).toBe(true);

    await post('mahmoud-said', { ...good, credit: 'New owner' });
    expect((await list())['mahmoud-said'].version).not.toBe(first.version);

    expect((await post('mahmoud-said/remove', {})).status).toBe(200);
    expect(await list()).toEqual({});
    expect((await fetch(`${base}/photos/mahmoud-said`)).status).toBe(404);
  });

  it('refuses visitors and other staff', async () => {
    expect((await post('mahmoud-said', good, '')).status).toBe(401);
    expect((await post('mahmoud-said', good, 's@x.co')).status).toBe(403);
    expect((await post('mahmoud-said/remove', {}, 's@x.co')).status).toBe(403);
    expect(await list()).toEqual({});
  });

  it.each([
    ['no credit', { credit: ' ' }],
    ['no permission', { permission: '' }],
    ['a made-up permission', { permission: 'toString' }],
    ['no confirmation', { confirmed: false }],
    ['a file that is not a JPEG', { imageBase64: Buffer.from('<svg/>').toString('base64') }],
    ['an unsafe link', { sourceUrl: 'javascript:alert(1)' }],
    ['a photo that is too large', { imageBase64: `/9j/${'A'.repeat(220_000)}` }],
  ])('refuses %s', async (_name, change) => {
    expect((await post('mahmoud-said', { ...good, ...change })).status).toBe(400);
    expect(await list()).toEqual({});
  });

  it('refuses an unknown artist', async () => {
    expect((await post('nobody', good)).status).toBe(400);
  });

  it('accepts a normal photo of about 160 KB', async () => {
    const imageBase64 = `/9j/${'A'.repeat(219_000)}`;
    expect((await post('mahmoud-said', { ...good, imageBase64 })).status).toBe(200);
  });

  it('keeps photos when test data is loaded or cleared', async () => {
    await post('mahmoud-said', good);
    await service.loadSampleDay();
    expect(Object.keys(await list())).toEqual(['mahmoud-said']);
  });
});
