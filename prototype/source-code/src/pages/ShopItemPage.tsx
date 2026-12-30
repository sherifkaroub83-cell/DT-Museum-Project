import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Minus,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { getArtworkById } from '../../shared/catalog.ts';
import {
  getShopItemById,
  MAX_QTY_PER_SHOP_ITEM,
  MAX_TOTAL_SHOP_ITEMS,
} from '../../shared/shopCatalog.ts';
import type { PublicShopItem } from '../../shared/types.ts';
import { MobileBottomBar } from '../components/MobileBottomBar.tsx';
import { ShopProductIllustration } from '../components/ShopProductIllustration.tsx';
import { VisitorFooter } from '../components/VisitorFooter.tsx';
import { VisitorHeader } from '../components/VisitorHeader.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { api, ApiError } from '../lib/api.ts';
import { Link } from '../lib/router.tsx';
import { useShopBasket } from '../lib/shopBasket.ts';

interface ShopItemPageProps {
  itemId: string;
  initialItem?: PublicShopItem | null;
}

export function ShopItemPage({ itemId, initialItem }: ShopItemPageProps) {
  const { lang, t, isRtl } = useLanguage();
  const { basket, totalItems, addItem } = useShopBasket();

  const staticDef = getShopItemById(itemId);
  const [item, setItem] = useState<PublicShopItem | null>(() => {
    if (initialItem !== undefined) return initialItem;
    if (!staticDef) return null;
    return {
      id: staticDef.id,
      artwork: staticDef.artwork,
      priceEgp: staticDef.priceEgp,
      name: staticDef.name,
      soldOut: false,
    };
  });
  const [notFound, setNotFound] = useState(
    initialItem === undefined ? !staticDef : initialItem === null,
  );
  const [qty, setQty] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (initialItem !== undefined) return;
    if (!staticDef) {
      setNotFound(true);
      setItem(null);
      return;
    }
    let active = true;
    api
      .getShopItem(itemId)
      .then((res) => {
        if (!active) return;
        setItem(res);
        setNotFound(false);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
          setItem(null);
        }
      });
    return () => {
      active = false;
    };
  }, [itemId, initialItem, staticDef]);

  const BackIcon = isRtl ? ArrowRight : ArrowLeft;
  const artwork = item ? getArtworkById(item.artwork) : null;
  const inBasket = item ? (basket[item.id] ?? 0) : 0;
  const remainingItemQuota = Math.max(
    0,
    Math.min(
      MAX_QTY_PER_SHOP_ITEM - inBasket,
      MAX_TOTAL_SHOP_ITEMS - totalItems,
    ),
  );

  const handleAdd = () => {
    if (!item || item.soldOut || remainingItemQuota <= 0) return;
    const toAdd = Math.min(qty, remainingItemQuota);
    const res = addItem(item.id, toAdd);
    if (res.added > 0) {
      setAddedFeedback(true);
      setQty(1);
      if (typeof window !== 'undefined') {
        window.setTimeout(() => setAddedFeedback(false), 1800);
      }
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={lang}
      className="min-h-screen bg-white text-[#10282c] flex flex-col"
    >
      <VisitorHeader maxWidthClass="max-w-2xl" />

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to="/shop"
            className="min-h-[44px] inline-flex items-center gap-2 text-base font-medium text-[#0d6b76] hover:underline"
          >
            <BackIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t.shop}</span>
          </Link>

          <Link
            to="/shop#basket"
            className="min-h-[44px] px-3.5 rounded-xl bg-[#eef6f7] border border-[#0d6b76]/30 text-sm font-semibold text-[#0d6b76] hover:bg-[#dceeef] inline-flex items-center gap-2"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {t.basket} ({totalItems})
            </span>
          </Link>
        </div>

        {notFound || !item ? (
          <section className="rounded-2xl border border-neutral-200 p-6 text-center space-y-4">
            <AlertCircle
              className="w-10 h-10 text-[#e8604a] mx-auto"
              aria-hidden="true"
            />
            <h1 className="text-xl font-bold text-[#10282c]">{t.itemNotFound}</h1>
            <Link
              to="/shop"
              className="min-h-[48px] px-6 rounded-xl bg-[#0d6b76] text-base font-semibold text-white hover:bg-[#09525b] inline-flex items-center justify-center"
            >
              {t.backToShop}
            </Link>
          </section>
        ) : (
          <article className="space-y-6">
            <ShopProductIllustration
              itemId={item.id}
              artworkId={item.artwork}
              label={item.name[lang]}
              className="w-full aspect-[4/3]"
            />

            <div className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h1 className="text-2xl sm:text-3xl font-bold text-[#10282c]">
                  {item.name[lang]}
                </h1>
                <p className="text-2xl font-bold text-[#0d6b76] tabular-nums">
                  {lang === 'ar'
                    ? `${item.priceEgp} ${t.currency}`
                    : `${t.currency} ${item.priceEgp}`}
                </p>
              </div>
              <p className="text-sm text-neutral-600">{t.samplePrices}</p>
            </div>

            <div className="rounded-xl border border-[#0d6b76]/25 bg-[#eef6f7] px-4 py-3 text-sm text-[#10282c]">
              {t.collectNoDelivery}
            </div>

            {item.soldOut ? (
              <div className="min-h-[50px] rounded-xl border border-neutral-200 bg-neutral-100 px-5 text-base font-semibold text-neutral-600 flex items-center justify-center">
                {t.soldOut}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center rounded-xl border border-neutral-300 bg-white">
                    <button
                      type="button"
                      disabled={qty <= 1}
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      aria-label={t.removeItem}
                      className="min-w-[44px] min-h-[48px] inline-flex items-center justify-center text-[#10282c] disabled:opacity-40"
                    >
                      <Minus className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <span
                      className="min-w-[36px] text-center text-base font-bold tabular-nums"
                      aria-label={t.quantityLabel}
                    >
                      {qty}
                    </span>
                    <button
                      type="button"
                      disabled={qty >= Math.max(1, remainingItemQuota)}
                      onClick={() =>
                        setQty((q) =>
                          Math.min(Math.max(1, remainingItemQuota), q + 1),
                        )
                      }
                      aria-label={t.addToBasket}
                      className="min-w-[44px] min-h-[48px] inline-flex items-center justify-center text-[#10282c] disabled:opacity-40"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={remainingItemQuota <= 0}
                    onClick={handleAdd}
                    className="flex-1 min-h-[50px] rounded-xl bg-[#0d6b76] px-5 py-3 text-base font-semibold text-white hover:bg-[#09525b] disabled:bg-neutral-300 disabled:text-neutral-600 inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    {addedFeedback ? (
                      <>
                        <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span>{t.addedToBasket}</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span>{t.addToBasket}</span>
                      </>
                    )}
                  </button>
                </div>

                {inBasket > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-neutral-700">
                    <span className="tabular-nums">
                      {inBasket} {t.inBasket} · {t.shopBasketLimitNote}
                    </span>
                    <Link
                      to="/shop#basket"
                      className="font-semibold text-[#0d6b76] hover:underline"
                    >
                      {t.viewBasketAndCheckout}
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Link to the matching artwork */}
            {artwork && (
              <section
                aria-labelledby="item-artwork-heading"
                className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4 flex items-center gap-4"
              >
                <img
                  src={artwork.imageUrl}
                  alt={artwork.altText[lang]}
                  className="w-24 h-20 rounded-xl object-cover border border-neutral-200 shrink-0 bg-white"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <h2
                    id="item-artwork-heading"
                    className="text-base font-bold text-[#10282c]"
                  >
                    {artwork.title[lang]}
                  </h2>
                  <Link
                    to={`/art/${artwork.id}`}
                    className="min-h-[44px] inline-flex items-center text-sm font-semibold text-[#0d6b76] hover:underline"
                  >
                    {t.viewArtwork}
                  </Link>
                </div>
              </section>
            )}
          </article>
        )}
      </main>

      <VisitorFooter />
      <MobileBottomBar />
    </div>
  );
}
