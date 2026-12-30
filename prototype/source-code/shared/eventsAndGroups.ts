import type { LocalizedText } from './catalog.ts';

export type EventId = 'music-night' | 'sketch-evening' | 'late-hunt';
export type EventTime = '18:00' | '19:00';

export interface EventDefinition {
  id: EventId;
  dayOffset: number;
  time: EventTime;
  places: number;
  priceAdultEgp: number;
  priceStudentEgp: number;
  title: LocalizedText;
  text: LocalizedText;
}

export interface GroupNameOption {
  id: string;
  en: string;
  ar: string;
}

export const MAX_GROUP_SIZE = 10;

// Exact invented sample content from prompt
export const EVENTS: readonly EventDefinition[] = [
  {
    id: 'music-night',
    dayOffset: 0,
    time: '18:00',
    places: 40,
    priceAdultEgp: 60,
    priceStudentEgp: 40,
    title: {
      en: 'Music and Art Night',
      ar: 'ليلة الموسيقى والفن',
    },
    text: {
      en: 'Live oud music in the "Together" gallery. Sit, listen and talk.',
      ar: 'عزف حي على العود في قاعة "معًا". اجلس واستمع وتحدث.',
    },
  },
  {
    id: 'sketch-evening',
    dayOffset: 3,
    time: '18:00',
    places: 25,
    priceAdultEgp: 60,
    priceStudentEgp: 40,
    title: {
      en: 'Sketch with Friends',
      ar: 'ارسم مع أصدقائك',
    },
    text: {
      en: 'Bring a friend and draw your favourite artwork. No experience needed.',
      ar: 'أحضر صديقًا وارسم عملك الفني المفضل. لا تحتاج إلى خبرة.',
    },
  },
  {
    id: 'late-hunt',
    dayOffset: 7,
    time: '19:00',
    places: 40,
    priceAdultEgp: 40,
    priceStudentEgp: 30,
    title: {
      en: 'Late Art Hunt',
      ar: 'رحلة البحث الليلية',
    },
    text: {
      en: 'Play the art hunt in teams after dark.',
      ar: 'العب رحلة البحث عن الفن في فرق بعد الغروب.',
    },
  },
] as const;

export const GROUP_NAMES: readonly GroupNameOption[] = [
  { id: 'blue-boat', en: 'Blue Boat', ar: 'المركب الأزرق' },
  { id: 'red-kite', en: 'Red Kite', ar: 'الطائرة الحمراء' },
  { id: 'seven-palms', en: 'Seven Palms', ar: 'النخلات السبع' },
  { id: 'open-door', en: 'Open Door', ar: 'الباب المفتوح' },
  { id: 'mint-tea', en: 'Mint Tea', ar: 'شاي بالنعناع' },
  { id: 'night-fish', en: 'Night Fish', ar: 'سمك الليل' },
  { id: 'city-birds', en: 'City Birds', ar: 'طيور المدينة' },
  { id: 'gold-sun', en: 'Gold Sun', ar: 'الشمس الذهبية' },
] as const;

const EVENT_MAP = new Map<string, EventDefinition>(EVENTS.map((e) => [e.id, e]));
const GROUP_NAME_MAP = new Map<string, GroupNameOption>(GROUP_NAMES.map((g) => [g.id, g]));

export function getEventById(id: string): EventDefinition | null {
  return EVENT_MAP.get(id) ?? null;
}

export function getGroupNameById(id: string): GroupNameOption | null {
  return GROUP_NAME_MAP.get(id) ?? null;
}
