import crypto from 'crypto';
import { getArtistById } from '../shared/artists.ts';
import {
  MAX_PHOTO_BASE64_LENGTH,
  MAX_PHOTO_CREDIT_LENGTH,
  PHOTO_PERMISSIONS,
  type ArtistPhotoInfo,
  type ArtistPhotoList,
  type SaveArtistPhotoRequest,
} from '../shared/artistPhotos.ts';
import { MuseumServiceError } from './museumService.ts';
import type { MuseumDataStore } from './store.ts';

const PHOTOS = 'artistPhotos';
const PHOTO_LIST = 'artistPhotoList';
const LIST_ID = 'current';

interface PhotoDoc extends ArtistPhotoInfo {
  imageBase64: string;
  permission: string;
  addedBy: string;
  addedAt: string;
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

/** Photos are not test data: "Load sample day" and "Clear" leave them in place. */
export class ArtistPhotoService {
  constructor(private readonly store: MuseumDataStore) {}

  async list(): Promise<ArtistPhotoList> {
    const doc = await this.store.getDoc<{ photos: ArtistPhotoList }>(PHOTO_LIST, LIST_ID);
    return doc?.photos ?? {};
  }

  async getJpeg(artistId: string): Promise<Buffer | null> {
    if (!getArtistById(artistId)) return null;
    const doc = await this.store.getDoc<PhotoDoc>(PHOTOS, artistId);
    return doc?.imageBase64 ? Buffer.from(doc.imageBase64, 'base64') : null;
  }

  async save(
    artistId: string,
    req: SaveArtistPhotoRequest,
    addedBy: string,
  ): Promise<ArtistPhotoInfo> {
    const fail = (code: string, message: string): never => {
      throw new MuseumServiceError(400, code, message);
    };
    if (!getArtistById(artistId)) fail('UNKNOWN_ARTIST', 'Unknown artist.');

    const image = typeof req?.imageBase64 === 'string' ? req.imageBase64 : '';
    if (image.length > MAX_PHOTO_BASE64_LENGTH) fail('PHOTO_TOO_LARGE', 'The photo is too large.');
    // "/9j/" is how every JPEG file starts in base64.
    if (!image.startsWith('/9j/') || !/^[A-Za-z0-9+/]+={0,2}$/.test(image)) {
      fail('INVALID_PHOTO', 'The photo must be a JPEG picture.');
    }
    const credit = typeof req.credit === 'string' ? req.credit.trim() : '';
    if (credit.length < 3) fail('MISSING_CREDIT', 'Write who made or owns the photo.');
    if (credit.length > MAX_PHOTO_CREDIT_LENGTH) fail('CREDIT_TOO_LONG', 'The credit is too long.');
    const sourceUrl = typeof req.sourceUrl === 'string' ? req.sourceUrl.trim() : '';
    if (sourceUrl && (sourceUrl.length > 500 || !isHttpsUrl(sourceUrl))) {
      fail('INVALID_SOURCE', 'The link must start with https://');
    }
    if (!Object.hasOwn(PHOTO_PERMISSIONS, String(req.permission)) || req.confirmed !== true) {
      fail('MISSING_PERMISSION', 'Confirm that the museum may use this photo.');
    }

    const info: ArtistPhotoInfo = {
      version: crypto.randomBytes(6).toString('hex'),
      shows: req.shows === 'work' ? 'work' : 'artist',
      credit,
      sourceUrl,
    };
    const doc: PhotoDoc = {
      ...info,
      imageBase64: image,
      permission: req.permission,
      addedBy,
      addedAt: new Date().toISOString(),
    };
    await this.updateList((photos) => ({ ...photos, [artistId]: info }), artistId, doc);
    return info;
  }

  async remove(artistId: string): Promise<void> {
    if (!getArtistById(artistId)) {
      throw new MuseumServiceError(400, 'UNKNOWN_ARTIST', 'Unknown artist.');
    }
    await this.updateList(
      (photos) => {
        const { [artistId]: _removed, ...rest } = photos;
        return rest;
      },
      artistId,
      null,
    );
  }

  private updateList(
    change: (photos: ArtistPhotoList) => ArtistPhotoList,
    artistId: string,
    doc: PhotoDoc | null,
  ): Promise<void> {
    return this.store.runTransaction(async (tx) => {
      const current = await tx.get<{ photos: ArtistPhotoList }>(PHOTO_LIST, LIST_ID);
      tx.set(PHOTO_LIST, LIST_ID, { photos: change(current?.photos ?? {}) });
      if (doc) tx.set(PHOTOS, artistId, { ...doc });
      else tx.delete(PHOTOS, artistId);
    });
  }
}
