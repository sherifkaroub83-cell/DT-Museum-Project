import React, { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { isKnownBookingSource } from '../../shared/catalog.ts';
import type { PublicGroupInfo } from '../../shared/types.ts';
import { BookingFormWidget } from '../components/BookingFlowWidgets.tsx';
import { MobileBottomBar } from '../components/MobileBottomBar.tsx';
import { VisitorFooter } from '../components/VisitorFooter.tsx';
import { VisitorHeader } from '../components/VisitorHeader.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { api } from '../lib/api.ts';
import { Link, useRouter } from '../lib/router.tsx';

export function BookingPage() {
  const { lang, t, isRtl } = useLanguage();
  const { search, navigate } = useRouter();

  const params = new URLSearchParams(search);
  const rawSource = params.get('source') ?? undefined;
  const bookingSource =
    rawSource && isKnownBookingSource(rawSource) ? rawSource : undefined;
  const groupToken = params.get('group') ?? undefined;

  const [group, setGroup] = useState<PublicGroupInfo | null>(null);
  const [groupLoading, setGroupLoading] = useState(Boolean(groupToken));
  const [groupNotFound, setGroupNotFound] = useState(false);

  useEffect(() => {
    if (!groupToken) {
      setGroup(null);
      setGroupLoading(false);
      setGroupNotFound(false);
      return;
    }
    let active = true;
    setGroupLoading(true);
    setGroupNotFound(false);

    api
      .getGroup(groupToken)
      .then((res) => {
        if (active) setGroup(res);
      })
      .catch(() => {
        if (active) setGroupNotFound(true);
      })
      .finally(() => {
        if (active) setGroupLoading(false);
      });

    return () => {
      active = false;
    };
  }, [groupToken]);

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={lang}
      className="min-h-screen bg-white flex flex-col"
    >
      <VisitorHeader />
      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-6 space-y-5">
        <h1 className="text-3xl font-bold text-[#10282c]">{t.bookAVisit}</h1>
        {groupToken ? (
          groupLoading ? (
            <div className="py-12 text-center text-base text-neutral-600">{t.pleaseWait}</div>
          ) : groupNotFound || !group ? (
            <section className="rounded-2xl border border-neutral-200 p-6 text-center space-y-4">
              <AlertCircle className="w-10 h-10 text-[#e8604a] mx-auto" aria-hidden="true" />
              <p className="text-base font-semibold text-[#10282c]">{t.groupNotFound}</p>
              <Link
                to="/book"
                className="min-h-[48px] px-6 rounded-xl bg-[#0d6b76] text-base font-semibold text-white hover:bg-[#09525b] inline-flex items-center justify-center"
              >
                {t.bookAVisit}
              </Link>
            </section>
          ) : group.ended ? (
            <section
              role="alert"
              className="rounded-2xl border border-[#e8604a] bg-[#fef2f0] p-6 text-center space-y-4"
            >
              <AlertCircle className="w-10 h-10 text-[#e8604a] mx-auto" aria-hidden="true" />
              <p className="text-base font-semibold text-[#8f2616]">{t.invitationEnded}</p>
              <Link
                to="/book"
                className="min-h-[48px] px-6 rounded-xl bg-[#0d6b76] text-base font-semibold text-white hover:bg-[#09525b] inline-flex items-center justify-center"
              >
                {t.bookAVisit}
              </Link>
            </section>
          ) : group.isFull ? (
            <section
              role="alert"
              className="rounded-2xl border border-[#e8604a] bg-[#fef2f0] p-6 text-center space-y-4"
            >
              <AlertCircle className="w-10 h-10 text-[#e8604a] mx-auto" aria-hidden="true" />
              <p className="text-base font-semibold text-[#8f2616]">{t.groupFull}</p>
              <Link
                to="/book"
                className="min-h-[48px] px-6 rounded-xl bg-[#0d6b76] text-base font-semibold text-white hover:bg-[#09525b] inline-flex items-center justify-center"
              >
                {t.bookAVisit}
              </Link>
            </section>
          ) : (
            <BookingFormWidget
              bookingSource={bookingSource ?? 'group'}
              fixedGroup={group}
              onHoldCreated={(res) => {
                navigate(res.paymentUrl);
              }}
            />
          )
        ) : (
          <BookingFormWidget
            bookingSource={bookingSource}
            onHoldCreated={(res) => {
              navigate(res.paymentUrl);
            }}
          />
        )}
      </main>
      <VisitorFooter />
      <MobileBottomBar />
    </div>
  );
}
