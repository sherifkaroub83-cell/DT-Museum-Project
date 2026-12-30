import type { ArtistItem } from '../../shared/artists.ts';

/** Makes spelling variants match: Mokhtar and Mukhtar, El-Gazzar and Gazzar, أحمد and احمد. */
export function normaliseArtistText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u064b-\u0655\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[’'`]/g, '')
    .replace(/\b(el|al)[- ]/g, '')
    .replace(/-/g, ' ')
    .replace(/mou|mu/g, 'mo')
    .replace(/kh/g, 'k')
    .replace(/ee|y/g, 'i')
    .replace(/ou|w/g, 'u')
    .replace(/gh/g, 'g')
    .replace(/q/g, 'k')
    .replace(/(.)\1/g, '$1');
}

const index = new Map<string, { names: string; all: string }>();

function textsFor(artist: ArtistItem) {
  let entry = index.get(artist.id);
  if (!entry) {
    const names = normaliseArtistText(
      [artist.name.en, artist.name.ar, ...artist.alsoKnownAs].join(' '),
    );
    const localized = [
      artist.style,
      artist.bornPlace,
      artist.diedPlace,
      artist.summary,
      artist.life,
      artist.art,
      ...artist.whereToSee,
    ].flatMap((text) => [text.en, text.ar]);
    const works = artist.works.flatMap((work) => [work.title, work.place]);
    entry = { names, all: `${names} ${normaliseArtistText([...localized, ...works].join(' '))}` };
    index.set(artist.id, entry);
  }
  return entry;
}

/** Every word must be found. Artists whose name matches come first. */
export function searchArtists(artists: readonly ArtistItem[], query: string): ArtistItem[] {
  const words = normaliseArtistText(query).trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...artists];
  const inName = (artist: ArtistItem) =>
    words.every((word) => textsFor(artist).names.includes(word));
  return artists
    .filter((artist) => words.every((word) => textsFor(artist).all.includes(word)))
    .sort((a, b) => Number(inName(b)) - Number(inName(a)));
}
