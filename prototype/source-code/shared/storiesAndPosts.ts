import type { LocalizedText } from './catalog.ts';

export type PostFeeling = 'happy' | 'calm' | 'curious' | 'surprised' | 'moved';

export const POST_FEELINGS: readonly PostFeeling[] = [
  'happy',
  'calm',
  'curious',
  'surprised',
  'moved',
] as const;

export const MAX_POSTS_PER_TICKET = 2;
export const MAX_POST_TEXT_LENGTH = 120;
export const REPORTS_TO_HIDE_POST = 2;
export const MAX_CARDS_PER_STORY = 8;

export interface StoryCardContent {
  en: string;
  ar: string;
  videoUrl?: string;
}

export interface DefaultStoryDefinition {
  id: string;
  artwork: string;
  title: LocalizedText;
  cards: readonly StoryCardContent[];
}

/**
 * Exact invented sample content for the 4 museum stories.
 * Kept in memory on server and client (zero extra Firestore reads for defaults).
 */
export const DEFAULT_STORIES: readonly DefaultStoryDefinition[] = [
  {
    id: 'one-minute',
    artwork: 'city-3',
    title: {
      en: 'A bad traffic day',
      ar: 'يوم زحام سيئ',
    },
    cards: [
      {
        en: 'You know this feeling.',
        ar: 'أنت تعرف هذا الشعور.',
      },
      {
        en: 'Now look at the sky, not the cars.',
        ar: 'انظر الآن إلى السماء لا إلى السيارات.',
      },
      {
        en: 'What did you miss on your way home today?',
        ar: 'ما الذي فاتك في طريق عودتك اليوم؟',
      },
    ],
  },
  {
    id: 'spot',
    artwork: 'river-3',
    title: {
      en: 'Can you see all the fish?',
      ar: 'هل ترى كل الأسماك؟',
    },
    cards: [
      {
        en: 'Most people see the bright ones first.',
        ar: 'يرى معظم الناس الأسماك الفاتحة أولًا.',
      },
      {
        en: 'Two are hiding in the colour of the water.',
        ar: 'اثنتان تختبئان في لون الماء.',
      },
      {
        en: 'Come and find them in the gallery.',
        ar: 'تعال وابحث عنهما في القاعة.',
      },
    ],
  },
  {
    id: 'playlist',
    artwork: 'sound-1',
    title: {
      en: 'Give this picture a song',
      ar: 'اختر أغنية لهذه اللوحة',
    },
    cards: [
      {
        en: 'No sound. Only an oud and two waves.',
        ar: 'لا صوت. فقط عود وموجتان.',
      },
      {
        en: 'Slow or fast? Happy or sad?',
        ar: 'بطيئة أم سريعة؟ سعيدة أم حزينة؟',
      },
      {
        en: 'Bring your song to Music and Art Night.',
        ar: 'أحضر أغنيتك إلى ليلة الموسيقى والفن.',
      },
    ],
  },
  {
    id: 'door',
    artwork: 'city-2',
    title: {
      en: 'Would you go in?',
      ar: 'هل ستدخل؟',
    },
    cards: [
      {
        en: 'Four doors are closed.',
        ar: 'أربعة أبواب مغلقة.',
      },
      {
        en: 'One is open, and the light is on.',
        ar: 'واحد مفتوح والنور مضاء.',
      },
      {
        en: 'Ask the friend next to you. Do you agree?',
        ar: 'اسأل الصديق الذي بجانبك. هل تتفقان؟',
      },
    ],
  },
] as const;

export function isValidPostFeeling(value: unknown): value is PostFeeling {
  return (
    typeof value === 'string' &&
    (POST_FEELINGS as readonly string[]).includes(value)
  );
}

/**
 * Rejects URLs, web links, protocol handlers, and bare domain names in visitor posts.
 */
const LINK_PROTOCOL_RE = /\b(?:https?:\/\/|ftp:\/\/|www\.|mailto:|tel:|javascript:|data:)/i;
const BARE_DOMAIN_RE =
  /(?:^|[\s([{"'،])([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.(?:com|net|org|io|co|eg|edu|gov|me|ly|tv|gg|info|biz|app|dev|xyz|uk|de|fr|sa|ae|link|site|online|store|shop|page)(?:\/[^\s]*)?)(?=$|[\s)\]}"',.!?;:،؟])/i;

export function containsLinkInPost(text: string): boolean {
  if (!text) return false;
  return LINK_PROTOCOL_RE.test(text) || BARE_DOMAIN_RE.test(text);
}

/**
 * Validates optional story card video links (only https:// or safe local / path).
 */
export function isSafeVideoUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
