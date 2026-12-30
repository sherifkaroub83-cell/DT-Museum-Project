import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ShoppingBag } from 'lucide-react';
import type { PublicShopOrder } from '../../shared/types.ts';
import { formatVisitDate } from '../../shared/translations.ts';
import { MobileBottomBar } from '../components/MobileBottomBar.tsx';
import { QrCodeBox } from '../components/QrCodeBox.tsx';
import { VisitorHeader } from '../components/VisitorHeader.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { api, ApiError } from '../lib/api.ts';
import { Link } from '../lib/router.tsx';

interface OrderPageProps {
  secretToken: string;
  initialOrder?: PublicShopOrder | null;
}

export function OrderPage({ secretToken, initialOrder }: OrderPageProps) {
  const { lang, t, isRtl } = useLanguage();
  const [order, setOrder] = useState<PublicShopOrder | null>(initialOrder ?? null);
  const [loading, setLoading] = useState(initialOrder === undefined);
  const [notFound, setNotFound] = useState(initialOrder === null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialOrder !== undefined) return;
    let active = true;
    setLoading(true);
    setNotFound(false);
    setErrorMsg(null);

    api
      .getShopOrder(secretToken)
      .then((res) => {
        if (active) setOrder(res);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
        } else {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : lang === 'ar'
                ? 'تعذّر تحميل الطلب.'
                : 'Unable to load order.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [secretToken, initialOrder, lang]);

  useEffect(() => {
    if (
      initialOrder !== undefined ||
      !order ||
      order.status === 'handed_over' ||
      typeof document === 'undefined'
    ) {
      return;
    }
    let active = true;
    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      api
        .getShopOrder(secretToken)
        .then((res) => {
          if (active) setOrder(res);
        })
        .catch(() => {
          // Non-blocking refresh
        });
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [secretToken, initialOrder, order?.status]);

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={lang}
      className="min-h-screen bg-white text-[#10282c] flex flex-col pb-20 lg:pb-0"
    >
      <VisitorHeader />

      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-6 space-y-5">
        {loading ? (
          <div className="py-12 text-center text-base text-neutral-600">
            {t.pleaseWait}
          </div>
        ) : notFound || !order ? (
          <section className="rounded-2xl border border-neutral-200 p-6 text-center space-y-4">
            <AlertCircle
              className="w-10 h-10 text-[#e8604a] mx-auto"
              aria-hidden="true"
            />
            <h1 className="text-xl font-bold text-[#10282c]">
              {errorMsg ?? t.orderNotFound}
            </h1>
            <Link
              to="/shop"
              className="min-h-[48px] px-6 rounded-xl bg-[#0d6b76] text-base font-semibold text-white hover:bg-[#09525b] inline-flex items-center justify-center"
            >
              {t.backToShop}
            </Link>
          </section>
        ) : (
          <>
            <article className="rounded-2xl border border-neutral-200 bg-white overflow-hidden shadow-sm">
              <div className="bg-[#0d6b76] text-white px-5 py-4 flex items-center justify-center gap-2">
                <ShoppingBag className="w-5 h-5 shrink-0" aria-hidden="true" />
                <h1 className="text-2xl font-bold">{t.yourOrder}</h1>
              </div>

              <div className="p-5 space-y-5 text-center">
                {/* QR picture holds ONLY the S-XXXXXX order code */}
                <div className="space-y-3">
                  <QrCodeBox code={order.code} size={184} />
                  <div
                    className="text-3xl sm:text-4xl font-bold tracking-[0.14em] sm:tracking-[0.16em] text-[#10282c] tabular-nums ltr-isolate select-all break-all"
                    aria-label={`Order code ${order.code}`}
                  >
                    {order.code}
                  </div>
                  <p className="text-base font-medium text-[#10282c]">
                    {t.showCodeAtDesk}
                  </p>
                  <p className="text-sm text-neutral-700">{t.collectNoDelivery}</p>
                </div>

                {/* Collection status */}
                <div
                  className={`rounded-xl px-4 py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2 ${
                    order.status === 'handed_over'
                      ? 'bg-[#eef8f2] text-[#0e5630] border border-[#147a44]/30'
                      : 'bg-[#eef6f7] text-[#0d6b76] border border-[#0d6b76]/25'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {order.status === 'handed_over'
                      ? `${t.orderHandedOverStatus}${order.handedOverAt ? ` (${order.handedOverAt})` : ''}`
                      : t.orderReadyStatus}
                  </span>
                </div>

                {/* Collection day & total */}
                <dl className="border-t border-neutral-200 pt-4 grid grid-cols-2 gap-3 text-start">
                  <div className="rounded-xl bg-neutral-50 p-3">
                    <dt className="text-sm text-neutral-600">{t.collectionDay}</dt>
                    <dd className="text-base font-semibold text-[#10282c] tabular-nums ltr-isolate mt-0.5">
                      {formatVisitDate(order.collectionDate, lang)}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-neutral-50 p-3">
                    <dt className="text-sm text-neutral-600">{t.total}</dt>
                    <dd className="text-base font-semibold text-[#10282c] tabular-nums mt-0.5">
                      {lang === 'ar'
                        ? `${order.totalEgp} ${t.currency}`
                        : `${t.currency} ${order.totalEgp}`}
                    </dd>
                  </div>
                </dl>

                {/* Ordered items */}
                <div className="border-t border-neutral-200 pt-4 text-start space-y-2">
                  <h2 className="text-sm font-semibold text-neutral-600">
                    {t.orderItemsLabel}
                  </h2>
                  <ul className="divide-y divide-neutral-100 text-base">
                    {order.items.map((line) => (
                      <li
                        key={line.itemId}
                        className="py-2 flex items-center justify-between gap-2"
                      >
                        <span className="font-medium text-[#10282c]">
                          {line.name[lang]}{' '}
                          <span className="text-neutral-600 tabular-nums">
                            × {line.quantity}
                          </span>
                        </span>
                        <span className="font-semibold text-[#10282c] tabular-nums whitespace-nowrap">
                          {lang === 'ar'
                            ? `${line.lineTotalEgp} ${t.currency}`
                            : `${t.currency} ${line.lineTotalEgp}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-neutral-200 pt-4 space-y-1.5 text-sm text-neutral-700">
                  <p>{t.saveOrder}</p>
                  <p>{t.orderEmailLater}</p>
                </div>
              </div>
            </article>

            <Link
              to="/shop"
              className="w-full min-h-[48px] rounded-xl border-2 border-[#0d6b76] bg-white px-5 py-2.5 text-base font-semibold text-[#0d6b76] hover:bg-[#eef6f7] inline-flex items-center justify-center transition-colors"
            >
              {t.backToShop}
            </Link>
          </>
        )}
      </main>

      <MobileBottomBar />
    </div>
  );
}
