import React, { useEffect, useState } from 'react';
import { AlertCircle, Calendar, Clock, Users } from 'lucide-react';
import type { PublicGroupInfo } from '../../shared/types.ts';
import { formatVisitDate } from '../../shared/translations.ts';
import { MobileBottomBar } from '../components/MobileBottomBar.tsx';
import { VisitorHeader } from '../components/VisitorHeader.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { api } from '../lib/api.ts';
import { Link } from '../lib/router.tsx';

interface JoinGroupPageProps {
  token: string;
  initialGroup?: PublicGroupInfo | null;
}

export function JoinGroupPage({ token, initialGroup }: JoinGroupPageProps) {
  const { lang, t, isRtl } = useLanguage();
  const [group, setGroup] = useState<PublicGroupInfo | null>(initialGroup ?? null);
  const [loading, setLoading] = useState(initialGroup === undefined);
  const [notFound, setNotFound] = useState(initialGroup === null);

  useEffect(() => {
    if (initialGroup !== undefined) return;
    let active = true;
    setLoading(true);
    setNotFound(false);

    api
      .getGroup(token)
      .then((res) => {
        if (active) setGroup(res);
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
  }, [token, initialGroup]);

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={lang}
      className="min-h-screen bg-white text-[#10282c] flex flex-col pb-20 lg:pb-0"
    >
      <VisitorHeader />

      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-6">
        {loading ? (
          <div className="py-12 text-center text-base text-neutral-600">{t.pleaseWait}</div>
        ) : notFound || !group ? (
          <section className="rounded-2xl border border-neutral-200 p-6 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-[#e8604a] mx-auto" aria-hidden="true" />
            <h1 className="text-xl font-bold text-[#10282c]">{t.groupNotFound}</h1>
            <Link
              to="/"
              className="min-h-[48px] px-6 rounded-xl bg-[#0d6b76] text-base font-semibold text-white hover:bg-[#09525b] inline-flex items-center justify-center"
            >
              {t.home}
            </Link>
          </section>
        ) : (
          <article className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-5">
            <div className="space-y-2 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#eef6f7] text-[#0d6b76] flex items-center justify-center mx-auto">
                <Users className="w-6 h-6" aria-hidden="true" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#10282c]">
                {group.name[lang]}
              </h1>
              {group.eventTitle && (
                <p className="text-lg font-semibold text-[#0d6b76]">
                  {group.eventTitle[lang]}
                </p>
              )}
            </div>

            <dl className="grid grid-cols-2 gap-3 text-start">
              <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-3.5">
                <dt className="text-sm text-neutral-600 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#0d6b76] shrink-0" aria-hidden="true" />
                  <span>{t.date}</span>
                </dt>
                <dd className="text-base font-bold text-[#10282c] tabular-nums ltr-isolate mt-1">
                  {formatVisitDate(group.date, lang)}
                </dd>
              </div>
              <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-3.5">
                <dt className="text-sm text-neutral-600 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#0d6b76] shrink-0" aria-hidden="true" />
                  <span>{t.entryTime}</span>
                </dt>
                <dd className="text-base font-bold text-[#10282c] tabular-nums ltr-isolate mt-1">
                  {group.time}
                </dd>
              </div>
            </dl>

            <div className="rounded-xl bg-[#eef6f7] border border-[#0d6b76]/25 p-4 space-y-2 text-center">
              <p className="text-xl font-bold text-[#10282c] tabular-nums">
                {group.peopleCount} {t.peopleAreComing}
              </p>
              <p className="text-base font-medium text-[#0d6b76] tabular-nums">
                {group.freePlaces <= 0
                  ? t.full
                  : `${group.freePlaces} ${t.placesLeft}`}
              </p>
            </div>

            <div className="rounded-xl border border-[#e8604a]/40 bg-[#fef2f0] px-4 py-3 text-base font-medium text-[#8f2616] text-center">
              {t.placesNotReserved}
            </div>

            {group.ended ? (
              <div
                role="alert"
                className="rounded-xl border border-neutral-300 bg-neutral-100 p-4 text-center text-base font-semibold text-neutral-800"
              >
                {t.invitationEnded}
              </div>
            ) : group.isFull ? (
              <div
                role="alert"
                className="rounded-xl border border-neutral-300 bg-neutral-100 p-4 text-center text-base font-semibold text-neutral-800"
              >
                {t.groupFull}
              </div>
            ) : group.freePlaces <= 0 ? (
              <div
                role="alert"
                className="rounded-xl border border-neutral-300 bg-neutral-100 p-4 text-center text-base font-semibold text-neutral-800"
              >
                {t.full}
              </div>
            ) : (
              <Link
                to={`/book?group=${encodeURIComponent(group.token)}&source=group`}
                className="w-full min-h-[52px] rounded-xl bg-[#0d6b76] px-5 py-3 text-base font-semibold text-white hover:bg-[#09525b] inline-flex items-center justify-center transition-colors"
              >
                {t.joinAndBook}
              </Link>
            )}
          </article>
        )}
      </main>

      <MobileBottomBar />
    </div>
  );
}
