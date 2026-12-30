import React, { lazy, Suspense, useEffect, useRef } from 'react';
import { getArtworkById, getGalleryById } from '../shared/catalog.ts';
import { getEventById } from '../shared/eventsAndGroups.ts';
import { getShopItemById } from '../shared/shopCatalog.ts';
import { MobileBottomBar } from './components/MobileBottomBar.tsx';
import { VisitorHeader } from './components/VisitorHeader.tsx';
import { LanguageProvider, useLanguage } from './context/LanguageContext.tsx';
import { Link, RouterProvider, useRouter } from './lib/router.tsx';
import { BookingPage } from './pages/BookingPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { PaymentPage } from './pages/PaymentPage.tsx';
import { TicketPage } from './pages/TicketPage.tsx';

// Visitors download only what they open. Google sign-in and the staff tools load with the staff pages.
const ArtistPage = lazy(() => import('./pages/ArtistPage.tsx').then((m) => ({ default: m.ArtistPage })));
const ArtistsPage = lazy(() => import('./pages/ArtistsPage.tsx').then((m) => ({ default: m.ArtistsPage })));
const ArtworkPage = lazy(() => import('./pages/ArtworkPage.tsx').then((m) => ({ default: m.ArtworkPage })));
const EventDetailPage = lazy(() => import('./pages/EventDetailPage.tsx').then((m) => ({ default: m.EventDetailPage })));
const EventsPage = lazy(() => import('./pages/EventsPage.tsx').then((m) => ({ default: m.EventsPage })));
const GalleryPage = lazy(() => import('./pages/GalleryPage.tsx').then((m) => ({ default: m.GalleryPage })));
const JoinGroupPage = lazy(() => import('./pages/JoinGroupPage.tsx').then((m) => ({ default: m.JoinGroupPage })));
const MyTicketPage = lazy(() => import('./pages/MyTicketPage.tsx').then((m) => ({ default: m.MyTicketPage })));
const OrderPage = lazy(() => import('./pages/OrderPage.tsx').then((m) => ({ default: m.OrderPage })));
const PlayPage = lazy(() => import('./pages/PlayPage.tsx').then((m) => ({ default: m.PlayPage })));
const ShopItemPage = lazy(() => import('./pages/ShopItemPage.tsx').then((m) => ({ default: m.ShopItemPage })));
const ShopPage = lazy(() => import('./pages/ShopPage.tsx').then((m) => ({ default: m.ShopPage })));
const TourPage = lazy(() => import('./pages/TourPage.tsx').then((m) => ({ default: m.TourPage })));
const StaffApp = lazy(() => import('./StaffApp.tsx'));

const STAFF_PATHS = ['/gate', '/desk', '/results', '/shop-admin', '/stories-admin', '/photos-admin', '/print-codes', '/demo'];

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-white flex items-center justify-center p-6 text-center">
          <div className="max-w-md space-y-4">
            <h1 className="text-2xl font-bold text-[#10282c]">Something went wrong</h1>
            <p className="text-base text-neutral-700">
              Please reload the page to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-6 rounded-xl bg-[#0d6b76] text-base font-semibold text-white"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function AppRoutes() {
  const { pathname } = useRouter();
  const normalized = pathname.replace(/\/+$/, '') || '/';

  if (normalized === '/') {
    return <HomePage />;
  }

  if (normalized === '/events') {
    return <EventsPage />;
  }

  if (normalized === '/artists') return <ArtistsPage />;
  if (normalized.startsWith('/artists/')) {
    const artistId = safeDecode(normalized.slice('/artists/'.length));
    return <ArtistPage key={artistId} artistId={artistId} />;
  }

  if (normalized.startsWith('/events/')) {
    const eventId = safeDecode(normalized.slice('/events/'.length));
    return <EventDetailPage eventId={eventId} />;
  }

  if (normalized.startsWith('/join/')) {
    const token = safeDecode(normalized.slice('/join/'.length));
    return <JoinGroupPage token={token} />;
  }

  if (normalized === '/play') {
    return <PlayPage />;
  }

  if (normalized === '/tour') {
    return <TourPage />;
  }

  if (normalized === '/shop') {
    return <ShopPage />;
  }

  if (normalized.startsWith('/shop/')) {
    const itemId = safeDecode(normalized.slice('/shop/'.length));
    return <ShopItemPage itemId={itemId} />;
  }

  if (normalized.startsWith('/order/')) {
    const secretToken = safeDecode(normalized.slice('/order/'.length));
    return <OrderPage secretToken={secretToken} />;
  }

  if (normalized === '/book') {
    return <BookingPage />;
  }

  if (normalized.startsWith('/gallery/')) {
    const galleryId = safeDecode(normalized.slice('/gallery/'.length));
    return <GalleryPage galleryId={galleryId} />;
  }

  if (normalized.startsWith('/art/')) {
    const artworkId = safeDecode(normalized.slice('/art/'.length));
    return <ArtworkPage artworkId={artworkId} />;
  }

  if (normalized === '/my-ticket') {
    return <MyTicketPage />;
  }

  if (normalized.startsWith('/pay/')) {
    const holdId = safeDecode(normalized.slice('/pay/'.length));
    return <PaymentPage holdId={holdId} />;
  }

  if (normalized.startsWith('/ticket/')) {
    const secretToken = safeDecode(normalized.slice('/ticket/'.length));
    return <TicketPage secretToken={secretToken} />;
  }

  if (STAFF_PATHS.includes(normalized)) {
    return <StaffApp pathname={normalized} />;
  }

  return <NotFoundPage />;
}

function PageLoading() {
  const { t } = useLanguage();
  return (
    <div className="min-h-screen bg-white">
      <div className="h-16 bg-[#0d6b76]" />
      <p role="status" className="py-24 text-center text-base text-neutral-700">
        {t.pleaseWait}
      </p>
    </div>
  );
}

function NotFoundPage() {
  const { lang, t, isRtl } = useLanguage();
  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} lang={lang} className="min-h-screen bg-white text-[#10282c] flex flex-col">
      <VisitorHeader />
      <main className="flex-1 flex flex-col items-center justify-center gap-6 px-4 py-16 text-center">
        <img src="/artworks/city-2.svg" alt="" className="w-72 rounded-3xl" />
        <h1 className="text-3xl font-bold">{t.pageNotFound}</h1>
        <Link
          to="/"
          className="min-h-[50px] px-7 rounded-full bg-[#0d6b76] text-base font-bold text-white hover:bg-[#09525b] inline-flex items-center"
        >
          {t.home}
        </Link>
      </main>
      <MobileBottomBar />
    </div>
  );
}

/** Gives every page its own browser title, sets the document language and moves the focus after a page change. */
function PageEffects() {
  const { pathname } = useRouter();
  const { lang, t, isRtl } = useLanguage();
  const firstRender = useRef(true);
  const path = pathname.replace(/\/+$/, '') || '/';

  useEffect(() => {
    const [, section = '', id = ''] = path.split('/');
    const staffTitles: Record<string, string> = {
      gate: 'Gate',
      desk: 'Ticket desk',
      results: 'Results',
      'shop-admin': 'Shop admin',
      'stories-admin': 'Stories and posts',
      'photos-admin': 'Artist photos',
      'print-codes': 'Print codes',
      demo: 'Classroom demo',
    };
    const titles: Record<string, string | undefined> = {
      book: t.bookAVisit,
      pay: t.testPaymentTitle,
      ticket: t.yourTicket,
      'my-ticket': t.myTicket,
      play: t.artHunt,
      tour: t.virtualTour,
      join: t.joinAndBook,
      order: t.yourOrder,
      events: getEventById(id)?.title[lang] ?? t.events,
      shop: getShopItemById(id)?.name[lang] ?? t.shop,
      gallery: getGalleryById(id)?.name[lang],
      artists: t.artistsTitle,
      art: getArtworkById(id)?.title[lang],
    };
    const title = staffTitles[section] ?? titles[section];
    document.title = title ? `${title} | ${t.museumName}` : `${t.museumName}: ${t.tagline}`;
    document.documentElement.lang = staffTitles[section] ? 'en' : lang;
    document.documentElement.dir = !staffTitles[section] && isRtl ? 'rtl' : 'ltr';
  }, [path, lang, isRtl, t]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [path]);

  useEffect(() => {
    const mark = () => {
      const main = document.querySelector('main');
      if (main && !main.id) {
        main.id = 'main';
        main.setAttribute('tabindex', '-1');
      }
    };
    mark();
    const observer = new MutationObserver(mark);
    observer.observe(document.getElementById('root') ?? document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return null;
}

export default function App() {
  return (
    <AppErrorBoundary>
      <RouterProvider>
        <LanguageProvider>
          <PageEffects />
          <Suspense fallback={<PageLoading />}>
            <AppRoutes />
          </Suspense>
        </LanguageProvider>
      </RouterProvider>
    </AppErrorBoundary>
  );
}
