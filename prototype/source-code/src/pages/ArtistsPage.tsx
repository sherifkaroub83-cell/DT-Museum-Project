import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { ARTISTS, type ArtistItem } from '../../shared/artists.ts';
import { ArtistPicture } from '../components/ArtistPicture.tsx';
import { MobileBottomBar } from '../components/MobileBottomBar.tsx';
import { VisitorFooter } from '../components/VisitorFooter.tsx';
import { VisitorHeader } from '../components/VisitorHeader.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useArtistPhotos } from '../lib/artistPhotos.ts';
import { searchArtists } from '../lib/artistSearch.ts';
import { Link } from '../lib/router.tsx';

type KindFilter = '' | 'painter' | 'sculptor' | 'women';
type EraFilter = '' | 'first' | 'second' | 'third' | 'today';

// Kept while the app is open, so "Back" returns to the same list.
let saved: { query: string; kind: KindFilter; era: EraFilter } = { query: '', kind: '', era: '' };

const eraOf = (artist: ArtistItem): EraFilter =>
  artist.bornYear < 1900
    ? 'first'
    : artist.bornYear < 1924
      ? 'second'
      : artist.bornYear < 1950
        ? 'third'
        : 'today';

export function ArtistsPage() {
  const { lang, t, isRtl } = useLanguage();
  const photos = useArtistPhotos();
  const hasPhotos = Object.keys(photos).length > 0;
  const [filters, setFilters] = useState(saved);
  const update = (change: Partial<typeof saved>) => {
    saved = { ...filters, ...change };
    setFilters(saved);
  };

  const results = useMemo(
    () =>
      searchArtists(ARTISTS, filters.query).filter(
        (artist) =>
          (!filters.kind ||
            (filters.kind === 'women'
              ? artist.woman
              : artist.role === filters.kind || artist.role === 'both')) &&
          (!filters.era || eraOf(artist) === filters.era),
      ),
    [filters],
  );

  const roleLabel = { painter: t.painter, sculptor: t.sculptor, both: t.painterAndSculptor };
  const selectClass =
    'block w-full min-h-[48px] rounded-xl border border-neutral-400 bg-white px-3 text-base text-[#10282c]';

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={lang}
      className="min-h-screen bg-white text-[#10282c] flex flex-col"
    >
      <VisitorHeader />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 lg:py-10 space-y-6">
        <header className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-bold">{t.artistsTitle}</h1>
          <p className="text-base sm:text-lg max-w-2xl">{t.artistsIntro}</p>
        </header>

        <div className="grid gap-4 md:grid-cols-[1fr_200px_220px]" role="search">
          <label className="block text-sm font-semibold space-y-1.5">
            <span className="block">{t.searchArtists}</span>
            <span className="relative block">
              <Search
                className="absolute top-3.5 start-3.5 w-5 h-5 text-neutral-600 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={filters.query}
                onChange={(e) => update({ query: e.target.value })}
                placeholder={t.searchArtistsHint}
                className={`${selectClass} ps-11 font-normal placeholder:text-neutral-600`}
              />
            </span>
          </label>
          <label className="block text-sm font-semibold space-y-1.5">
            <span className="block">{t.show}</span>
            <select
              value={filters.kind}
              onChange={(e) => update({ kind: e.target.value as KindFilter })}
              className={`${selectClass} font-normal`}
            >
              <option value="">{t.allArtists}</option>
              <option value="painter">{t.painters}</option>
              <option value="sculptor">{t.sculptors}</option>
              <option value="women">{t.womenArtists}</option>
            </select>
          </label>
          <label className="block text-sm font-semibold space-y-1.5">
            <span className="block">{t.bornLabel}</span>
            <select
              value={filters.era}
              onChange={(e) => update({ era: e.target.value as EraFilter })}
              className={`${selectClass} font-normal`}
            >
              <option value="">{t.anyTime}</option>
              <option value="first">{t.eraFirst}</option>
              <option value="second">{t.eraSecond}</option>
              <option value="third">{t.eraThird}</option>
              <option value="today">{t.eraToday}</option>
            </select>
          </label>
        </div>

        <p role="status" className="text-base">
          {results.length > 0 ? `${t.artistsFound}: ${results.length}` : t.noArtistFound}
        </p>

        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {results.map((artist) => (
            <li key={artist.id}>
              <Link
                to={`/artists/${artist.id}`}
                className="group h-full rounded-3xl border border-neutral-300 overflow-hidden flex flex-col hover:border-[#0d6b76] transition-colors"
              >
                <ArtistPicture
                  artist={artist}
                  lang={lang}
                  photo={photos[artist.id]}
                  photoClassName="h-48"
                  className={`${hasPhotos ? 'h-48' : 'h-28'} text-2xl`}
                />
                <span className="block p-5 space-y-1">
                  <span className="block text-xl font-bold leading-snug group-hover:underline underline-offset-4">
                    {artist.name[lang]}
                  </span>
                  <span className="block text-sm text-neutral-700">
                    {roleLabel[artist.role]}
                    {isRtl ? '، ' : ', '}
                    <span className="tabular-nums ltr-isolate">
                      {artist.diedYear
                        ? `${artist.bornYear}–${artist.diedYear}`
                        : artist.bornYear}
                    </span>
                  </span>
                  <span className="block pt-1.5 text-base leading-relaxed">
                    {artist.summary[lang]}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <p className="text-sm text-neutral-700 max-w-2xl">{t.realArtistsNote}</p>
      </main>

      <VisitorFooter />
      <MobileBottomBar />
    </div>
  );
}
