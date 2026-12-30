export type GalleryId = 'river' | 'city' | 'sound';

export interface LocalizedText {
  en: string;
  ar: string;
}

export interface GalleryItem {
  id: GalleryId;
  name: LocalizedText;
}

export interface ArtworkItem {
  id: string;
  gallery: GalleryId;
  imageUrl: string;
  title: LocalizedText;
  story: LocalizedText;
  altText: LocalizedText;
  videoUrl?: string;
  photo360Url?: string;
}

export const GALLERIES: readonly GalleryItem[] = [
  {
    id: 'river',
    name: {
      en: 'The River',
      ar: 'النهر',
    },
  },
  {
    id: 'city',
    name: {
      en: 'The City',
      ar: 'المدينة',
    },
  },
  {
    id: 'sound',
    name: {
      en: 'Together',
      ar: 'معًا',
    },
  },
] as const;

export const ARTWORKS: readonly ArtworkItem[] = [
  {
    id: 'river-1',
    gallery: 'river',
    imageUrl: '/artworks/river-1.svg',
    title: {
      en: 'Morning Sail',
      ar: 'إبحار الصباح',
    },
    story: {
      en: 'Three boats leave early, each at its own speed. Nobody seems to be racing. When was the last time you travelled without checking the time?',
      ar: 'ثلاثة مراكب تنطلق مبكرًا، كل منها بسرعته. لا أحد يبدو في سباق. متى كانت آخر مرة سافرت فيها دون أن تنظر إلى الساعة؟',
    },
    altText: {
      en: 'Three sailing boats on a river under an orange sun',
      ar: 'ثلاثة مراكب شراعية في نهر تحت شمس برتقالية',
    },
  },
  {
    id: 'river-2',
    gallery: 'river',
    imageUrl: '/artworks/river-2.svg',
    title: {
      en: 'Seven Palms',
      ar: 'سبع نخلات',
    },
    story: {
      en: 'Seven palms share one river and one sun, but no two have the same height. Which one would you choose for a photo with your friends?',
      ar: 'سبع نخلات تتشارك نهرًا واحدًا وشمسًا واحدة، لكن لا تتساوى اثنتان في الطول. أيها تختار لصورة مع أصدقائك؟',
    },
    altText: {
      en: 'Seven palm trees beside water in front of a yellow sun',
      ar: 'سبع نخلات بجانب الماء أمام شمس صفراء',
    },
  },
  {
    id: 'river-3',
    gallery: 'river',
    imageUrl: '/artworks/river-3.svg',
    title: {
      en: 'Night Fishing',
      ar: 'صيد الليل',
    },
    story: {
      en: 'One small light, one long line and a lot of waiting. The fish below look busier than the city. What do you do when everything is quiet?',
      ar: 'ضوء صغير وخيط طويل وكثير من الانتظار. الأسماك في الأسفل تبدو أكثر انشغالًا من المدينة. ماذا تفعل عندما يهدأ كل شيء؟',
    },
    altText: {
      en: 'A fishing boat at night with a moon above and fish below',
      ar: 'مركب صيد ليلًا، فوقه القمر وتحته أسماك',
    },
  },
  {
    id: 'city-1',
    gallery: 'city',
    imageUrl: '/artworks/city-1.svg',
    title: {
      en: 'Rooftops',
      ar: 'أسطح المدينة',
    },
    story: {
      en: 'From above, a crowded street becomes a pattern of colours. The birds see it every day. Where is your favourite high place?',
      ar: 'من الأعلى يتحول الشارع المزدحم إلى لوحة ألوان. الطيور ترى ذلك كل يوم. ما مكانك المرتفع المفضل؟',
    },
    altText: {
      en: 'Coloured buildings with birds flying above them',
      ar: 'مبانٍ ملونة تحلّق فوقها الطيور',
    },
  },
  {
    id: 'city-2',
    gallery: 'city',
    imageUrl: '/artworks/city-2.svg',
    title: {
      en: 'Five Doors',
      ar: 'خمسة أبواب',
    },
    story: {
      en: 'Five doors look almost the same, but one is open. An open door can feel like an invitation or a risk. Would you walk in?',
      ar: 'خمسة أبواب متشابهة تقريبًا، لكن أحدها مفتوح. الباب المفتوح قد يبدو دعوة أو مخاطرة. هل ستدخل؟',
    },
    altText: {
      en: 'A row of blue doors, one of them open',
      ar: 'صف من الأبواب الزرقاء، أحدها مفتوح',
    },
  },
  {
    id: 'city-3',
    gallery: 'city',
    imageUrl: '/artworks/city-3.svg',
    title: {
      en: 'Traffic at Sunset',
      ar: 'زحام الغروب',
    },
    story: {
      en: 'The best light of the day arrives when everyone is stuck in traffic. The painter turned a daily problem into colour. What would you turn into art?',
      ar: 'أجمل ضوء في اليوم يأتي والجميع عالق في الزحام. حوّل الرسام مشكلة يومية إلى ألوان. ماذا ستحوّل أنت إلى فن؟',
    },
    altText: {
      en: 'Cars on a dark road in front of a city at sunset',
      ar: 'سيارات على طريق داكن أمام مدينة وقت الغروب',
    },
  },
  {
    id: 'sound-1',
    gallery: 'sound',
    imageUrl: '/artworks/sound-1.svg',
    title: {
      en: 'The Oud',
      ar: 'العود',
    },
    story: {
      en: 'You cannot hear this picture, but you can almost guess the tune. Which song from your own playlist would fit it?',
      ar: 'لا يمكنك سماع هذه اللوحة، لكنك تكاد تخمّن اللحن. أي أغنية من قائمتك تناسبها؟',
    },
    altText: {
      en: 'An oud against a teal background',
      ar: 'عود على خلفية زرقاء مخضرّة',
    },
  },
  {
    id: 'sound-2',
    gallery: 'sound',
    imageUrl: '/artworks/sound-2.svg',
    title: {
      en: 'Tea for Three',
      ar: 'شاي لثلاثة',
    },
    story: {
      en: 'Three glasses mean three people, but we never see them. Are they about to arrive, or did they just leave? You decide.',
      ar: 'ثلاثة أكواب تعني ثلاثة أشخاص، لكننا لا نراهم. هل سيصلون الآن أم غادروا للتو؟ أنت تقرر.',
    },
    altText: {
      en: 'Three glasses of tea with steam on a yellow tray',
      ar: 'ثلاثة أكواب شاي يتصاعد منها البخار على صينية صفراء',
    },
  },
  {
    id: 'sound-3',
    gallery: 'sound',
    imageUrl: '/artworks/sound-3.svg',
    title: {
      en: 'Kite Season',
      ar: 'موسم الطائرات الورقية',
    },
    story: {
      en: 'Three friends stand on the ground, but all the action is in the sky. Who is flying the fourth kite?',
      ar: 'ثلاثة أصدقاء يقفون على الأرض، لكن كل الحركة في السماء. من يحرّك الطائرة الرابعة؟',
    },
    altText: {
      en: 'Kites in a blue sky above three people',
      ar: 'طائرات ورقية في سماء زرقاء فوق ثلاثة أشخاص',
    },
  },
] as const;

const GALLERY_MAP = new Map<string, GalleryItem>(GALLERIES.map((g) => [g.id, g]));
const ARTWORK_MAP = new Map<string, ArtworkItem>(ARTWORKS.map((a) => [a.id, a]));

export function getGalleryById(id: string): GalleryItem | null {
  return GALLERY_MAP.get(id) ?? null;
}

export function getArtworkById(id: string): ArtworkItem | null {
  return ARTWORK_MAP.get(id) ?? null;
}

export function getArtworksForGallery(galleryId: GalleryId): ArtworkItem[] {
  return ARTWORKS.filter((a) => a.gallery === galleryId);
}

export function getNextArtwork(currentId: string): ArtworkItem {
  const idx = ARTWORKS.findIndex((a) => a.id === currentId);
  if (idx === -1) return ARTWORKS[0];
  return ARTWORKS[(idx + 1) % ARTWORKS.length];
}

/**
 * Deterministic daily featured artwork based on Cairo YYYY-MM-DD date string.
 * Changes once per day in Cairo across all visitors.
 */
export function getDailyArtwork(cairoDateStr: string): ArtworkItem {
  const [y, m, d] = cairoDateStr.split('-').map(Number);
  const daysSinceEpoch = Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
  const idx = ((daysSinceEpoch % ARTWORKS.length) + ARTWORKS.length) % ARTWORKS.length;
  return ARTWORKS[idx];
}

/**
 * Strict server allowlist for booking source names.
 * Only these values are accepted by POST /api/bookings/hold.
 */
export const KNOWN_BOOKING_SOURCES: readonly string[] = [
  'direct',
  'home',
  'gallery',
  'artwork',
  'events',
  'event:music-night',
  'event:sketch-evening',
  'event:late-hunt',
  'group',
  'tour',
  ...ARTWORKS.map((a) => `art:${a.id}`),
] as const;

const KNOWN_SOURCE_SET = new Set<string>(KNOWN_BOOKING_SOURCES);
const STORY_SOURCE_RE = /^story:[a-z0-9][a-z0-9_-]{0,47}$/;

export function isStoryBookingSource(source: string | undefined): boolean {
  if (!source) return false;
  return source === 'story' || STORY_SOURCE_RE.test(source);
}

export function isKnownBookingSource(source: string): boolean {
  return KNOWN_SOURCE_SET.has(source) || isStoryBookingSource(source);
}

export function isArtworkBookingSource(source: string | undefined): boolean {
  if (!source) return false;
  return source === 'artwork' || (source.startsWith('art:') && KNOWN_SOURCE_SET.has(source));
}
