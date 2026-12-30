import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Calendar, Clock } from 'lucide-react';
import { EVENTS } from '../../shared/eventsAndGroups.ts';
import type { PublicEventSummary } from '../../shared/types.ts';
import { formatVisitDate } from '../../shared/translations.ts';
import { MobileBottomBar } from '../components/MobileBottomBar.tsx';
import { VisitorFooter } from '../components/VisitorFooter.tsx';
import { VisitorHeader } from '../components/VisitorHeader.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { api } from '../lib/api.ts';
import { getEventArtwork } from '../lib/eventArt.ts';
import { Link } from '../lib/router.tsx';

function formatPriceLine(
  adultEgp: number,
  studentEgp: number,
  lang: 'en' | 'ar',
  adultLabel: string,
  studentLabel: string,
  currency: string,
): string {
  if (lang === 'ar') {
    return `${adultLabel}: ${adultEgp} ${currency} · ${studentLabel}: ${studentEgp} ${currency}`;
  }
  return `${adultLabel} ${currency} ${adultEgp} · ${studentLabel} ${currency} ${studentEgp}`;
}

export function EventsPage() {
  const { lang, t, isRtl } = useLanguage();
  const [liveEvents, setLiveEvents] = useState<PublicEventSummary[] | null>(null);

  useEffect(() => {
    let active = true;
    api
      .getEvents()
      .then((res) => {
        if (active) setLiveEvents(res.events);
      })
      .catch(() => {
        // Keep static catalog fallback visible
      });
    return () => {
      active = false;
    };
  }, []);

  const ForwardIcon = isRtl ? ArrowLeft : ArrowRight;

  const items: Array<{
    id: string;
    title: { en: string; ar: string };
    text: { en: string; ar: string };
    date: string | null;
    time: string;
    placesLeft: number | null;
    priceAdultEgp: number;
    priceStudentEgp: number;
    started: boolean;
  }> = liveEvents
    ? liveEvents.map((e) => ({
        id: e.id,
        title: e.title,
        text: e.text,
        date: e.date,
        time: e.time,
        placesLeft: e.placesLeft,
        priceAdultEgp: e.priceAdultEgp,
        priceStudentEgp: e.priceStudentEgp,
        started: e.started,
      }))
    : EVENTS.map((e) => ({
        id: e.id,
        title: e.title,
        text: e.text,
        date: null,
        time: e.time,
        placesLeft: e.places,
        priceAdultEgp: e.priceAdultEgp,
        priceStudentEgp: e.priceStudentEgp,
        started: false,
      }));

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={lang}
      className="min-h-screen bg-white text-[#10282c] flex flex-col"
    >
      <VisitorHeader maxWidthClass="max-w-2xl" />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 lg:py-10 space-y-6">
        <header className="space-y-1">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#10282c]">{t.events}</h1>
          <p className="text-sm text-neutral-600">{t.samplePrices}</p>
        </header>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[...items].sort((a, b) => Number(a.started) - Number(b.started)).map((ev) => {
            const isFull = ev.placesLeft !== null && ev.placesLeft <= 0;
            const art = getEventArtwork(ev.id);
            return (
              <article
                key={ev.id}
                className={`rounded-3xl border border-neutral-200 bg-white overflow-hidden flex flex-col ${
                  ev.started ? 'bg-neutral-50' : ''
                }`}
              >
                {art && (
                  <img
                    src={art.imageUrl}
                    alt={art.altText[lang]}
                    loading="lazy"
                    className={`w-full aspect-[16/9] object-cover block ${ev.started ? 'grayscale' : ''}`}
                  />
                )}
                <div className="p-5 space-y-3 flex-1 flex flex-col">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="text-xl font-bold text-[#10282c]">
                    <Link
                      to={`/events/${ev.id}`}
                      className="hover:text-[#0d6b76] transition-colors"
                    >
                      {ev.title[lang]}
                    </Link>
                  </h2>

                  {ev.started ? (
                    <span className="text-sm font-semibold text-[#8f2616]">
                      {t.eventEnded}
                    </span>
                  ) : isFull ? (
                    <span className="text-sm font-semibold text-[#8f2616]">{t.full}</span>
                  ) : ev.placesLeft !== null ? (
                    <span className="text-sm font-semibold text-[#0d6b76] tabular-nums">
                      {ev.placesLeft} {t.placesLeft}
                    </span>
                  ) : null}
                </div>

                <p className="text-base leading-relaxed text-neutral-800">{ev.text[lang]}</p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm font-medium text-neutral-700">
                  {ev.date && (
                    <span className="inline-flex items-center gap-1.5 tabular-nums ltr-isolate">
                      <Calendar className="w-4 h-4 text-[#0d6b76] shrink-0" aria-hidden="true" />
                      {formatVisitDate(ev.date, lang)}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 tabular-nums ltr-isolate">
                    <Clock className="w-4 h-4 text-[#0d6b76] shrink-0" aria-hidden="true" />
                    {ev.time}
                  </span>
                </div>

                <p className="text-sm text-neutral-600 tabular-nums">
                  {formatPriceLine(
                    ev.priceAdultEgp,
                    ev.priceStudentEgp,
                    lang,
                    t.adultLabel,
                    t.studentLabel,
                    t.currency,
                  )}
                </p>

                {!ev.started && !isFull && (
                  <div className="pt-1 mt-auto">
                    <Link
                      to={`/events/${ev.id}`}
                      className="w-full min-h-[50px] px-5 rounded-full bg-[#0d6b76] text-base font-bold text-white hover:bg-[#09525b] inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <span>{t.bookThisEvent}</span>
                      <ForwardIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </Link>
                  </div>
                )}
                </div>
              </article>
            );
          })}
        </div>
      </main>

      <VisitorFooter />
      <MobileBottomBar />
    </div>
  );
}
