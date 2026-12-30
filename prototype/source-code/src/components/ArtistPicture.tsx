import React, { useState } from 'react';
import type { ArtistPhotoInfo } from '../../shared/artistPhotos.ts';
import type { ArtistItem } from '../../shared/artists.ts';
import { TRANSLATIONS } from '../../shared/translations.ts';
import type { Language } from '../../shared/types.ts';
import { artistPhotoUrl } from '../lib/artistPhotoUrl.ts';
import { ArtistNameTile } from './ArtistNameTile.tsx';

/** The museum's own photo when there is one. If not, or if it does not load, the name. */
export function ArtistPicture({
  artist,
  lang,
  photo,
  photoClassName,
  className,
}: {
  artist: ArtistItem;
  lang: Language;
  photo?: ArtistPhotoInfo;
  photoClassName: string;
  className: string;
}) {
  const [failedVersion, setFailedVersion] = useState('');
  if (!photo || failedVersion === photo.version) {
    return <ArtistNameTile artist={artist} lang={lang} className={className} />;
  }
  const t = TRANSLATIONS[lang];
  return (
    <img
      src={artistPhotoUrl(artist.id, photo.version)}
      alt={`${photo.shows === 'work' ? t.workBy : t.photoOf} ${artist.name[lang]}`}
      loading="lazy"
      onError={() => setFailedVersion(photo.version)}
      className={`block w-full bg-[#eef6f7] ${
        photo.shows === 'work' ? 'object-contain' : 'object-cover object-[50%_25%]'
      } ${photoClassName}`}
    />
  );
}
