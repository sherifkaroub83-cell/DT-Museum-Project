import React from 'react';
import type { ArtistItem } from '../../shared/artists.ts';
import type { Language } from '../../shared/types.ts';

const TONES = ['bg-[#f4c9bb]', 'bg-[#bfe3f2]', 'bg-[#f2b84b]', 'bg-[#cfe6d4]'];

/** The artist's name in the other language, instead of a picture that needs permission. */
export function ArtistNameTile({
  artist,
  lang,
  className = '',
}: {
  artist: ArtistItem;
  lang: Language;
  className?: string;
}) {
  const other = lang === 'ar' ? 'en' : 'ar';
  return (
    <span
      lang={other}
      dir={other === 'ar' ? 'rtl' : 'ltr'}
      className={`grid place-items-center px-4 text-center font-bold leading-snug text-[#10282c] ${
        TONES[artist.bornYear % TONES.length]
      } ${className}`}
    >
      {artist.name[other]}
    </span>
  );
}
