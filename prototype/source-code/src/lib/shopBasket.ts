import { useCallback, useEffect, useState } from 'react';
import {
  MAX_QTY_PER_SHOP_ITEM,
  MAX_TOTAL_SHOP_ITEMS,
  SHOP_ITEMS,
  type ShopItemId,
} from '../../shared/shopCatalog.ts';

const BASKET_STORAGE_KEY = 'museum_shop_basket_v1';
const BASKET_EVENT_NAME = 'museum-shop-basket-updated';

export type ShopBasketMap = Partial<Record<ShopItemId, number>>;

const VALID_IDS = new Set<string>(SHOP_ITEMS.map((item) => item.id));

function sanitizeBasket(raw: unknown): ShopBasketMap {
  if (!raw || typeof raw !== 'object') return {};
  const result: ShopBasketMap = {};
  let runningTotal = 0;

  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!VALID_IDS.has(key)) continue;
    const qty = Number(val);
    if (!Number.isInteger(qty) || qty <= 0) continue;
    const allowedForItem = Math.min(qty, MAX_QTY_PER_SHOP_ITEM);
    const remainingTotal = MAX_TOTAL_SHOP_ITEMS - runningTotal;
    if (remainingTotal <= 0) break;
    const clamped = Math.min(allowedForItem, remainingTotal);
    if (clamped > 0) {
      result[key as ShopItemId] = clamped;
      runningTotal += clamped;
    }
  }

  return result;
}

export function getShopBasket(): ShopBasketMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(BASKET_STORAGE_KEY);
    if (!raw) return {};
    return sanitizeBasket(JSON.parse(raw));
  } catch {
    return {};
  }
}

function saveShopBasket(basket: ShopBasketMap): ShopBasketMap {
  const clean = sanitizeBasket(basket);
  if (typeof window !== 'undefined') {
    try {
      if (Object.keys(clean).length === 0) {
        window.localStorage.removeItem(BASKET_STORAGE_KEY);
      } else {
        window.localStorage.setItem(BASKET_STORAGE_KEY, JSON.stringify(clean));
      }
      window.dispatchEvent(new CustomEvent(BASKET_EVENT_NAME));
    } catch {
      // Ignore storage errors in private mode
    }
  }
  return clean;
}

export function getShopBasketCount(basket: ShopBasketMap): number {
  let total = 0;
  for (const qty of Object.values(basket)) {
    if (typeof qty === 'number' && qty > 0) total += qty;
  }
  return total;
}

export function addToShopBasket(
  itemId: ShopItemId,
  delta = 1,
): { basket: ShopBasketMap; added: number; hitLimit: boolean } {
  const current = getShopBasket();
  const currentItemQty = current[itemId] ?? 0;
  const totalCount = getShopBasketCount(current);
  const maxByItem = MAX_QTY_PER_SHOP_ITEM - currentItemQty;
  const maxByTotal = MAX_TOTAL_SHOP_ITEMS - totalCount;
  const canAdd = Math.max(0, Math.min(delta, maxByItem, maxByTotal));

  if (canAdd <= 0) {
    return { basket: current, added: 0, hitLimit: true };
  }

  const next: ShopBasketMap = {
    ...current,
    [itemId]: currentItemQty + canAdd,
  };
  return {
    basket: saveShopBasket(next),
    added: canAdd,
    hitLimit: canAdd < delta,
  };
}

export function setShopBasketQuantity(
  itemId: ShopItemId,
  quantity: number,
): ShopBasketMap {
  const current = getShopBasket();
  if (quantity <= 0) {
    const next = { ...current };
    delete next[itemId];
    return saveShopBasket(next);
  }
  const otherTotal = getShopBasketCount(current) - (current[itemId] ?? 0);
  const maxAllowed = Math.min(
    MAX_QTY_PER_SHOP_ITEM,
    Math.max(0, MAX_TOTAL_SHOP_ITEMS - otherTotal),
  );
  const nextQty = Math.min(Math.floor(quantity), maxAllowed);
  const next = { ...current };
  if (nextQty <= 0) {
    delete next[itemId];
  } else {
    next[itemId] = nextQty;
  }
  return saveShopBasket(next);
}

export function removeFromShopBasket(itemId: ShopItemId): ShopBasketMap {
  return setShopBasketQuantity(itemId, 0);
}

export function clearShopBasket(): ShopBasketMap {
  return saveShopBasket({});
}

export function useShopBasket() {
  const [basket, setBasket] = useState<ShopBasketMap>(() => getShopBasket());

  const sync = useCallback(() => {
    setBasket(getShopBasket());
  }, []);

  useEffect(() => {
    sync();
    if (typeof window === 'undefined') return;
    const onCustom = () => sync();
    const onStorage = (e: StorageEvent) => {
      if (e.key === BASKET_STORAGE_KEY) sync();
    };
    window.addEventListener(BASKET_EVENT_NAME, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(BASKET_EVENT_NAME, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, [sync]);

  const totalItems = getShopBasketCount(basket);

  return {
    basket,
    totalItems,
    addItem: (itemId: ShopItemId, delta = 1) => addToShopBasket(itemId, delta),
    setQuantity: (itemId: ShopItemId, qty: number) =>
      setShopBasketQuantity(itemId, qty),
    removeItem: (itemId: ShopItemId) => removeFromShopBasket(itemId),
    clear: () => clearShopBasket(),
  };
}
