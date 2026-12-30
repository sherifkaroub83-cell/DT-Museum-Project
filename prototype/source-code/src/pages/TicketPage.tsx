import React, { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import type { PublicTicket } from '../../shared/types.ts';
import { TicketCardWidget } from '../components/BookingFlowWidgets.tsx';
import { MobileBottomBar } from '../components/MobileBottomBar.tsx';
import { VisitorHeader } from '../components/VisitorHeader.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { api } from '../lib/api.ts';
import { saveLastTicketToken } from '../lib/lastTicket.ts';
import { useRouter } from '../lib/router.tsx';

interface TicketPageProps {
  secretToken: string;
}

export function TicketPage({ secretToken }: TicketPageProps) {
  const { lang, t, isRtl } = useLanguage();
  const { navigate } = useRouter();
  const [ticket, setTicket] = useState<PublicTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);

    api
      .getTicket(secretToken)
      .then((data) => {
        if (active) {
          setTicket(data);
          saveLastTicketToken(data.secretToken);
        }
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [secretToken]);

  useEffect(() => {
    if (!ticket || ticket.status === 'used' || typeof document === 'undefined') return;
    let active = true;
    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      api
        .getTicket(secretToken)
        .then((data) => {
          if (active) setTicket(data);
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
  }, [secretToken, ticket?.status]);

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={lang}
      className="min-h-screen bg-white flex flex-col pb-20 lg:pb-0"
    >
      <VisitorHeader />
      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-6">
        {loading ? (
          <div className="py-12 text-center text-base text-neutral-600">{t.pleaseWait}</div>
        ) : notFound || !ticket ? (
          <div className="rounded-2xl border border-neutral-200 p-6 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-[#e8604a] mx-auto" aria-hidden="true" />
            <p className="text-base font-semibold text-[#10282c]">{t.ticketNotFound}</p>
            <button
              type="button"
              onClick={() => navigate('/book')}
              className="min-h-[48px] px-6 rounded-xl bg-[#0d6b76] text-base font-semibold text-white hover:bg-[#09525b]"
            >
              {t.bookAnotherVisit}
            </button>
          </div>
        ) : (
          <TicketCardWidget
            ticket={ticket}
            showInviteFriends
            onBookAnother={() => navigate('/book')}
          />
        )}
      </main>
      <MobileBottomBar />
    </div>
  );
}
