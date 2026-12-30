import { useEffect, useState } from 'react';
import type { ArtistPhotoList } from '../../shared/artistPhotos.ts';
import { api } from './api.ts';

// Kept while the app is open, so photos do not flash when a visitor moves between pages.
let known: ArtistPhotoList = {};

export function rememberArtistPhotos(photos: ArtistPhotoList) {
  known = photos;
}

/** Photos added by the museum. Without them, or without a connection, pages show the name. */
export function useArtistPhotos(): ArtistPhotoList {
  const [photos, setPhotos] = useState(known);
  useEffect(() => {
    let active = true;
    api
      .getArtistPhotos()
      .then((data) => {
        known = data.photos;
        if (active) setPhotos(known);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  return photos;
}
