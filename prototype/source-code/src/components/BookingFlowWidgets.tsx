import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarPlus,
  Check,
  CheckCircle2,
  Compass,
  CreditCard,
  MessageSquare,
  Plus,
  Share2,
  ShoppingBag,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { ARTWORKS } from '../../shared/catalog.ts';
import {
  GROUP_NAMES,
  type EventId,
  type EventTime,
} from '../../shared/eventsAndGroups.ts';
import { SHOP_ITEMS } from '../../shared/shopCatalog.ts';
import {
  containsLinkInPost,
  MAX_POST_TEXT_LENGTH,
  MAX_POSTS_PER_TICKET,
  POST_FEELINGS,
  type PostFeeling,
} from '../../shared/storiesAndPosts.ts';
import { formatDayButtonLabel, formatVisitDate } from '../../shared/translations.ts';
import {
  ADULT_PRICE_EGP,
  MAX_VISITORS_PER_BOOKING,
  STUDENT_PRICE_EGP,
  type AgeGroup,
  type AvailabilityResponse,
  type BookingStepUpdate,
  type ConfirmPaymentResponse,
  type CreateHoldResponse,
  type EntryTime,
  type PaymentSessionResponse,
  type PublicGroupInfo,
  type PublicShopItem,
  type PublicTicket,
  type TicketType,
  type VisitorItem,
} from '../../shared/types.ts';
import { useLanguage } from '../context/LanguageContext.tsx';
import { api, ApiError } from '../lib/api.ts';
import { Link } from '../lib/router.tsx';
import { downloadVisitCalendarFile } from '../lib/calendarFile.ts';
import { shareOrCopyUrl } from '../lib/shareLink.ts';
import { QrCodeBox } from './QrCodeBox.tsx';
import { ShopProductIllustration } from './ShopProductIllustration.tsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface FixedEventBookingConfig {
  id: EventId;
  date: string;
  time: EventTime;
  priceAdultEgp: number;
  priceStudentEgp: number;
  placesLeft: number;
}

/** The age group starts empty so the museum never records an answer the visitor did not give. */
type DraftVisitor = Omit<VisitorItem, 'ageGroup'> & { ageGroup: AgeGroup | '' };

interface BookingFormWidgetProps {
  onHoldCreated: (res: CreateHoldResponse) => void;
  onStepFailure?: (steps: BookingStepUpdate[]) => void;
  refreshSignal?: number;
  bookingSource?: string;
  fixedEvent?: FixedEventBookingConfig;
  fixedGroup?: PublicGroupInfo;
}

export function BookingFormWidget({
  onHoldCreated,
  onStepFailure,
  refreshSignal = 0,
  bookingSource,
  fixedEvent,
  fixedGroup,
}: BookingFormWidgetProps) {
  const { lang, t } = useLanguage();
  const isFixedVisit = Boolean(fixedEvent || fixedGroup);

  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(!isFixedVisit);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<EntryTime | ''>('');
  const [visitors, setVisitors] = useState<DraftVisitor[]>([
    { type: 'adult', ageGroup: '' },
  ]);
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const adultPrice = fixedGroup
    ? fixedGroup.priceAdultEgp
    : fixedEvent
      ? fixedEvent.priceAdultEgp
      : ADULT_PRICE_EGP;
  const studentPrice = fixedGroup
    ? fixedGroup.priceStudentEgp
    : fixedEvent
      ? fixedEvent.priceStudentEgp
      : STUDENT_PRICE_EGP;

  const maxVisitorsAllowed = fixedGroup
    ? Math.max(1, Math.min(MAX_VISITORS_PER_BOOKING, fixedGroup.remainingGroupCapacity))
    : MAX_VISITORS_PER_BOOKING;

  const adultOptionLabel =
    adultPrice === ADULT_PRICE_EGP
      ? t.adultWithPrice
      : lang === 'ar'
        ? `${t.adultLabel}، ${adultPrice} ${t.currency}`
        : `${t.adultLabel}, ${t.currency} ${adultPrice}`;

  const studentOptionLabel =
    studentPrice === STUDENT_PRICE_EGP
      ? t.studentWithPrice
      : lang === 'ar'
        ? `${t.studentLabel}، ${studentPrice} ${t.currency}`
        : `${t.studentLabel}, ${t.currency} ${studentPrice}`;

  const loadAvailability = useCallback(async () => {
    if (isFixedVisit) return;
    setLoadingSlots(true);
    setLoadError(null);
    try {
      const data = await api.getAvailability();
      setAvailability(data);
      setSelectedDate((prev) => {
        const exists = data.days.some((d) => d.date === prev);
        if (exists) return prev;
        // Open on the first day that still has a time to sell
        const firstOpenDay = data.days.find((d) =>
          d.slots.some((s) => s.freePlaces > 0 && !s.closed),
        );
        return (firstOpenDay ?? data.days[0])?.date ?? '';
      });
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : lang === 'ar'
            ? 'تعذّر تحميل المواعيد المتاحة.'
            : 'Unable to load available times.',
      );
    } finally {
      setLoadingSlots(false);
    }
  }, [isFixedVisit, lang]);

  useEffect(() => {
    if (!isFixedVisit) {
      void loadAvailability();
    }
  }, [isFixedVisit, loadAvailability, refreshSignal]);

  const currentDay =
    availability?.days.find((d) => d.date === selectedDate) ?? availability?.days[0] ?? null;

  useEffect(() => {
    if (isFixedVisit || !currentDay) return;
    const stillValid = currentDay.slots.find(
      (s) => s.time === selectedTime && s.freePlaces > 0 && !s.closed,
    );
    if (!stillValid) {
      const firstOpen = currentDay.slots.find((s) => s.freePlaces > 0 && !s.closed);
      setSelectedTime(firstOpen ? firstOpen.time : '');
    }
  }, [isFixedVisit, currentDay, selectedTime]);

  const addVisitor = () => {
    if (visitors.length >= maxVisitorsAllowed) return;
    setVisitors((prev) => [...prev, { type: 'adult', ageGroup: '' }]);
  };

  const removeVisitor = (idx: number) => {
    if (visitors.length <= 1) return;
    setVisitors((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateVisitor = (idx: number, patch: Partial<DraftVisitor>) => {
    setVisitors((prev) =>
      prev.map((v, i) => (i === idx ? { ...v, ...patch } : v)),
    );
  };

  const previewTotal = visitors.reduce(
    (sum, v) => sum + (v.type === 'student' ? studentPrice : adultPrice),
    0,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!isFixedVisit && (!selectedDate || !selectedTime)) {
      setFormError(t.errorNotEnoughPlaces);
      return;
    }

    const missingAge = visitors.findIndex((v) => v.ageGroup === '');
    if (missingAge >= 0) {
      setFormError(t.errorAgeGroup);
      document.getElementById(`visitor-age-${missingAge}`)?.focus();
      return;
    }

    const trimmedEmail = email.trim();
    if (!EMAIL_RE.test(trimmedEmail)) {
      setFormError(t.errorEmail);
      return;
    }

    if (!consent) {
      setFormError(t.errorConsent);
      return;
    }

    setSubmitting(true);
    try {
      const hold = await api.createBookingHold({
        ...(fixedGroup
          ? { groupToken: fixedGroup.token }
          : fixedEvent
            ? { eventId: fixedEvent.id }
            : { date: selectedDate, time: selectedTime as EntryTime }),
        visitors: visitors as VisitorItem[],
        email: trimmedEmail,
        consent,
        ...(bookingSource ? { source: bookingSource } : {}),
      });
      onHoldCreated(hold);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'NOT_ENOUGH_PLACES' || err.code === 'TIME_CLOSED') {
          setFormError(t.errorNotEnoughPlaces);
          const payload = err.payload as { steps?: BookingStepUpdate[] } | undefined;
          if (payload?.steps && onStepFailure) {
            onStepFailure(payload.steps);
          }
          void loadAvailability();
        } else if (err.code === 'GROUP_FULL') {
          setFormError(t.groupFull);
        } else if (err.code === 'GROUP_ENDED') {
          setFormError(t.invitationEnded);
        } else if (err.code === 'EVENT_STARTED') {
          setFormError(t.eventEnded);
        } else if (err.code === 'INVALID_EMAIL') {
          setFormError(t.errorEmail);
        } else if (err.code === 'CONSENT_REQUIRED') {
          setFormError(t.errorConsent);
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError(
          lang === 'ar'
            ? 'تعذّر حجز الأماكن. حاول مرة أخرى.'
            : 'Could not reserve places. Please try again.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* University demo notice */}
      <div className="rounded-xl border border-[#0d6b76]/25 bg-[#eef6f7] px-4 py-3 text-sm text-[#10282c]">
        {t.demoNotice}
      </div>

      {/* Group summary banner when joining a group */}
      {fixedGroup && (
        <section className="rounded-2xl border border-[#0d6b76]/30 bg-white p-4 space-y-2">
          <div className="flex items-center gap-2 text-[#0d6b76] font-bold text-lg">
            <Users className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{fixedGroup.name[lang]}</span>
          </div>
          {fixedGroup.eventTitle && (
            <p className="text-base font-semibold text-[#10282c]">
              {fixedGroup.eventTitle[lang]}
            </p>
          )}
          <p className="text-base text-neutral-800 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold tabular-nums ">{formatVisitDate(fixedGroup.date, lang)}</span>
            <span className="font-semibold tabular-nums ltr-isolate">{fixedGroup.time}</span>
            <span className="text-sm text-[#0d6b76] font-semibold tabular-nums">
              {fixedGroup.peopleCount} {t.peopleAreComing}
            </span>
          </p>
          <p className="text-sm font-medium text-[#8f2616]">{t.placesNotReserved}</p>
        </section>
      )}

      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-[#e8604a] bg-[#fef2f0] px-4 py-3 text-base text-[#8f2616] flex items-start gap-2.5"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Normal visit date & entry time pickers (hidden for locked event or group visit) */}
      {!isFixedVisit && (
        <>
          <fieldset className="space-y-2.5">
            <legend className="text-base font-semibold text-[#10282c]">{t.date}</legend>
            {loadingSlots && !availability ? (
              <div className="grid grid-cols-3 gap-2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-[68px] rounded-xl border border-neutral-200 bg-neutral-100 animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {availability?.days.map((day) => {
                  const active = day.date === selectedDate;
                  const label = formatDayButtonLabel(day.date, day.dayOffset, lang);
                  return (
                    <button
                      key={day.date}
                      type="button"
                      onClick={() => {
                        setSelectedDate(day.date);
                        setFormError(null);
                      }}
                      aria-pressed={active}
                      className={`min-w-0 min-h-[64px] px-2 py-2.5 rounded-xl border text-center transition-colors flex flex-col items-center justify-center gap-0.5 ${
                        active
                          ? 'bg-[#0d6b76] border-[#0d6b76] text-white font-semibold'
                          : 'bg-white border-neutral-300 text-[#10282c] hover:border-[#0d6b76]'
                      }`}
                    >
                      <span className="text-base leading-tight truncate max-w-full">{label}</span>
                      <span
                        className={`text-sm tabular-nums ltr-isolate ${
                          active ? 'text-white/90' : 'text-neutral-600'
                        }`}
                      >
                        {formatVisitDate(day.date, lang).split(' ').slice(1).join(' ')}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </fieldset>

          <fieldset className="space-y-2.5">
            <legend className="text-base font-semibold text-[#10282c]">{t.entryTime}</legend>
            <div className="grid grid-cols-3 gap-2">
              {currentDay?.slots.map((slot) => {
                const isClosed = slot.closed === true;
                const isFull = isClosed || slot.freePlaces <= 0;
                const active = !isFull && slot.time === selectedTime;
                return (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={isFull}
                    onClick={() => {
                      setSelectedTime(slot.time);
                      setFormError(null);
                    }}
                    aria-pressed={active}
                    className={`min-w-0 min-h-[64px] px-2 py-2.5 rounded-xl border text-center transition-colors flex flex-col items-center justify-center gap-0.5 ${
                      isFull
                        ? 'bg-neutral-100 border-neutral-200 text-neutral-500 cursor-not-allowed'
                        : active
                          ? 'bg-[#0d6b76] border-[#0d6b76] text-white font-semibold'
                          : 'bg-white border-neutral-300 text-[#10282c] hover:border-[#0d6b76]'
                    }`}
                  >
                    <span className="text-base font-semibold tabular-nums ltr-isolate">
                      {slot.time}
                    </span>
                    <span
                      className={`text-sm tabular-nums ${
                        isFull
                          ? 'text-neutral-500'
                          : active
                            ? 'text-white/90'
                            : 'text-neutral-600'
                      }`}
                    >
                      {isClosed
                        ? t.timeClosed
                        : isFull
                          ? t.full
                          : `${slot.freePlaces} ${t.placesLeft}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </>
      )}

      {/* Visitors and age group */}
      <section className="space-y-3" aria-labelledby="visitors-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="visitors-heading" className="text-base font-semibold text-[#10282c]">
            {t.visitorsAndAgeGroup}
          </h2>
          <span className="text-sm text-neutral-600">{t.samplePrices}</span>
        </div>

        <div className="space-y-3">
          {visitors.map((visitor, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 space-y-2.5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="block space-y-1">
                  <span className="block text-sm font-medium text-neutral-700">
                    {t.ticketType}
                  </span>
                  <select
                    value={visitor.type}
                    onChange={(e) =>
                      updateVisitor(idx, { type: e.target.value as TicketType })
                    }
                    className="w-full min-h-[44px] rounded-lg border border-neutral-300 bg-white px-3 text-base text-[#10282c]"
                  >
                    <option value="adult">{adultOptionLabel}</option>
                    <option value="student">{studentOptionLabel}</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="block text-sm font-medium text-neutral-700">
                    {t.ageGroup}
                  </span>
                  <select
                    id={`visitor-age-${idx}`}
                    aria-invalid={Boolean(formError) && visitor.ageGroup === ''}
                    value={visitor.ageGroup}
                    onChange={(e) => {
                        updateVisitor(idx, { ageGroup: e.target.value as AgeGroup });
                        setFormError(null);
                    }}
                    className="w-full min-h-[44px] rounded-lg border border-neutral-300 bg-white px-3 text-base text-[#10282c]"
                  >
                    <option value="" disabled>
                      {t.chooseAgeGroup}
                    </option>
                    <option value="under30">{t.ageUnder30}</option>
                    <option value="30to59">{t.age30to59}</option>
                    <option value="60plus">{t.age60plus}</option>
                    <option value="notSaid">{t.agePreferNotToSay}</option>
                  </select>
                </label>
              </div>

              {visitors.length > 1 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeVisitor(idx)}
                    className="min-h-[44px] px-3 rounded-lg text-sm font-medium text-[#b9321f] hover:bg-[#fef2f0] inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.removeVisitor}</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {visitors.length < maxVisitorsAllowed && (
          <button
            type="button"
            onClick={addVisitor}
            className="w-full min-h-[44px] rounded-xl border border-dashed border-[#0d6b76] px-4 py-2 text-base font-medium text-[#0d6b76] hover:bg-[#eef6f7] inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t.addVisitor}</span>
          </button>
        )}
      </section>

      {/* Email input (always LTR) */}
      <div className="space-y-1.5">
        <label
          htmlFor="visitor-email"
          className="block text-base font-semibold text-[#10282c]"
        >
          {t.emailForTicket}
        </label>
        <input
          id="visitor-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          dir="ltr"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (formError) setFormError(null);
          }}
          placeholder="visitor@example.com"
          className="w-full min-h-[48px] rounded-xl border border-neutral-300 bg-white px-3.5 text-base text-[#10282c] ltr-isolate"
          required
        />
      </div>

      {/* Consent checkbox */}
      <label className="flex items-start gap-3 min-h-[44px] cursor-pointer select-none">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => {
            setConsent(e.target.checked);
            if (formError) setFormError(null);
          }}
          className="mt-1 w-6 h-6 shrink-0 accent-[#0d6b76] rounded"
        />
        <span className="text-base leading-snug text-[#10282c]">{t.consent}</span>
      </label>

      {/* Error banner */}
      {formError && (
        <div
          role="alert"
          className="rounded-xl border border-[#e8604a] bg-[#fef2f0] px-4 py-3 text-base font-medium text-[#8f2616] flex items-start gap-2.5"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      {/* Total and Submit */}
      <div className="pt-2 border-t border-neutral-200 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-base font-semibold text-[#10282c]">{t.total}</span>
          <span className="text-2xl font-bold text-[#10282c] tabular-nums">
            {lang === 'ar'
              ? `${previewTotal} ${t.currency}`
              : `${t.currency} ${previewTotal}`}
          </span>
        </div>

        <button
          type="submit"
          disabled={submitting || (!isFixedVisit && !selectedTime)}
          className="w-full min-h-[50px] rounded-xl bg-[#0d6b76] px-5 py-3 text-base font-semibold text-white hover:bg-[#09525b] disabled:bg-neutral-300 disabled:text-neutral-600 transition-colors"
        >
          {submitting ? t.pleaseWait : t.payTest}
        </button>
      </div>
    </form>
  );
}

interface TestPaymentWidgetProps {
  holdId: string;
  onApproved: (res: ConfirmPaymentResponse) => void;
  onRefusedOrExpired?: (res: ConfirmPaymentResponse) => void;
  onBackToBooking: () => void;
  onBackToShop?: () => void;
}

export function TestPaymentWidget({
  holdId,
  onApproved,
  onRefusedOrExpired,
  onBackToBooking,
  onBackToShop,
}: TestPaymentWidgetProps) {
  const { lang, t } = useLanguage();
  const [session, setSession] = useState<PaymentSessionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [processing, setProcessing] = useState<'approve' | 'refuse' | null>(null);
  const [outcome, setOutcome] = useState<'refused' | 'expired' | null>(null);
  const [outcomeMessage, setOutcomeMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setOutcome(null);
    setOutcomeMessage(null);
    setErrorMsg(null);

    api
      .getPaymentSession(holdId)
      .then((data) => {
        if (!active) return;
        setSession(data);
        if (data.status === 'refused') setOutcome('refused');
        if (data.status === 'expired') setOutcome('expired');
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
                ? 'تعذّر تحميل صفحة الدفع.'
                : 'Unable to load payment.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [holdId]);

  const mapExpiredMessage = (serverMsg?: string): string => {
    if (serverMsg === 'This group is full.') return t.groupFull;
    if (serverMsg === 'This invitation has ended.') return t.invitationEnded;
    if (serverMsg === 'This event has started.') return t.eventEnded;
    return t.holdExpired;
  };

  const handleAction = async (action: 'approve' | 'refuse') => {
    setProcessing(action);
    setErrorMsg(null);
    try {
      const res = await api.confirmPayment(holdId, action);
      if (res.status === 'confirmed') {
        onApproved(res);
      } else if (res.status === 'refused') {
        setOutcome('refused');
        onRefusedOrExpired?.(res);
      } else {
        setOutcome('expired');
        setOutcomeMessage(mapExpiredMessage(res.message));
        onRefusedOrExpired?.(res);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        const payload = err.payload as ConfirmPaymentResponse | undefined;
        setOutcome('expired');
        setOutcomeMessage(mapExpiredMessage(payload?.message));
        if (payload) onRefusedOrExpired?.(payload);
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : lang === 'ar'
              ? 'تعذّر تأكيد الدفع.'
              : 'Payment confirmation failed.',
        );
      }
    } finally {
      setProcessing(null);
    }
  };

  if (loading) {
    return (
      <div className="py-10 text-center text-base text-neutral-600">{t.pleaseWait}</div>
    );
  }

  if (notFound || !session) {
    return (
      <div className="rounded-2xl border border-neutral-200 p-6 text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-[#e8604a] mx-auto" aria-hidden="true" />
        <p className="text-base font-semibold text-[#10282c]">{t.paymentNotFound}</p>
        <button
          type="button"
          onClick={onBackToBooking}
          className="min-h-[48px] px-6 rounded-xl bg-[#0d6b76] text-base font-semibold text-white hover:bg-[#09525b]"
        >
          {t.bookAnotherVisit}
        </button>
      </div>
    );
  }

  const isShop = session.kind === 'shop';
  const handleBack = isShop ? (onBackToShop ?? onBackToBooking) : onBackToBooking;
  const backLabel = isShop ? t.backToShop : t.bookAnotherVisit;

  return (
    <div className="space-y-5">
      {/* Clear test payment notice */}
      <div className="rounded-xl border border-[#0d6b76]/30 bg-[#eef6f7] p-4 flex items-center gap-3">
        <CreditCard className="w-6 h-6 text-[#0d6b76] shrink-0" aria-hidden="true" />
        <h1 className="text-lg font-bold text-[#10282c]">{t.testPaymentTitle}</h1>
      </div>

      {/* Order summary */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-3">
        {isShop ? (
          <>
            <p className="text-sm font-medium text-[#0d6b76]">
              {t.collectNoDelivery}
            </p>
            <dl className="divide-y divide-neutral-100 text-base">
              <div className="py-2 flex items-center justify-between gap-2">
                <dt className="text-neutral-600">{t.collectionDay}</dt>
                <dd className="font-semibold tabular-nums ltr-isolate">
                  {formatVisitDate(session.collectionDate ?? session.date, lang)}
                </dd>
              </div>
              {session.items && session.items.length > 0 && (
                <div className="py-2 space-y-1.5">
                  <dt className="text-neutral-600">{t.orderItemsLabel}</dt>
                  <dd className="space-y-1">
                    {session.items.map((line) => (
                      <div
                        key={line.itemId}
                        className="flex items-center justify-between gap-2 text-sm font-medium text-[#10282c]"
                      >
                        <span>
                          {line.name[lang]} × {line.quantity}
                        </span>
                        <span className="tabular-nums whitespace-nowrap">
                          {lang === 'ar'
                            ? `${line.lineTotalEgp} ${t.currency}`
                            : `${t.currency} ${line.lineTotalEgp}`}
                        </span>
                      </div>
                    ))}
                  </dd>
                </div>
              )}
              <div className="pt-3 flex items-baseline justify-between gap-2">
                <dt className="font-semibold text-[#10282c]">{t.total}</dt>
                <dd className="text-2xl font-bold text-[#0d6b76] tabular-nums">
                  {lang === 'ar'
                    ? `${session.totalEgp} ${t.currency}`
                    : `${t.currency} ${session.totalEgp}`}
                </dd>
              </div>
            </dl>
          </>
        ) : (
          <>
            {session.eventTitle && (
              <p className="text-lg font-bold text-[#0d6b76] pb-2 border-b border-neutral-100">
                {session.eventTitle[lang]}
              </p>
            )}
            <dl className="divide-y divide-neutral-100 text-base">
              <div className="py-2 flex items-center justify-between gap-2">
                <dt className="text-neutral-600">{t.date}</dt>
                <dd className="font-semibold tabular-nums ">{formatVisitDate(session.date, lang)}</dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <dt className="text-neutral-600">{t.entryTime}</dt>
                <dd className="font-semibold tabular-nums ltr-isolate">{session.time}</dd>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <dt className="text-neutral-600">{t.numberOfVisitors}</dt>
                <dd className="font-semibold tabular-nums">{session.visitorCount}</dd>
              </div>
              <div className="pt-3 flex items-baseline justify-between gap-2">
                <dt className="font-semibold text-[#10282c]">{t.total}</dt>
                <dd className="text-2xl font-bold text-[#0d6b76] tabular-nums">
                  {lang === 'ar'
                    ? `${session.totalEgp} ${t.currency}`
                    : `${t.currency} ${session.totalEgp}`}
                </dd>
              </div>
            </dl>
          </>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-[#e8604a] bg-[#fef2f0] px-4 py-3 text-base text-[#8f2616] flex items-start gap-2.5"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {outcome === 'refused' ? (
        <div
          role="alert"
          className="rounded-2xl border border-[#e8604a] bg-[#fef2f0] p-5 space-y-4 text-center"
        >
          <XCircle className="w-10 h-10 text-[#e8604a] mx-auto" aria-hidden="true" />
          <p className="text-base font-semibold text-[#8f2616]">{t.errorPaymentRefused}</p>
          <button
            type="button"
            onClick={handleBack}
            className="w-full min-h-[48px] rounded-xl bg-[#0d6b76] px-4 text-base font-semibold text-white hover:bg-[#09525b]"
          >
            {backLabel}
          </button>
        </div>
      ) : outcome === 'expired' ? (
        <div
          role="alert"
          className="rounded-2xl border border-[#e8604a] bg-[#fef2f0] p-5 space-y-4 text-center"
        >
          <AlertCircle className="w-10 h-10 text-[#e8604a] mx-auto" aria-hidden="true" />
          <p className="text-base font-semibold text-[#8f2616]">
            {outcomeMessage ?? t.holdExpired}
          </p>
          <button
            type="button"
            onClick={handleBack}
            className="w-full min-h-[48px] rounded-xl bg-[#0d6b76] px-4 text-base font-semibold text-white hover:bg-[#09525b]"
          >
            {backLabel}
          </button>
        </div>
      ) : session.status === 'confirmed' && session.secretToken ? (
        <div className="rounded-2xl border border-[#0d6b76] bg-[#eef6f7] p-5 space-y-4 text-center">
          <CheckCircle2 className="w-10 h-10 text-[#0d6b76] mx-auto" aria-hidden="true" />
          <button
            type="button"
            onClick={() =>
              onApproved(
                isShop
                  ? {
                      kind: 'shop',
                      status: 'confirmed',
                      secretToken: session.secretToken,
                      orderUrl: `/order/${session.secretToken}`,
                      steps: [],
                    }
                  : {
                      kind: 'ticket',
                      status: 'confirmed',
                      secretToken: session.secretToken,
                      ticketUrl: `/ticket/${session.secretToken}`,
                      steps: [],
                    },
              )
            }
            className="w-full min-h-[48px] rounded-xl bg-[#0d6b76] px-4 text-base font-semibold text-white hover:bg-[#09525b]"
          >
            {isShop ? t.yourOrder : t.yourTicket}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={processing !== null}
            onClick={() => handleAction('approve')}
            className="min-h-[50px] rounded-xl bg-[#0d6b76] px-5 py-3 text-base font-semibold text-white hover:bg-[#09525b] disabled:opacity-60 inline-flex items-center justify-center gap-2 transition-colors"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{processing === 'approve' ? t.pleaseWait : t.approvePayment}</span>
          </button>
          <button
            type="button"
            disabled={processing !== null}
            onClick={() => handleAction('refuse')}
            className="min-h-[50px] rounded-xl bg-[#e8604a] px-5 py-3 text-base font-semibold text-white hover:bg-[#cf4d38] disabled:opacity-60 inline-flex items-center justify-center gap-2 transition-colors"
          >
            <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{processing === 'refuse' ? t.pleaseWait : t.refusePayment}</span>
          </button>
        </div>
      )}
    </div>
  );
}

interface TicketCardWidgetProps {
  ticket: PublicTicket;
  onBookAnother: () => void;
  showInviteFriends?: boolean;
  matchingShopItems?: PublicShopItem[];
}

const DEFAULT_TICKET_SHOP_ITEMS: PublicShopItem[] = SHOP_ITEMS.slice(0, 2).map(
  (item) => ({
    id: item.id,
    artwork: item.artwork,
    priceEgp: item.priceEgp,
    name: item.name,
    soldOut: false,
  }),
);

export function TicketCardWidget({
  ticket,
  onBookAnother,
  showInviteFriends = false,
  matchingShopItems,
}: TicketCardWidgetProps) {
  const { lang, t } = useLanguage();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [group, setGroup] = useState<PublicGroupInfo | null>(null);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [suggestedShopItems, setSuggestedShopItems] = useState<PublicShopItem[]>(
    () => (matchingShopItems ?? DEFAULT_TICKET_SHOP_ITEMS).slice(0, 2),
  );

  // Visitor post form state (strictly for used tickets only, max 2 posts per ticket)
  const [postArtworkId, setPostArtworkId] = useState<string>(ARTWORKS[0].id);
  const [postFeeling, setPostFeeling] = useState<PostFeeling>('moved');
  const [postText, setPostText] = useState<string>('');
  const [postsRemaining, setPostsRemaining] = useState<number>(() =>
    typeof ticket.postsRemaining === 'number'
      ? ticket.postsRemaining
      : MAX_POSTS_PER_TICKET,
  );
  const [submittingPost, setSubmittingPost] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);
  const [postSuccess, setPostSuccess] = useState(false);

  useEffect(() => {
    if (typeof ticket.postsRemaining === 'number') {
      setPostsRemaining(ticket.postsRemaining);
    }
  }, [ticket.postsRemaining]);

  useEffect(() => {
    if (!showInviteFriends || !ticket.groupToken) return;
    let active = true;
    api
      .getGroup(ticket.groupToken)
      .then((res) => {
        if (active) setGroup(res);
      })
      .catch(() => {
        // Non-blocking
      });
    return () => {
      active = false;
    };
  }, [showInviteFriends, ticket.groupToken]);

  useEffect(() => {
    if (!showInviteFriends || matchingShopItems !== undefined) return;
    let active = true;
    api
      .getShopItems()
      .then((res) => {
        if (!active) return;
        const availableFirst = [
          ...res.items.filter((i) => !i.soldOut),
          ...res.items.filter((i) => i.soldOut),
        ];
        setSuggestedShopItems(availableFirst.slice(0, 2));
      })
      .catch(() => {
        // Keep calm static fallback
      });
    return () => {
      active = false;
    };
  }, [showInviteFriends, matchingShopItems]);

  const handleChooseGroupName = async (groupNameId: string) => {
    setCreatingGroup(true);
    setInviteError(null);
    try {
      const created = await api.createGroup({
        ticketSecretToken: ticket.secretToken,
        groupNameId,
      });
      setGroup(created);
      setPickerOpen(false);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'GROUP_ENDED') {
        setInviteError(t.invitationEnded);
      } else {
        setInviteError(
          err instanceof Error
            ? err.message
            : lang === 'ar'
              ? 'تعذّر إنشاء رابط المجموعة.'
              : 'Could not create group link.',
        );
      }
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleShareGroup = async () => {
    if (!group || typeof window === 'undefined') return;
    const url = `${window.location.origin}${group.joinUrl}`;
    const result = await shareOrCopyUrl({
      title: `${group.name[lang]} — ${t.museumName}`,
      text: `${group.name[lang]} (${formatVisitDate(group.date, lang)}, ${group.time})`,
      url,
    });
    if (result === 'copied') {
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 3000);
    }
  };

  const feelingLabelFor = (feeling: PostFeeling): string => {
    switch (feeling) {
      case 'happy':
        return t.feelingHappy;
      case 'calm':
        return t.feelingCalm;
      case 'curious':
        return t.feelingCurious;
      case 'surprised':
        return t.feelingSurprised;
      case 'moved':
        return t.feelingMoved;
    }
  };

  const handleSubmitVisitorPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingPost || postsRemaining <= 0) return;

    const trimmed = postText.trim();
    if (trimmed.length > MAX_POST_TEXT_LENGTH) {
      setPostError(t.errorPostLength);
      return;
    }
    if (containsLinkInPost(trimmed)) {
      setPostError(t.errorPostLinks);
      return;
    }

    setSubmittingPost(true);
    setPostError(null);
    setPostSuccess(false);
    try {
      const res = await api.createVisitorPost({
        ticketSecretToken: ticket.secretToken,
        artworkId: postArtworkId,
        feeling: postFeeling,
        text: trimmed,
      });
      setPostsRemaining(res.postsRemaining);
      setPostText('');
      setPostSuccess(true);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'LINKS_NOT_ALLOWED') {
        setPostError(t.errorPostLinks);
      } else if (err instanceof ApiError && err.code === 'TEXT_TOO_LONG') {
        setPostError(t.errorPostLength);
      } else if (err instanceof ApiError && err.code === 'POST_LIMIT_REACHED') {
        setPostsRemaining(0);
        setPostError(t.postLimitReached);
      } else {
        setPostError(
          err instanceof Error
            ? err.message
            : lang === 'ar'
              ? 'تعذّر إرسال المشاركة.'
              : 'Could not send post.',
        );
      }
    } finally {
      setSubmittingPost(false);
    }
  };

  return (
    <div className="space-y-4">
      <article className="rounded-2xl border border-neutral-200 bg-white overflow-hidden shadow-sm">
        {/* Exact provided ticket-art.svg on top */}
        <div className="w-full bg-[#0d6b76]">
          <img
            src="/ticket-art.svg"
            alt={
              lang === 'ar'
                ? 'لوحة تجريدية لشراع على النهر'
                : 'Abstract painting of a sail on the river'
            }
            className="w-full h-auto block"
          />
        </div>

        <div className="p-5 space-y-5 text-center">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-[#10282c]">{t.yourTicket}</h1>
            {ticket.eventTitle && (
              <p className="text-lg font-semibold text-[#0d6b76]">
                {ticket.eventTitle[lang]}
              </p>
            )}
          </div>

          {/* QR code holds ONLY the 6-character ticket code */}
          <div className="space-y-3">
            <QrCodeBox code={ticket.code} size={184} />
            <div
              className="text-3xl sm:text-4xl font-bold tracking-[0.14em] sm:tracking-[0.2em] text-[#10282c] tabular-nums ltr-isolate select-all break-all"
              aria-label={`Ticket code ${ticket.code.split('').join(' ')}`}
            >
              {ticket.code}
            </div>
            <p className="text-base text-neutral-700">{t.showCodeAtGate}</p>
          </div>

          <dl className="border-t border-neutral-200 pt-4 grid grid-cols-2 gap-3 text-start">
            <div className="rounded-xl bg-neutral-50 p-3">
              <dt className="text-sm text-neutral-600">{t.date}</dt>
              <dd className="text-base font-semibold text-[#10282c] tabular-nums mt-0.5">
                {formatVisitDate(ticket.date, lang)}
              </dd>
            </div>
            <div className="rounded-xl bg-neutral-50 p-3">
              <dt className="text-sm text-neutral-600">{t.entryTime}</dt>
              <dd className="text-base font-semibold text-[#10282c] tabular-nums ltr-isolate mt-0.5">
                {ticket.time}
              </dd>
            </div>
            <div className="rounded-xl bg-neutral-50 p-3">
              <dt className="text-sm text-neutral-600">{t.numberOfVisitors}</dt>
              <dd className="text-base font-semibold text-[#10282c] tabular-nums mt-0.5">
                {ticket.visitorCount}
              </dd>
            </div>
            <div className="rounded-xl bg-neutral-50 p-3">
              <dt className="text-sm text-neutral-600">{t.total}</dt>
              <dd className="text-base font-semibold text-[#10282c] tabular-nums mt-0.5">
                {lang === 'ar'
                  ? `${ticket.totalEgp} ${t.currency}`
                  : `${t.currency} ${ticket.totalEgp}`}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={() =>
              downloadVisitCalendarFile({
                date: ticket.date,
                time: ticket.time,
                title: ticket.eventTitle?.[lang] ?? t.museumName,
                location: t.museumName,
              })
            }
            className="w-full min-h-[48px] rounded-xl border-2 border-[#0d6b76] bg-white px-5 text-base font-semibold text-[#0d6b76] hover:bg-[#eef6f7] inline-flex items-center justify-center gap-2 transition-colors"
          >
            <CalendarPlus className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t.addToCalendar}</span>
          </button>

          <div className="border-t border-neutral-200 pt-4 space-y-1.5 text-sm text-neutral-700">
            <p>{t.saveTicket}</p>
            <p>{t.emailLater}</p>
          </div>
        </div>
      </article>

      {/* Go with Friends: Invite friends on the ticket page */}
      {showInviteFriends && (
        <section
          aria-labelledby="invite-friends-heading"
          className="rounded-2xl border border-[#0d6b76]/30 bg-[#eef6f7] p-5 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#0d6b76] shrink-0" aria-hidden="true" />
            <h2 id="invite-friends-heading" className="text-lg font-bold text-[#10282c]">
              {t.inviteFriends}
            </h2>
          </div>

          {inviteError && (
            <div
              role="alert"
              className="rounded-xl border border-[#e8604a] bg-[#fef2f0] px-4 py-3 text-sm font-medium text-[#8f2616]"
            >
              {inviteError}
            </div>
          )}

          {group ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-white border border-neutral-200 p-4 space-y-1.5">
                <p className="text-lg font-bold text-[#10282c]">{group.name[lang]}</p>
                <p className="text-base font-medium text-[#0d6b76] tabular-nums">
                  {group.peopleCount} {t.peopleAreComing}
                </p>
                <p className="text-sm text-neutral-700">{t.placesNotReserved}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleShareGroup()}
                  className="min-h-[48px] rounded-xl bg-[#0d6b76] px-4 py-2.5 text-base font-semibold text-white hover:bg-[#09525b] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {copiedNotice ? (
                    <>
                      <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{t.linkCopied}</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{t.share}</span>
                    </>
                  )}
                </button>

                <Link
                  to={group.joinUrl}
                  className="min-h-[48px] rounded-xl border border-[#0d6b76] bg-white px-4 py-2.5 text-base font-semibold text-[#0d6b76] hover:bg-white/80 inline-flex items-center justify-center transition-colors"
                >
                  {group.name[lang]}
                </Link>
              </div>

              <div className="sr-only" role="status" aria-live="polite">
                {copiedNotice ? t.linkCopied : ''}
              </div>
            </div>
          ) : !pickerOpen ? (
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="w-full min-h-[48px] rounded-xl bg-[#0d6b76] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#09525b] transition-colors"
            >
              {t.inviteFriends}
            </button>
          ) : (
            <div className="space-y-3">
              <p className="text-base font-semibold text-[#10282c]">{t.chooseGroupName}</p>
              <div className="grid grid-cols-2 gap-2.5">
                {GROUP_NAMES.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    disabled={creatingGroup}
                    onClick={() => void handleChooseGroupName(option.id)}
                    className="min-h-[48px] rounded-xl border border-neutral-300 bg-white px-3 py-2 text-base font-medium text-[#10282c] hover:border-[#0d6b76] hover:text-[#0d6b76] disabled:opacity-60 transition-colors"
                  >
                    {option[lang]}
                  </button>
                ))}
              </div>
              <p className="text-sm text-neutral-700">{t.placesNotReserved}</p>
            </div>
          )}
        </section>
      )}

      {/* Moderated Visitor Post Form: ONLY shown after ticket has been used at the gate */}
      {showInviteFriends && ticket.status === 'used' && (
        <section
          aria-labelledby="ticket-visitor-post-heading"
          className="rounded-2xl border border-[#0d6b76]/30 bg-white p-5 space-y-4"
        >
          <div className="space-y-1">
            <h2
              id="ticket-visitor-post-heading"
              className="text-lg font-bold text-[#10282c] flex items-center gap-2"
            >
              <MessageSquare
                className="w-5 h-5 text-[#0d6b76] shrink-0"
                aria-hidden="true"
              />
              <span>{t.howDidItMakeYouFeel}</span>
            </h2>
            <p className="text-sm text-neutral-600">
              {t.shareYourFeeling} ·{' '}
              <span className="tabular-nums font-medium text-[#0d6b76]">
                {postsRemaining} {t.postsRemainingLabel}
              </span>
            </p>
          </div>

          {postSuccess && (
            <div
              role="status"
              className="rounded-xl border border-[#0d6b76]/30 bg-[#eef6f7] px-4 py-3 text-base font-medium text-[#0d6b76] flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{t.postWaitingReview}</span>
            </div>
          )}

          {postError && (
            <div
              role="alert"
              className="rounded-xl border border-[#e8604a] bg-[#fef2f0] px-4 py-3 text-sm font-medium text-[#8f2616] flex items-start gap-2.5"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{postError}</span>
            </div>
          )}

          {postsRemaining <= 0 ? (
            <p className="text-sm font-medium text-neutral-700">
              {t.postLimitReached}
            </p>
          ) : (
            <form onSubmit={handleSubmitVisitorPost} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label
                  htmlFor="visitor-post-artwork"
                  className="block text-sm font-semibold text-[#10282c]"
                >
                  {t.chooseArtwork}
                </label>
                <select
                  id="visitor-post-artwork"
                  value={postArtworkId}
                  onChange={(e) => setPostArtworkId(e.target.value)}
                  className="w-full min-h-[48px] rounded-xl border border-neutral-300 bg-white px-3.5 text-base text-[#10282c]"
                >
                  {ARTWORKS.map((art) => (
                    <option key={art.id} value={art.id}>
                      {art.title[lang]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <span className="block text-sm font-semibold text-[#10282c]">
                  {t.howDidItMakeYouFeel}
                </span>
                <div className="flex flex-wrap gap-2">
                  {POST_FEELINGS.map((feeling) => {
                    const selected = postFeeling === feeling;
                    return (
                      <button
                        key={feeling}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setPostFeeling(feeling)}
                        className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold border transition-colors ${
                          selected
                            ? 'bg-[#0d6b76] border-[#0d6b76] text-white'
                            : 'bg-white border-neutral-300 text-[#10282c] hover:border-[#0d6b76]'
                        }`}
                      >
                        {feelingLabelFor(feeling)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="visitor-post-note"
                    className="block text-sm font-semibold text-[#10282c]"
                  >
                    {t.optionalNoteLabel}
                  </label>
                  <span className="text-xs text-neutral-600 tabular-nums ltr-isolate">
                    {postText.length}/{MAX_POST_TEXT_LENGTH}
                  </span>
                </div>
                <textarea
                  id="visitor-post-note"
                  rows={3}
                  maxLength={MAX_POST_TEXT_LENGTH}
                  value={postText}
                  onChange={(e) => {
                    setPostText(e.target.value);
                    if (postError) setPostError(null);
                  }}
                  className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-base text-[#10282c]"
                />
              </div>

              <p className="rounded-xl bg-neutral-50 border border-neutral-200 px-3.5 py-2.5 text-sm text-neutral-700">
                {t.postPrivacyNotice}
              </p>

              <button
                type="submit"
                disabled={submittingPost}
                className="w-full min-h-[48px] rounded-xl bg-[#0d6b76] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#09525b] disabled:opacity-60 transition-colors"
              >
                {submittingPost ? t.pleaseWait : t.sendPost}
              </button>
            </form>
          )}
        </section>
      )}

      {/* Art Hunt: Play on the ticket page */}
      {showInviteFriends && (
        <section
          aria-labelledby="ticket-play-heading"
          className="rounded-2xl border border-neutral-200 bg-white p-5 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="space-y-0.5 min-w-0">
            <h2
              id="ticket-play-heading"
              className="text-lg font-bold text-[#10282c] flex items-center gap-2"
            >
              <Compass className="w-5 h-5 text-[#0d6b76] shrink-0" aria-hidden="true" />
              <span>{t.artHunt}</span>
            </h2>
            <p className="text-sm text-neutral-600">{t.huntIntroDesc}</p>
          </div>
          <Link
            to="/play"
            className="min-h-[48px] px-5 rounded-xl bg-[#0d6b76] text-base font-semibold text-white hover:bg-[#09525b] inline-flex items-center justify-center transition-colors shrink-0"
          >
            {t.play}
          </Link>
        </section>
      )}

      {/* Souvenir shop: calm static card showing at most two matching items */}
      {showInviteFriends && suggestedShopItems.length > 0 && (
        <section
          aria-labelledby="ticket-shop-heading"
          className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2
                id="ticket-shop-heading"
                className="text-lg font-bold text-[#10282c] flex items-center gap-2"
              >
                <ShoppingBag className="w-5 h-5 text-[#0d6b76] shrink-0" aria-hidden="true" />
                <span>{t.matchingSouvenirs}</span>
              </h2>
              <p className="text-sm text-neutral-600">{t.samplePrices}</p>
            </div>
            <Link
              to="/shop"
              className="min-h-[44px] inline-flex items-center text-sm font-semibold text-[#0d6b76] hover:underline"
            >
              {t.shop}
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {suggestedShopItems.slice(0, 2).map((item) => (
              <Link
                key={item.id}
                to={`/shop/${item.id}`}
                className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 hover:border-[#0d6b76] transition-colors flex flex-col gap-2"
              >
                <ShopProductIllustration
                  itemId={item.id}
                  artworkId={item.artwork}
                  label={item.name[lang]}
                  className="w-full aspect-[4/3]"
                />
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-base font-semibold text-[#10282c] leading-snug">
                    {item.name[lang]}
                  </span>
                  <span className="text-sm font-bold text-[#0d6b76] tabular-nums whitespace-nowrap">
                    {lang === 'ar'
                      ? `${item.priceEgp} ${t.currency}`
                      : `${t.currency} ${item.priceEgp}`}
                  </span>
                </div>
                {item.soldOut && (
                  <span className="text-xs font-semibold text-neutral-600">
                    {t.soldOut}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={onBookAnother}
        className="w-full min-h-[48px] rounded-xl border-2 border-[#0d6b76] bg-white px-5 py-2.5 text-base font-semibold text-[#0d6b76] hover:bg-[#eef6f7] transition-colors"
      >
        {t.bookAnotherVisit}
      </button>
    </div>
  );
}
