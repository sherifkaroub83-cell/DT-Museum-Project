import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import {
  GALLERIES,
  getArtworkById,
  getArtworksForGallery,
  getDailyArtwork,
} from '../../shared/catalog.ts';
import { EVENTS } from '../../shared/eventsAndGroups.ts';
import { formatDayButtonLabel, formatVisitDate } from '../../shared/translations.ts';
import type { HomeSummaryResponse } from '../../shared/types.ts';
import { MobileBottomBar } from '../components/MobileBottomBar.tsx';
import { StoriesStripAndViewer } from '../components/StoriesStripAndViewer.tsx';
import { ShopProductIllustration } from '../components/ShopProductIllustration.tsx';
import { VisitorFooter } from '../components/VisitorFooter.tsx';
import { VisitorHeader } from '../components/VisitorHeader.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { api } from '../lib/api.ts';
import { getEventArtwork } from '../lib/eventArt.ts';
import { Link } from '../lib/router.tsx';

function getClientCairoDateString(): string {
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

const FEATURED_ARTISTS = [
  {
    id: 'mahmoud-mokhtar',
    tone: 'bg-[#cfe6d4]',
    name: { en: 'Mahmoud Mokhtar', ar: 'محمود مختار' },
    line: { en: 'Egypt’s Awakening', ar: 'نهضة مصر' },
  },
  {
    id: 'mahmoud-said',
    tone: 'bg-[#bfe3f2]',
    name: { en: 'Mahmoud Said', ar: 'محمود سعيد' },
    line: { en: 'The light of Alexandria', ar: 'ضوء الإسكندرية' },
  },
  {
    id: 'gazbia-sirry',
    tone: 'bg-[#f4c9bb]',
    name: { en: 'Gazbia Sirry', ar: 'جاذبية سري' },
    line: { en: 'Strong women, bright colours', ar: 'نساء قويات وألوان زاهية' },
  },
  {
    id: 'aya-tarek',
    tone: 'bg-[#f2b84b]',
    name: { en: 'Aya Tarek', ar: 'آية طارق' },
    line: { en: 'Street art', ar: 'فن الشارع' },
  },
];

export function HomePage() {
  const { lang, t, isRtl } = useLanguage();
  const [homeData, setHomeData] = useState<HomeSummaryResponse | null>(null);
  const [loadingEntry, setLoadingEntry] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getHomeSummary()
      .then((res) => {
        if (active) setHomeData(res);
      })
      .catch(() => {
        // Keep client-computed daily artwork fallback if request fails
      })
      .finally(() => {
        if (active) setLoadingEntry(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const dailyArtwork =
    (homeData ? getArtworkById(homeData.dailyArtworkId) : null) ??
    getDailyArtwork(getClientCairoDateString());

  const ForwardIcon = isRtl ? ArrowLeft : ArrowRight;
  const next = homeData?.nextFreeEntry ?? null;
  const event = homeData ? homeData.nextEvent : EVENTS[0];
  const eventDate = homeData?.nextEvent?.date ?? null;
  const eventArt = event ? getEventArtwork(event.id) : null;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={lang}
      className="min-h-screen bg-white text-[#10282c] flex flex-col"
    >
      <VisitorHeader />

      <main className="flex-1 w-full">
        {/* 1. Hero: one artwork each day, the promise and the main action */}
        <section
          aria-labelledby="home-hero-heading"
          className="bg-[#084650] text-white"
          data-dark-surface="true"
        >
          <div className="max-w-6xl mx-auto lg:px-4 lg:py-10 grid lg:grid-cols-[1.15fr_1fr] lg:gap-12 lg:items-center">
            <Link to={`/art/${dailyArtwork.id}`} className="group block relative overflow-hidden lg:rounded-2xl">
              <img
                src={dailyArtwork.imageUrl}
                alt={dailyArtwork.altText[lang]}
                width={800}
                height={600}
                fetchPriority="high"
                className="art-zoom w-full block aspect-[5/4] sm:aspect-[16/9] lg:aspect-[4/3] object-cover"
              />
              <span className="absolute bottom-3 start-3 rounded-full bg-[#10282c] text-white px-4 py-2 text-sm font-medium">
                {t.artworkOfTheDay}: <strong>{dailyArtwork.title[lang]}</strong>
              </span>
            </Link>

            <div className="px-4 py-7 lg:p-0 space-y-6">
              <h1
                id="home-hero-heading"
                className="text-[2.6rem] sm:text-6xl font-bold leading-[1.12] text-balance"
              >
                {t.tagline.split(/(?<=[.!؟])\s+/).map((phrase) => (
                  <span key={phrase} className="inline-block me-[0.3em]">
                    {phrase}
                  </span>
                ))}
              </h1>

              <div className="flex flex-wrap gap-3">
                <Link
                  to="/book?source=home"
                  className="flex-1 sm:flex-none min-h-[54px] rounded-full bg-[#f4c9bb] px-7 text-lg font-bold text-[#10282c] hover:bg-white inline-flex items-center justify-center text-center transition-colors"
                >
                  {t.bookAVisit}
                </Link>
                <Link
                  to="/tour"
                  className="flex-1 sm:flex-none min-h-[54px] rounded-full border-2 border-white/70 px-7 text-lg font-bold text-white hover:bg-white hover:text-[#084650] inline-flex items-center justify-center text-center transition-colors"
                >
                  {t.virtualTour}
                </Link>
              </div>

              <p className="flex items-start gap-2.5 text-base text-white min-h-[3rem]">
                <Clock className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {t.nextFreeEntry}:{' '}
                  {loadingEntry ? (
                    t.pleaseWait
                  ) : next ? (
                    <strong>
                      {formatDayButtonLabel(next.date, next.dayOffset, lang)}{' '}
                      <span className="tabular-nums ltr-isolate">{next.time}</span>{' '}
                      <span className="font-medium">
                        ({next.freePlaces} {t.placesLeft})
                      </span>
                    </strong>
                  ) : (
                    <strong>{t.full}</strong>
                  )}
                </span>
              </p>
            </div>
          </div>
        </section>

        <div className="max-w-6xl mx-auto px-4 py-8 lg:py-12 space-y-12 lg:space-y-16">
          <StoriesStripAndViewer />

          {/* 2. What a young visitor can do */}
          <section aria-labelledby="home-do-heading" className="space-y-5">
            <h2 id="home-do-heading" className="text-2xl sm:text-3xl font-bold">
              {t.makeItYours}
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
              <FeatureCard to="/play" title={t.artHunt} text={t.huntTeaser} tone="bg-[#e8604a] text-[#10282c]">
                <HuntPicture />
              </FeatureCard>
              <FeatureCard to="/tour" title={t.virtualTour} text={t.tourTeaser} tone="bg-[#bfe3f2] text-[#10282c]">
                <TourPicture />
              </FeatureCard>
              <FeatureCard to="/shop" title={t.shop} text={t.shopTeaser} tone="bg-[#f2b84b] text-[#10282c]">
                <ShopProductIllustration
                  itemId="tote"
                  artworkId="sound-3"
                  label=""
                  className="h-full aspect-[4/3] !border-0 !bg-transparent"
                />
              </FeatureCard>
            </div>
          </section>

          {/* 3. Next evening event */}
          {event && (
            <section
              aria-labelledby="next-event-heading"
              className="rounded-3xl overflow-hidden bg-[#10282c] text-white grid md:grid-cols-2"
              data-dark-surface="true"
            >
              {eventArt && (
                <img
                  src={eventArt.imageUrl}
                  alt={eventArt.altText[lang]}
                  loading="lazy"
                  className="w-full h-full aspect-[16/9] md:aspect-[4/3] object-cover"
                />
              )}
              <div className="p-6 lg:p-10 flex flex-col justify-center gap-4">
                <h2 id="next-event-heading" className="text-base font-semibold text-[#f4c9bb]">
                  {t.nextEvent}
                </h2>
                <p className="text-3xl lg:text-4xl font-bold leading-tight">{event.title[lang]}</p>
                <p className="text-lg text-white/90">{event.text[lang]}</p>
                <p className="text-lg font-bold">
                  {eventDate && <>{formatVisitDate(eventDate, lang)}, </>}
                  <span className="tabular-nums ltr-isolate">{event.time}</span>
                </p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <Link
                    to={`/events/${event.id}`}
                    className="min-h-[50px] rounded-full bg-white px-6 text-base font-bold text-[#10282c] hover:bg-[#f4c9bb] inline-flex items-center transition-colors"
                  >
                    {t.bookThisEvent}
                  </Link>
                  <Link
                    to="/events"
                    className="min-h-[44px] inline-flex items-center gap-2 text-base font-semibold underline underline-offset-4"
                  >
                    {t.allEvents}
                  </Link>
                </div>
              </div>
            </section>
          )}

          {/* 4. Real Egyptian artists */}
          <section aria-labelledby="home-artists-heading" className="space-y-5">
            <h2 id="home-artists-heading" className="text-2xl sm:text-3xl font-bold">
              {t.meetTheArtists}
            </h2>
            <ul className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
              {FEATURED_ARTISTS.map((artist) => (
                <li key={artist.id}>
                  <Link
                    to={`/artists/${artist.id}`}
                    className={`group h-full min-h-32 lg:min-h-40 rounded-3xl p-4 lg:p-5 flex flex-col justify-end ${artist.tone}`}
                  >
                    <span className="text-xl lg:text-2xl font-bold leading-snug group-hover:underline underline-offset-4">
                      {artist.name[lang]}
                    </span>
                    <span className="text-sm">{artist.line[lang]}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              to="/artists"
              className="min-h-[50px] rounded-full bg-[#0d6b76] px-6 text-base font-bold text-white hover:bg-[#09525b] inline-flex items-center gap-2 transition-colors"
            >
              {t.allArtists}
              <ForwardIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
            </Link>
          </section>

          {/* 5. Galleries */}
          <section aria-labelledby="home-galleries-heading" className="space-y-8">
            <h2 id="home-galleries-heading" className="text-2xl sm:text-3xl font-bold">
              {t.exploreGalleries}
            </h2>
            {GALLERIES.map((gallery) => (
              <div key={gallery.id} className="space-y-3">
                <h3>
                  <Link
                    to={`/gallery/${gallery.id}`}
                    className="min-h-[44px] inline-flex items-center gap-2 text-xl font-bold hover:text-[#0d6b76] transition-colors"
                  >
                    {gallery.name[lang]}
                    <ForwardIcon className="w-5 h-5 shrink-0 text-[#0d6b76]" aria-hidden="true" />
                  </Link>
                </h3>
                <ul
                  aria-label={gallery.name[lang]}
                  className="quiet-scroll -mx-4 px-4 scroll-px-4 flex gap-4 overflow-x-auto snap-x snap-mandatory md:mx-0 md:px-0 md:grid md:grid-cols-3 md:overflow-visible"
                >
                  {getArtworksForGallery(gallery.id).map((artwork) => (
                    <li key={artwork.id} className="snap-start shrink-0 w-[72vw] max-w-[300px] md:w-auto md:max-w-none">
                      <Link to={`/art/${artwork.id}`} className="group block">
                        <span className="block overflow-hidden rounded-2xl">
                          <img
                            src={artwork.imageUrl}
                            alt={artwork.altText[lang]}
                            loading="lazy"
                            className="art-zoom w-full block aspect-[4/3] object-cover"
                          />
                        </span>
                        <span className="block pt-3 text-lg font-semibold group-hover:text-[#0d6b76] transition-colors">
                          {artwork.title[lang]}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        </div>
      </main>

      <VisitorFooter />
      <MobileBottomBar />
    </div>
  );
}

function FeatureCard({
  to,
  title,
  text,
  tone,
  children,
}: {
  to: string;
  title: string;
  text: string;
  tone: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      to={to}
      className={`group rounded-3xl overflow-hidden p-5 lg:p-6 flex md:flex-col items-center md:items-start gap-4 lg:gap-5 ${tone}`}
    >
      <span
        aria-hidden="true"
        className="card-picture w-28 h-24 sm:w-40 sm:h-32 md:w-full md:h-44 shrink-0 md:order-none order-last flex items-center justify-center"
      >
        {children}
      </span>
      <span className="block flex-1 space-y-1.5">
        <span className="block text-2xl font-bold group-hover:underline underline-offset-4">{title}</span>
        <span className="block text-base leading-snug">{text}</span>
      </span>
    </Link>
  );
}

function HuntPicture() {
  return (
    <svg viewBox="0 0 200 150" className="h-full w-full">
      <path d="M14 122q34-60 74-38t62-22" fill="none" stroke="#10282c" strokeWidth="5" strokeDasharray="2 13" strokeLinecap="round" />
      <path d="M150 20c-17 0-29 12-29 28 0 21 29 44 29 44s29-23 29-44c0-16-12-28-29-28z" fill="#fff" />
      <circle cx="150" cy="48" r="11" fill="#084650" />
      <circle cx="14" cy="122" r="9" fill="#fff" />
      <path d="M78 100 90 64l22 30z" fill="#f2b84b" transform="rotate(-14 94 84)" />
    </svg>
  );
}

function TourPicture() {
  return (
    <svg viewBox="0 0 200 150" className="h-full w-full">
      <path d="M8 118h184l-20 26H28z" fill="#caa06a" />
      <path d="M52 14h96v104H52z" fill="#fff" />
      <path d="M52 14 8 0v144l44-26z" fill="#e3f1f7" />
      <path d="m148 14 44-14v144l-44-26z" fill="#e3f1f7" />
      <path d="M70 36h60v46H70z" fill="#10282c" />
      <path d="M75 41h50v36H75z" fill="#f4c9bb" />
      <circle cx="111" cy="52" r="6" fill="#e8604a" />
      <path d="M75 66q13-5 25 0t25 0v11H75z" fill="#0d6b76" />
      <path d="M18 44l22 5v46l-22 8zM182 44l-22 5v46l22 8z" fill="#084650" />
    </svg>
  );
}
