import React, { useEffect } from 'react';
import { Ticket } from 'lucide-react';
import { MobileBottomBar } from '../components/MobileBottomBar.tsx';
import { VisitorHeader } from '../components/VisitorHeader.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { getLastTicketToken } from '../lib/lastTicket.ts';
import { Link, useRouter } from '../lib/router.tsx';

export function MyTicketPage() {
  const { lang, t, isRtl } = useLanguage();
  const { navigate } = useRouter();

  useEffect(() => {
    const saved = getLastTicketToken();
    if (saved) {
      navigate(`/ticket/${encodeURIComponent(saved)}`, true);
    }
  }, [navigate]);

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={lang}
      className="min-h-screen bg-white text-[#10282c] flex flex-col pb-20 lg:pb-0"
    >
      <VisitorHeader />
      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-10 flex items-center justify-center">
        <section className="w-full rounded-2xl border border-neutral-200 bg-white p-6 text-center space-y-5">
          <Ticket className="w-12 h-12 text-[#0d6b76] mx-auto" aria-hidden="true" />
          <h1 className="text-xl font-bold text-[#10282c]">{t.myTicket}</h1>
          <p className="text-base text-neutral-700">{t.noTicketYet}</p>
          <Link
            to="/book"
            className="w-full min-h-[50px] rounded-xl bg-[#0d6b76] px-5 py-3 text-base font-semibold text-white hover:bg-[#09525b] inline-flex items-center justify-center transition-colors"
          >
            {t.bookAVisit}
          </Link>
        </section>
      </main>
      <MobileBottomBar />
    </div>
  );
}
