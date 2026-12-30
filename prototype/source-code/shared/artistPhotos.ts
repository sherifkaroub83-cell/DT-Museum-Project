/** Rules for artist photos, used by the staff page and by the server. */

export const PHOTO_PERMISSIONS = {
  'public-domain': 'Public domain (free to use)',
  'free-licence': 'Free licence, for example Creative Commons',
  written: 'Written permission from the owner',
} as const;
export type PhotoPermission = keyof typeof PHOTO_PERMISSIONS;

/** What visitors get for each artist that has a photo. */
export interface ArtistPhotoInfo {
  /** Changes with every upload, so browsers can keep a photo and still see a new one. */
  version: string;
  shows: 'artist' | 'work';
  credit: string;
  sourceUrl: string;
}

export interface SaveArtistPhotoRequest {
  imageBase64: string;
  shows: 'artist' | 'work';
  credit: string;
  sourceUrl?: string;
  permission: PhotoPermission;
  confirmed: boolean;
}

export type ArtistPhotoList = Record<string, ArtistPhotoInfo>;

export const MAX_PHOTO_BASE64_LENGTH = 220_000;
export const MAX_PHOTO_CREDIT_LENGTH = 160;
