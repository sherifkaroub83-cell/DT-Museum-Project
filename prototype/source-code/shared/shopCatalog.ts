import type { LocalizedText } from './catalog.ts';

export type ShopItemId =
  | 'postcards'
  | 'stickers'
  | 'bookmark'
  | 'notebook'
  | 'tote'
  | 'mug'
  | 'magnet'
  | 'poster'
  | 'puzzle'
  | 'phone-case';

export interface ShopItemDefinition {
  id: ShopItemId;
  artwork: string;
  priceEgp: number;
  stock: number;
  name: LocalizedText;
}

export const MAX_QTY_PER_SHOP_ITEM = 5;
export const MAX_TOTAL_SHOP_ITEMS = 10;
export const MAX_COLLECTION_DAYS_AHEAD = 14;

/**
 * Exact invented sample content for the 10 museum souvenir shop items.
 * Kept in memory on server and client (zero extra Firestore reads for fixed text/prices).
 */
export const SHOP_ITEMS: readonly ShopItemDefinition[] = [
  {
    id: 'postcards',
    artwork: 'river-1',
    priceEgp: 40,
    stock: 50,
    name: {
      en: 'Postcard set (3)',
      ar: 'مجموعة بطاقات بريدية (3)',
    },
  },
  {
    id: 'stickers',
    artwork: 'city-1',
    priceEgp: 30,
    stock: 50,
    name: {
      en: 'Sticker sheet',
      ar: 'ورقة ملصقات',
    },
  },
  {
    id: 'bookmark',
    artwork: 'river-2',
    priceEgp: 20,
    stock: 40,
    name: {
      en: 'Bookmark',
      ar: 'فاصل كتاب',
    },
  },
  {
    id: 'notebook',
    artwork: 'city-2',
    priceEgp: 90,
    stock: 20,
    name: {
      en: 'Notebook',
      ar: 'دفتر',
    },
  },
  {
    id: 'tote',
    artwork: 'sound-3',
    priceEgp: 180,
    stock: 15,
    name: {
      en: 'Canvas bag',
      ar: 'حقيبة قماش',
    },
  },
  {
    id: 'mug',
    artwork: 'sound-2',
    priceEgp: 150,
    stock: 15,
    name: {
      en: 'Mug',
      ar: 'كوب',
    },
  },
  {
    id: 'magnet',
    artwork: 'city-3',
    priceEgp: 35,
    stock: 40,
    name: {
      en: 'Fridge magnet',
      ar: 'مغناطيس ثلاجة',
    },
  },
  {
    id: 'poster',
    artwork: 'sound-1',
    priceEgp: 120,
    stock: 20,
    name: {
      en: 'Poster A3',
      ar: 'ملصق جداري A3',
    },
  },
  {
    id: 'puzzle',
    artwork: 'river-3',
    priceEgp: 200,
    stock: 8,
    name: {
      en: 'Puzzle, 200 pieces',
      ar: 'أحجية من 200 قطعة',
    },
  },
  {
    id: 'phone-case',
    artwork: 'sound-3',
    priceEgp: 160,
    stock: 1,
    name: {
      en: 'Phone case',
      ar: 'غطاء هاتف',
    },
  },
] as const;

const SHOP_ITEM_MAP = new Map<string, ShopItemDefinition>(
  SHOP_ITEMS.map((item) => [item.id, item]),
);

export function getShopItemById(id: string): ShopItemDefinition | null {
  return SHOP_ITEM_MAP.get(id) ?? null;
}

export function getShopItemsForArtwork(artworkId: string): ShopItemDefinition[] {
  return SHOP_ITEMS.filter((item) => item.artwork === artworkId);
}
