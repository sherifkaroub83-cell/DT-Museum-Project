import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Calendar, Check, Clock, Share2 } from 'lucide-react';
import { getEventById } from '../../shared/eventsAndGroups.ts';
import type { PublicEventSummary } from '../../shared/types.ts';
import { BookingFormWidget } from '../components/BookingFlowWidgets.tsx';
import { formatVisitDate } from '../../shared/translations.ts';
import { MobileBottomBar } from '../components/MobileBottomBar.tsx';
import { VisitorFooter } from '../components/VisitorFooter.tsx';
import { VisitorHeader } from '../components/VisitorHeader.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { api } from '../lib/api.ts';
import { getEventArtwork } from '../lib/eventArt.ts';
import { Link, useRouter } from '../lib/router.tsx';
import { shareOrCopyUrl } from '../lib/shareLink.ts';

interface EventDetailPageProps {
  eventId: string;
}

export function EventDetailPage({ eventId }: EventDetailPageProps) {
  const { lang, t, isRtl } = useLanguage();
  const { navigate } = useRouter();
  const [eventData, setEventData] = useState<PublicEventSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const staticEvent = getEventById(eventId);
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  useEffect(() => {
    if (!staticEvent) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    api
      .getEvent(staticEvent.id)
      .then((res) => {
        if (active) setEventData(res);
      })
      .catch(() => {
        // Keep static fallback if request fails
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [staticEvent]);

  const handleShare = async () => {
    if (!staticEvent || typeof window === 'undefined') return;
    const result = await shareOrCopyUrl({
      title: `${staticEvent.title[lang]} — ${t.museumName}`,
      text: staticEvent.text[lang],
      url: window.location.href,
    });
    if (result === 'copied') {
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 3000);
    }
  };

  const eventArt = getEventArtwork(eventId);

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={lang}
      className="min-h-screen bg-white text-[#10282c] flex flex-col"
    >
      <VisitorHeader maxWidthClass="max-w-lg" />

      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-6 space-y-6">
        <Link
          to="/events"
          className="min-h-[44px] inline-flex items-center gap-2 text-base font-medium text-[#0d6b76] hover:underline"
        >
          <BackIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t.events}</span>
        </Link>

        {!staticEvent ? (
          <section className="rounded-2xl border border-neutral-200 p-6 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-[#e8604a] mx-auto" aria-hidden="true" />
            <h1 className="text-xl font-bold text-[#10282c]">{t.eventNotFound}</h1>
            <Link
              to="/events"
              className="min-h-[48px] px-6 rounded-xl bg-[#0d6b76] text-base font-semibold text-white hover:bg-[#09525b] inline-flex items-center justify-center"
            >
              {t.events}
            </Link>
          </section>
        ) : (
          <>
            <section className="rounded-3xl overflow-hidden bg-[#eef6f7]">
              {eventArt && (
                <img
                  src={eventArt.imageUrl}
                  alt={eventArt.altText[lang]}
                  className="w-full aspect-[16/9] object-cover block"
                />
              )}
              <div className="p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h1 className="text-2xl font-bold text-[#10282c]">{staticEvent.title[lang]}</h1>
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="min-h-[44px] px-3.5 rounded-xl border border-[#0d6b76]/40 bg-white text-sm font-semibold text-[#0d6b76] hover:bg-[#0d6b76] hover:text-white inline-flex items-center gap-1.5 transition-colors shrink-0"
                >
                  {copiedNotice ? (
                    <>
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t.linkCopied}</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t.share}</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-base leading-relaxed text-neutral-800">
                {staticEvent.text[lang]}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-base font-semibold text-[#10282c]">
                {eventData?.date && (
                  <span className="inline-flex items-center gap-1.5 tabular-nums ltr-isolate">
                    <Calendar className="w-4 h-4 text-[#0d6b76] shrink-0" aria-hidden="true" />
                    {formatVisitDate(eventData.date, lang)}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 tabular-nums ltr-isolate">
                  <Clock className="w-4 h-4 text-[#0d6b76] shrink-0" aria-hidden="true" />
                  {staticEvent.time}
                </span>
                {eventData && !eventData.started && (
                  <span
                    className={`text-sm font-semibold tabular-nums ${
                      eventData.placesLeft <= 0 ? 'text-[#8f2616]' : 'text-[#0d6b76]'
                    }`}
                  >
                    {eventData.placesLeft <= 0
                      ? t.full
                      : `${eventData.placesLeft} ${t.placesLeft}`}
                  </span>
                )}
              </div>
              </div>
            </section>

            {loading && !eventData ? (
              <div className="py-8 text-center text-base text-neutral-600">{t.pleaseWait}</div>
            ) : eventData?.started ? (
              <div
                role="alert"
                className="rounded-2xl border border-[#e8604a] bg-[#fef2f0] p-5 text-center space-y-3"
              >
                <AlertCircle className="w-9 h-9 text-[#e8604a] mx-auto" aria-hidden="true" />
                <p className="text-base font-semibold text-[#8f2616]">{t.eventEnded}</p>
                <Link
                  to="/events"
                  className="min-h-[48px] px-6 rounded-full bg-[#0d6b76] text-base font-bold text-white hover:bg-[#09525b] inline-flex items-center"
                >
                  {t.allEvents}
                </Link>
              </div>
            ) : eventData && eventData.placesLeft <= 0 ? (
              <div
                role="alert"
                className="rounded-2xl border border-[#e8604a] bg-[#fef2f0] p-5 text-center space-y-3"
              >
                <AlertCircle className="w-9 h-9 text-[#e8604a] mx-auto" aria-hidden="true" />
                <p className="text-base font-semibold text-[#8f2616]">{t.full}</p>
              </div>
            ) : (
              <BookingFormWidget
                bookingSource={`event:${staticEvent.id}`}
                fixedEvent={{
                  id: staticEvent.id,
                  date: eventData?.date ?? '',
                  time: staticEvent.time,
                  priceAdultEgp: staticEvent.priceAdultEgp,
                  priceStudentEgp: staticEvent.priceStudentEgp,
                  placesLeft: eventData?.placesLeft ?? staticEvent.places,
                }}
                onHoldCreated={(res) => {
                  navigate(res.paymentUrl);
                }}
              />
            )}

            <div className="sr-only" role="status" aria-live="polite">
              {copiedNotice ? t.linkCopied : ''}
            </div>
          </>
        )}
      </main>

      <VisitorFooter />
      <MobileBottomBar />
    </div>
  );
}
