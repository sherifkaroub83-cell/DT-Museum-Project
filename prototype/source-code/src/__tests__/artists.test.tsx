import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { ARTISTS } from '../../shared/artists.ts';
import { TRANSLATIONS } from '../../shared/translations.ts';
import { LanguageProvider } from '../context/LanguageContext.tsx';
import { searchArtists } from '../lib/artistSearch.ts';
import { RouterProvider } from '../lib/router.tsx';
import { ArtistPage } from '../pages/ArtistPage.tsx';
import { ArtistsPage } from '../pages/ArtistsPage.tsx';

const first = (query: string) => searchArtists(ARTISTS, query)[0]?.id;

describe('Artists section', () => {
  it('has 74 complete artists in both languages', () => {
    expect(ARTISTS).toHaveLength(74);
    expect(new Set(ARTISTS.map((a) => a.id)).size).toBe(74);
    for (const a of ARTISTS) {
      for (const text of [a.name, a.summary, a.life, a.art, a.style, a.born, ...a.whereToSee]) {
        expect(text.en).toBeTruthy();
        expect(text.ar).toMatch(/[\u0600-\u06ff]|^\d{4}$/);
      }
      expect(a.sources.length).toBeGreaterThan(0);
      expect(a.sources.every((s) => s.startsWith('https://'))).toBe(true);
      expect(a.diedYear === null || a.diedYear > a.bornYear).toBe(true);
    }
  });

  it.each([
    ['Mukhtar', 'mahmoud-mokhtar'],
    ['moukhtar', 'mahmoud-mokhtar'],
    ['gazzar', 'abdel-hadi-el-gazzar'],
    ['Aflatoun', 'inji-efflatoun'],
    ['ewais', 'hamed-owais'],
    ['احمد صبري', 'ahmed-sabri'],
    ['محمود سعيد', 'mahmoud-said'],
    ['نهضة مصر', 'mahmoud-mokhtar'],
    ['حلمي التوني', 'helmy-el-touni'],
    ['Touni', 'helmy-el-touni'],
    ['Girgis', 'sobhy-guirguis'],
  ])('finds %s', (query, id) => expect(first(query)).toBe(id));

  it('finds nothing for an unknown name', () => expect(searchArtists(ARTISTS, 'zzz')).toEqual([]));

  it.each(['en', 'ar'] as const)('renders the list and an artist page in %s', (lang) => {
    const t = TRANSLATIONS[lang];
    const render = (page: React.ReactNode) =>
      renderToString(
        <LanguageProvider initialLang={lang}>
          <RouterProvider initialPath="/artists">{page}</RouterProvider>
        </LanguageProvider>,
      );
    expect(render(<ArtistsPage />)).toContain(t.artistsTitle);
    const html = render(<ArtistPage artistId="gazbia-sirry" />);
    const artist = ARTISTS.find((a) => a.id === 'gazbia-sirry')!;
    expect(html).toContain(artist.life[lang]);
    expect(render(<ArtistPage artistId="nobody" />)).toContain(t.noArtistFound);
  });
});
