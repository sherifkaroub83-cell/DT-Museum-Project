import crypto from 'node:crypto';
import type { LocalizedText } from '../shared/catalog.ts';
import { TICKET_ALPHABET } from '../shared/ticketCode.ts';

export interface HuntStopContent {
  stop: 1 | 2 | 3 | 4 | 5 | 6;
  artwork: string;
  clue: LocalizedText;
  question: LocalizedText;
  options: [LocalizedText, LocalizedText, LocalizedText];
  correctIndex: 0 | 1 | 2;
  hint: LocalizedText;
  fact: LocalizedText;
}

/**
 * SERVER-ONLY Art Hunt content.
 * Never import this file from browser code (src/).
 * The browser must never receive correctIndex, wall codes, or later clues early.
 */
export const HUNT_STOPS: readonly HuntStopContent[] = [
  {
    stop: 1,
    artwork: 'river-1',
    clue: {
      en: 'Find the picture where nobody is in a hurry, although the wind is good.',
      ar: 'ابحث عن اللوحة التي لا يستعجل فيها أحد رغم أن الريح مناسبة.',
    },
    question: {
      en: 'What colour is the sail on the biggest boat, next to the white one?',
      ar: 'ما لون شراع أكبر مركب، بجانب الشراع الأبيض؟',
    },
    options: [
      { en: 'Orange', ar: 'برتقالي' },
      { en: 'Yellow', ar: 'أصفر' },
      { en: 'Teal', ar: 'أزرق مخضر' },
    ],
    correctIndex: 1,
    hint: {
      en: 'The biggest boat is in the middle.',
      ar: 'أكبر مركب يقع في الوسط.',
    },
    fact: {
      en: 'The boat on the right is drawn smaller, so it feels further away.',
      ar: 'المركب على اليمين مرسوم أصغر، فيبدو أبعد.',
    },
  },
  {
    stop: 2,
    artwork: 'river-3',
    clue: {
      en: 'Look for one small light in a dark blue world.',
      ar: 'ابحث عن ضوء صغير في عالم أزرق داكن.',
    },
    question: {
      en: 'How many fish are under the boat?',
      ar: 'كم سمكة تحت المركب؟',
    },
    options: [
      { en: 'Three', ar: 'ثلاث' },
      { en: 'Four', ar: 'أربع' },
      { en: 'Five', ar: 'خمس' },
    ],
    correctIndex: 2,
    hint: {
      en: 'Some have almost the same colour as the water.',
      ar: 'بعضها قريب من لون الماء.',
    },
    fact: {
      en: 'The teal fish are harder to see because their colour is close to the water.',
      ar: 'يصعب رؤية الأسماك الخضراء المزرقة لأن لونها قريب من لون الماء.',
    },
  },
  {
    stop: 3,
    artwork: 'city-1',
    clue: {
      en: 'Go up! Find the view that only birds see every day.',
      ar: 'اصعد! ابحث عن المنظر الذي تراه الطيور وحدها كل يوم.',
    },
    question: {
      en: 'What colour is the pointed tower?',
      ar: 'ما لون البرج المدبب؟',
    },
    options: [
      { en: 'White', ar: 'أبيض' },
      { en: 'Pink', ar: 'وردي' },
      { en: 'Teal', ar: 'أزرق مخضر' },
    ],
    correctIndex: 0,
    hint: {
      en: 'It stands on the yellow building.',
      ar: 'يقف فوق المبنى الأصفر.',
    },
    fact: {
      en: 'The tower is the only pointed shape among square buildings, so your eye finds it quickly.',
      ar: 'البرج هو الشكل المدبب الوحيد بين مبانٍ مربعة، لذلك تلاحظه العين سريعًا.',
    },
  },
  {
    stop: 4,
    artwork: 'city-2',
    clue: {
      en: 'Five neighbours. One of them forgot something.',
      ar: 'خمسة جيران، أحدهم نسي شيئًا.',
    },
    question: {
      en: 'Count from the left. Which door is open?',
      ar: 'ابدأ العد من اليسار. أي باب مفتوح؟',
    },
    options: [
      { en: 'The second', ar: 'الثاني' },
      { en: 'The third', ar: 'الثالث' },
      { en: 'The fourth', ar: 'الرابع' },
    ],
    correctIndex: 2,
    hint: {
      en: 'Look for warm yellow light.',
      ar: 'ابحث عن الضوء الأصفر الدافئ.',
    },
    fact: {
      en: 'Four doors repeat, and one breaks the pattern. Artists often use this to guide your eye.',
      ar: 'أربعة أبواب تتكرر وواحد يكسر النمط. كثيرًا ما يستخدم الفنانون ذلك لتوجيه نظرك.',
    },
  },
  {
    stop: 5,
    artwork: 'sound-2',
    clue: {
      en: 'Something hot is ready, but the guests are missing.',
      ar: 'شيء ساخن جاهز، لكن الضيوف غائبون.',
    },
    question: {
      en: 'Which glass has mint in it?',
      ar: 'أي كوب فيه نعناع؟',
    },
    options: [
      { en: 'The left one', ar: 'الأيسر' },
      { en: 'The middle one', ar: 'الأوسط' },
      { en: 'The right one', ar: 'الأيمن' },
    ],
    correctIndex: 1,
    hint: {
      en: 'Look for something green.',
      ar: 'ابحث عن شيء أخضر.',
    },
    fact: {
      en: 'The mint is the only green in the picture. One small colour can become the main character.',
      ar: 'النعناع هو اللون الأخضر الوحيد في اللوحة. لون صغير قد يصبح البطل.',
    },
  },
  {
    stop: 6,
    artwork: 'sound-3',
    clue: {
      en: 'Find the friends who are looking up, not at their phones.',
      ar: 'ابحث عن الأصدقاء الذين ينظرون إلى السماء لا إلى هواتفهم.',
    },
    question: {
      en: 'Which kite has the longest tail?',
      ar: 'أي طائرة لها أطول ذيل؟',
    },
    options: [
      { en: 'The orange one', ar: 'البرتقالية' },
      { en: 'The yellow one', ar: 'الصفراء' },
      { en: 'The dark red one', ar: 'الحمراء الداكنة' },
    ],
    correctIndex: 1,
    hint: {
      en: 'It flies highest.',
      ar: 'إنها الأعلى في السماء.',
    },
    fact: {
      en: 'The long tail leads your eye from the sky down to the three friends.',
      ar: 'الذيل الطويل يقود عينك من السماء إلى الأصدقاء الثلاثة.',
    },
  },
] as const;

export const HUNT_STOP_COUNT = HUNT_STOPS.length; // 6

export function getHuntStopByIndex(index: number): HuntStopContent {
  return HUNT_STOPS[((index % HUNT_STOP_COUNT) + HUNT_STOP_COUNT) % HUNT_STOP_COUNT];
}

export function getHuntStopByNumber(stopNumber: number): HuntStopContent | undefined {
  return HUNT_STOPS.find((s) => s.stop === stopNumber);
}

/**
 * Generates six distinct, easy-to-type random wall codes (6 unambiguous characters each)
 * keyed by artwork ID.
 */
export function generateWallCodes(): Record<string, string> {
  const used = new Set<string>();
  const codes: Record<string, string> = {};
  for (const stop of HUNT_STOPS) {
    let code = '';
    do {
      let chars = '';
      for (let i = 0; i < 6; i++) {
        const idx = crypto.randomInt(0, TICKET_ALPHABET.length);
        chars += TICKET_ALPHABET[idx];
      }
      code = chars;
    } while (used.has(code));
    used.add(code);
    codes[stop.artwork] = code;
  }
  return codes;
}

export function normalizeWallCode(input: string): string {
  return input.replace(/[\s-]+/g, '').trim().toUpperCase();
}
