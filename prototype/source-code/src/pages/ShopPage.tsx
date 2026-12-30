import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { getArtworkById } from '../../shared/catalog.ts';
import {
  MAX_COLLECTION_DAYS_AHEAD,
  MAX_QTY_PER_SHOP_ITEM,
  MAX_TOTAL_SHOP_ITEMS,
  SHOP_ITEMS,
  type ShopItemId,
} from '../../shared/shopCatalog.ts';
import type { PublicShopItem } from '../../shared/types.ts';
import { MobileBottomBar } from '../components/MobileBottomBar.tsx';
import { ShopProductIllustration } from '../components/ShopProductIllustration.tsx';
import { VisitorFooter } from '../components/VisitorFooter.tsx';
import { VisitorHeader } from '../components/VisitorHeader.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { api, ApiError } from '../lib/api.ts';
import { Link, useRouter } from '../lib/router.tsx';
import { useShopBasket } from '../lib/shopBasket.ts';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function getClientCairoToday(): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Cairo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
    const month = parts.find((p) => p.type === 'month')?.value ?? '01';
    const day = parts.find((p) => p.type === 'day')?.value ?? '01';
    return `${year}-${month}-${day}`;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function addDaysYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days, 12, 0, 0));
  const yr = dt.getUTCFullYear();
  const mo = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const da = String(dt.getUTCDate()).padStart(2, '0');
  return `${yr}-${mo}-${da}`;
}

const DEFAULT_PUBLIC_ITEMS: PublicShopItem[] = SHOP_ITEMS.map((item) => ({
  id: item.id,
  artwork: item.artwork,
  priceEgp: item.priceEgp,
  name: item.name,
  soldOut: false,
}));

interface ShopPageProps {
  initialItems?: PublicShopItem[];
}

export function ShopPage({ initialItems }: ShopPageProps = {}) {
  const { lang, t, isRtl } = useLanguage();
  const { navigate } = useRouter();
  const { basket, totalItems, addItem, setQuantity, removeItem } = useShopBasket();

  const defaultToday = useMemo(() => getClientCairoToday(), []);
  const [cairoToday, setCairoToday] = useState(defaultToday);
  const [maxCollectionDate, setMaxCollectionDate] = useState(() =>
    addDaysYmd(defaultToday, MAX_COLLECTION_DAYS_AHEAD),
  );
  const [items, setItems] = useState<PublicShopItem[]>(
    initialItems ?? DEFAULT_PUBLIC_ITEMS,
  );
  const [loading, setLoading] = useState(!initialItems);
  const [justAddedId, setJustAddedId] = useState<ShopItemId | null>(null);

  const [collectionDate, setCollectionDate] = useState(defaultToday);
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const refreshItems = async () => {
    try {
      const data = await api.getShopItems();
      setItems(data.items);
      setCairoToday(data.cairoToday);
      setMaxCollectionDate(data.maxCollectionDate);
      setCollectionDate((prev) => {
        if (prev >= data.cairoToday && prev <= data.maxCollectionDate) return prev;
        return data.cairoToday;
      });
    } catch {
      // Keep fallback items on network hiccup
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialItems) return;
    void refreshItems();
  }, [initialItems]);

  const itemMap = useMemo(
    () => new Map<ShopItemId, PublicShopItem>(items.map((item) => [item.id, item])),
    [items],
  );

  const basketLines = useMemo(() => {
    const lines: Array<{ item: PublicShopItem; quantity: number; lineTotal: number }> =
      [];
    for (const [id, qty] of Object.entries(basket)) {
      if (!qty || qty <= 0) continue;
      const found = itemMap.get(id as ShopItemId);
      if (!found) continue;
      lines.push({
        item: found,
        quantity: qty,
        lineTotal: found.priceEgp * qty,
      });
    }
    return lines;
  }, [basket, itemMap]);

  const previewTotal = basketLines.reduce((sum, line) => sum + line.lineTotal, 0);

  const handleAdd = (itemId: ShopItemId) => {
    const res = addItem(itemId, 1);
    if (res.added > 0) {
      setJustAddedId(itemId);
      setFormError(null);
      if (typeof window !== 'undefined') {
        window.setTimeout(() => {
          setJustAddedId((curr) => (curr === itemId ? null : curr));
        }, 1600);
      }
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (basketLines.length === 0) {
      setFormError(t.emptyBasket);
      return;
    }

    if (collectionDate < cairoToday || collectionDate > maxCollectionDate) {
      setFormError(
        `${t.collectionDay}: ${cairoToday} – ${maxCollectionDate}`,
      );
      return;
    }

    const trimmedEmail = email.trim();
    if (!EMAIL_RE.test(trimmedEmail)) {
      setFormError(t.errorEmail);
      return;
    }

    if (!consent) {
      setFormError(t.errorConsent);
      return;
    }

    setSubmitting(true);
    try {
      const hold = await api.createShopHold({
        items: basketLines.map((line) => ({
          itemId: line.item.id,
          quantity: line.quantity,
        })),
        collectionDate,
        email: trimmedEmail,
        consent,
      });
      navigate(hold.paymentUrl);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'OUT_OF_STOCK' || err.code === 'ITEM_UNAVAILABLE') {
          setFormError(t.errorShopOutOfStock);
          void refreshItems();
        } else if (err.code === 'INVALID_EMAIL') {
          setFormError(t.errorEmail);
        } else if (err.code === 'CONSENT_REQUIRED') {
          setFormError(t.errorConsent);
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError(
          lang === 'ar'
            ? 'تعذّر حجز المنتجات. حاول مرة أخرى.'
            : 'Could not reserve items. Please try again.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={lang}
      className="min-h-screen bg-white text-[#10282c] flex flex-col"
    >
      <VisitorHeader maxWidthClass="max-w-3xl" />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 lg:py-10 space-y-8">
        {/* Heading + Sample prices + Collect notice + Basket jump */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#10282c]">
                {t.shop}
              </h1>
              <p className="text-sm text-neutral-600 mt-0.5">{t.samplePrices}</p>
            </div>

            <a
              href="#basket"
              className="min-h-[44px] px-4 rounded-xl bg-[#eef6f7] border border-[#0d6b76]/30 text-base font-semibold text-[#0d6b76] hover:bg-[#dceeef] inline-flex items-center gap-2 transition-colors"
            >
              <ShoppingBag className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t.basket}</span>
              <span className="tabular-nums">({totalItems})</span>
            </a>
          </div>

          <div className="rounded-xl border border-[#0d6b76]/25 bg-[#eef6f7] px-4 py-3 text-sm text-[#10282c]">
            {t.collectNoDelivery}
          </div>
        </section>

        {/* Product catalog grid */}
        <section aria-label={t.shop}>
          {loading && items.length === 0 ? (
            <p className="py-10 text-center text-base text-neutral-600">
              {t.pleaseWait}
            </p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
              {items.map((item) => {
                const artwork = getArtworkById(item.artwork);
                const qtyInBasket = basket[item.id] ?? 0;
                const atLimit =
                  qtyInBasket >= MAX_QTY_PER_SHOP_ITEM ||
                  totalItems >= MAX_TOTAL_SHOP_ITEMS;
                const showAdded = justAddedId === item.id;

                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-neutral-200 bg-white overflow-hidden flex flex-col"
                  >
                    <Link
                      to={`/shop/${item.id}`}
                      className="block"
                    >
                      <ShopProductIllustration
                        itemId={item.id}
                        artworkId={item.artwork}
                        label={item.name[lang]}
                      />
                    </Link>

                    <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-x-2 gap-y-0.5">
                          <h2 className="text-base sm:text-lg font-bold text-[#10282c] leading-snug">
                            <Link
                              to={`/shop/${item.id}`}
                              className="hover:text-[#0d6b76] transition-colors"
                            >
                              {item.name[lang]}
                            </Link>
                          </h2>
                          <span className="text-lg font-bold text-[#0d6b76] tabular-nums whitespace-nowrap">
                            {lang === 'ar'
                              ? `${item.priceEgp} ${t.currency}`
                              : `${t.currency} ${item.priceEgp}`}
                          </span>
                        </div>

                        {artwork && (
                          <Link
                            to={`/art/${artwork.id}`}
                            className="inline-block text-sm font-medium text-[#0d6b76] hover:underline"
                          >
                            {artwork.title[lang]}
                          </Link>
                        )}
                      </div>

                      <div className="space-y-2 pt-1">
                        {item.soldOut ? (
                          <div className="min-h-[44px] rounded-xl border border-neutral-200 bg-neutral-100 px-4 text-base font-semibold text-neutral-600 flex items-center justify-center">
                            {t.soldOut}
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={atLimit}
                            onClick={() => handleAdd(item.id)}
                            className="w-full min-h-[44px] rounded-full bg-[#0d6b76] px-2 sm:px-4 py-2 text-[15px] sm:text-base font-semibold text-white hover:bg-[#09525b] disabled:bg-neutral-200 disabled:text-neutral-600 inline-flex items-center justify-center gap-2 transition-colors"
                          >
                            {showAdded ? (
                              <>
                                <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
                                <span>{t.addedToBasket}</span>
                              </>
                            ) : (
                              <>
                                <Plus className="hidden sm:block w-5 h-5 shrink-0" aria-hidden="true" />
                                <span>{t.addToBasket}</span>
                                {qtyInBasket > 0 && (
                                  <span className="text-sm opacity-90 tabular-nums">
                                    ({qtyInBasket})
                                  </span>
                                )}
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Basket & click-and-collect checkout */}
        <section
          id="basket"
          aria-labelledby="basket-heading"
          className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-neutral-200 pb-3">
            <h2
              id="basket-heading"
              className="text-xl font-bold text-[#10282c] flex items-center gap-2"
            >
              <ShoppingBag className="w-5 h-5 text-[#0d6b76] shrink-0" aria-hidden="true" />
              <span>{t.basket}</span>
              <span className="text-base font-medium text-neutral-600 tabular-nums">
                ({totalItems}/{MAX_TOTAL_SHOP_ITEMS})
              </span>
            </h2>
            <p className="text-sm text-neutral-600">{t.shopBasketLimitNote}</p>
          </div>

          {basketLines.length === 0 ? (
            <p className="text-base text-neutral-600 py-4 text-center">
              {t.emptyBasket}
            </p>
          ) : (
            <form onSubmit={handleCheckout} noValidate className="space-y-5">
              <ul className="divide-y divide-neutral-100">
                {basketLines.map(({ item, quantity, lineTotal }) => {
                  const canIncrement =
                    !item.soldOut &&
                    quantity < MAX_QTY_PER_SHOP_ITEM &&
                    totalItems < MAX_TOTAL_SHOP_ITEMS;
                  return (
                    <li
                      key={item.id}
                      className="py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/shop/${item.id}`}
                          className="text-base font-semibold text-[#10282c] hover:text-[#0d6b76]"
                        >
                          {item.name[lang]}
                        </Link>
                        <p className="text-sm text-neutral-600 tabular-nums">
                          {lang === 'ar'
                            ? `${item.priceEgp} ${t.currency} × ${quantity} = ${lineTotal} ${t.currency}`
                            : `${t.currency} ${item.priceEgp} × ${quantity} = ${t.currency} ${lineTotal}`}
                        </p>
                        {item.soldOut && (
                          <p className="text-sm font-semibold text-[#8f2616]">
                            {t.soldOut}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setQuantity(item.id, quantity - 1)}
                          aria-label={`${t.removeItem} 1 ${item.name[lang]}`}
                          className="min-w-[44px] min-h-[44px] rounded-xl border border-neutral-300 bg-white text-[#10282c] hover:border-[#0d6b76] inline-flex items-center justify-center"
                        >
                          <Minus className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <span className="min-w-[28px] text-center text-base font-bold tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          disabled={!canIncrement}
                          onClick={() => setQuantity(item.id, quantity + 1)}
                          aria-label={`${t.addToBasket} ${item.name[lang]}`}
                          className="min-w-[44px] min-h-[44px] rounded-xl border border-neutral-300 bg-white text-[#10282c] hover:border-[#0d6b76] disabled:opacity-40 inline-flex items-center justify-center"
                        >
                          <Plus className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label={`${t.removeItem} ${item.name[lang]}`}
                          className="min-w-[44px] min-h-[44px] rounded-xl text-[#b9321f] hover:bg-[#fef2f0] inline-flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="rounded-xl border border-[#0d6b76]/25 bg-[#eef6f7] px-4 py-3 text-sm text-[#10282c] space-y-1">
                <p className="font-semibold">{t.collectNoDelivery}</p>
                <p>{t.demoNotice}</p>
              </div>

              {/* Collection day (today to 14 days from now) */}
              <div className="space-y-1.5">
                <label
                  htmlFor="shop-collection-date"
                  className="block text-base font-semibold text-[#10282c]"
                >
                  {t.collectionDay}
                </label>
                <input
                  id="shop-collection-date"
                  type="date"
                  dir="ltr"
                  min={cairoToday}
                  max={maxCollectionDate}
                  value={collectionDate}
                  onChange={(e) => {
                    setCollectionDate(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  className="w-full min-h-[48px] rounded-xl border border-neutral-300 bg-white px-3.5 text-base text-[#10282c] tabular-nums ltr-isolate"
                  required
                />
              </div>

              {/* Email input */}
              <div className="space-y-1.5">
                <label
                  htmlFor="shop-order-email"
                  className="block text-base font-semibold text-[#10282c]"
                >
                  {t.emailForOrder}
                </label>
                <input
                  id="shop-order-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="visitor@example.com"
                  className="w-full min-h-[48px] rounded-xl border border-neutral-300 bg-white px-3.5 text-base text-[#10282c] ltr-isolate"
                  required
                />
              </div>

              {/* Consent checkbox */}
              <label className="flex items-start gap-3 min-h-[44px] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => {
                    setConsent(e.target.checked);
                    if (formError) setFormError(null);
                  }}
                  className="mt-1 w-6 h-6 shrink-0 accent-[#0d6b76] rounded"
                />
                <span className="text-base leading-snug text-[#10282c]">
                  {t.shopConsent}
                </span>
              </label>

              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#e8604a] bg-[#fef2f0] px-4 py-3 text-base font-medium text-[#8f2616] flex items-start gap-2.5"
                >
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="pt-3 border-t border-neutral-200 space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-base font-semibold text-[#10282c]">
                    {t.total}
                  </span>
                  <span className="text-2xl font-bold text-[#10282c] tabular-nums">
                    {lang === 'ar'
                      ? `${previewTotal} ${t.currency}`
                      : `${t.currency} ${previewTotal}`}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={submitting || basketLines.some((l) => l.item.soldOut)}
                  className="w-full min-h-[50px] rounded-xl bg-[#0d6b76] px-5 py-3 text-base font-semibold text-white hover:bg-[#09525b] disabled:bg-neutral-300 disabled:text-neutral-600 transition-colors"
                >
                  {submitting ? t.pleaseWait : t.payTest}
                </button>
              </div>
            </form>
          )}
        </section>
      </main>

      <VisitorFooter />
      <MobileBottomBar />
    </div>
  );
}
