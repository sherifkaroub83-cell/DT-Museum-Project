import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.tsx';
import { getLastTicketToken } from '../lib/lastTicket.ts';
import { Link, useRouter } from '../lib/router.tsx';
import { getShopBasketCount, useShopBasket } from '../lib/shopBasket.ts';
import { BrandMark } from './BrandMark.tsx';

interface VisitorHeaderProps {
  compact?: boolean;
  /** Kept for older pages. The header now has one width everywhere, so it does not jump. */
  maxWidthClass?: string;
  onHomeClick?: () => void;
}

export function VisitorHeader({ compact = false, onHomeClick }: VisitorHeaderProps) {
  const { lang, t, toggleLang } = useLanguage();
  const { pathname, navigate } = useRouter();
  const path = pathname.replace(/\/+$/, '') || '/';
  const under = (base: string) => path === base || path.startsWith(`${base}/`);

  const items = [
    { to: '/', label: t.home, active: path === '/' || under('/gallery') || under('/art') },
    { to: '/artists', label: t.artists, active: under('/artists') },
    { to: '/tour', label: t.virtualTour, active: under('/tour') },
    { to: '/events', label: t.events, active: under('/events') },
    { to: '/play', label: t.play, active: under('/play') },
    { to: '/shop', label: t.shop, active: under('/shop') || under('/order') },
  ];

  const handleMyTicketClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    const savedToken = getLastTicketToken();
    navigate(savedToken ? `/ticket/${encodeURIComponent(savedToken)}` : '/my-ticket');
  };

  const linkClass = (active: boolean) =>
    `min-h-[44px] px-2 xl:px-3 rounded-lg text-base font-medium inline-flex items-center whitespace-nowrap transition-colors ${
      active ? 'bg-[#09525b] text-white font-semibold' : 'text-white hover:bg-[#09525b]'
    }`;

  const brand = (
    <>
      <BrandMark className="w-9 h-9 shrink-0" />
      <span>{t.museumName}</span>
    </>
  );
  const brandClass =
    'text-lg min-[360px]:text-xl font-bold text-white min-h-[44px] inline-flex items-center gap-2.5 whitespace-nowrap';

  return (
    <header className={`bg-[#0d6b76] text-white w-full ${compact ? '' : 'sticky top-0 z-30'}`}>
      {!compact && (
        <a
          href="#main"
          onClick={(e) => {
            e.preventDefault();
            document.querySelector<HTMLElement>('main')?.focus();
          }}
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:text-base focus:font-semibold focus:text-[#10282c]"
        >
          {t.skipToContent}
        </a>
      )}
      <div
        className={`mx-auto px-4 py-2.5 flex items-center justify-between gap-3 ${
          compact ? '' : 'max-w-6xl'
        }`}
      >
        <div className="flex items-center gap-4 min-w-0">
          {onHomeClick ? (
            <button type="button" onClick={onHomeClick} className={brandClass}>
              {brand}
            </button>
          ) : (
            <Link to="/" className={brandClass}>
              {brand}
            </Link>
          )}

          {!compact && (
            <nav aria-label="Desktop visitor navigation" className="hidden lg:flex items-center gap-1">
              {items.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={item.active ? 'page' : undefined}
                  className={linkClass(item.active)}
                >
                  {item.label}
                </Link>
              ))}
              <a
                href="/my-ticket"
                onClick={handleMyTicketClick}
                aria-current={under('/my-ticket') || under('/ticket') ? 'page' : undefined}
                className={linkClass(under('/my-ticket') || under('/ticket'))}
              >
                {t.myTicket}
              </a>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!compact && <BasketLink />}
          <button
            type="button"
            onClick={toggleLang}
            lang={lang === 'en' ? 'ar' : 'en'}
            className="min-h-[44px] px-3 rounded-lg text-base font-medium text-white hover:bg-[#09525b] transition-colors whitespace-nowrap"
          >
            {t.switchLanguage}
          </button>
          {!compact && (
            <Link
              to="/book"
              className="hidden lg:inline-flex min-h-[44px] px-5 rounded-full bg-white text-base font-bold text-[#0d6b76] hover:bg-[#f4c9bb] items-center whitespace-nowrap transition-colors"
            >
              {t.bookAVisit}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

function BasketLink() {
  const { t } = useLanguage();
  const { basket } = useShopBasket();
  const count = getShopBasketCount(basket);
  return (
    <Link
      to={count > 0 ? '/shop#basket' : '/shop'}
      aria-label={count > 0 ? `${t.shop}, ${t.basket}: ${count}` : t.shop}
      className="relative min-h-[44px] min-w-[44px] rounded-lg text-white hover:bg-[#09525b] inline-flex items-center justify-center transition-colors"
    >
      <ShoppingBag className="w-6 h-6" aria-hidden="true" />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-0.5 end-0.5 min-w-5 h-5 px-1 rounded-full bg-white text-[#0d6b76] text-xs font-bold inline-flex items-center justify-center tabular-nums"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
