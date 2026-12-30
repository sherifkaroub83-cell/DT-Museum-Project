import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Database,
  Printer,
  RefreshCw,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import {
  ENTRY_TIMES,
  SLOT_CAPACITY,
  type ResultsResponse,
} from '../../shared/types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';
import { Link } from '../lib/router.tsx';
import { useVisibleInterval } from '../lib/useVisibleInterval.ts';

interface ResultsPanelProps {
  refreshSignal?: number;
  onDataReplaced?: () => void;
  initialData?: ResultsResponse;
}

interface TargetBarCardProps {
  label: string;
  value: number;
  target: number;
  caption: string;
}

function TargetBarCard({ label, value, target, caption }: TargetBarCardProps) {
  const clampedValue = Math.max(0, Math.min(100, value));
  const met = value >= target;

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-base font-semibold text-[#10282c]">{label}</h3>
        <span className="text-sm font-medium text-[#b9321f] tabular-nums whitespace-nowrap">
          Target {target}%
        </span>
      </div>

      <div className="flex items-baseline gap-3">
        <span className="text-4xl font-bold text-[#10282c] tabular-nums">{value}%</span>
        <span className="text-sm text-neutral-600">
          {met ? 'At or above target' : `${target - value} points below target`}
        </span>
      </div>

      {/* Pale track, teal bar, crisp red vertical line at target */}
      <div
        className="relative h-5 rounded-full bg-[#e6f2f3] overflow-visible"
        role="progressbar"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-[#0d6b76] transition-all duration-300"
          style={{ width: `${clampedValue}%` }}
        />
        <div
          className="absolute -top-1 -bottom-1 w-[3px] bg-[#e8604a] rounded-full"
          style={{ left: `${target}%` }}
          aria-hidden="true"
        />
      </div>

      <p className="text-sm text-neutral-600">{caption}</p>
    </div>
  );
}

function SectionGroupHeading({
  id,
  title,
  subtitle,
}: {
  id: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 pt-2 border-b border-neutral-200 pb-2">
      <div>
        <h2 id={id} className="text-xl font-bold text-[#10282c]">
          {title}
        </h2>
        <p className="text-sm text-neutral-600">{subtitle}</p>
      </div>
      <span className="text-xs font-bold uppercase tracking-wide text-[#8f2616] bg-[#fef2f0] border border-[#e8604a]/40 rounded-md px-2.5 py-1">
        Sample data
      </span>
    </div>
  );
}

export function ResultsPanel({
  refreshSignal = 0,
  onDataReplaced,
  initialData,
}: ResultsPanelProps) {
  const { getIdToken } = useAuth();
  const [data, setData] = useState<ResultsResponse | null>(initialData ?? null);
  const [loading, setLoading] = useState(!initialData);
  const [busyAction, setBusyAction] = useState<'sample' | 'empty' | null>(null);
  const [togglingDemo, setTogglingDemo] = useState(false);
  const [confirmModal, setConfirmModal] = useState<'sample' | 'empty' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const cancelModalBtnRef = useRef<HTMLButtonElement | null>(null);

  const loadResults = useCallback(async () => {
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await api.getResults(token);
      setData(res);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load results.');
    } finally {
      setLoading(false);
    }
  }, [getIdToken]);

  useEffect(() => {
    void loadResults();
  }, [loadResults, refreshSignal]);

  useVisibleInterval(() => {
    void loadResults();
  }, 15_000, true);

  useEffect(() => {
    if (!confirmModal) return;
    cancelModalBtnRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setConfirmModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmModal]);

  const handleToggleHuntDemoMode = async () => {
    if (!data || togglingDemo) return;
    setTogglingDemo(true);
    setErrorMsg(null);
    try {
      const token = await getIdToken();
      if (!token) return;
      const updated = await api.setHuntDemoMode(token, !data.hunt.demoMode);
      setData((prev) =>
        prev ? { ...prev, hunt: { ...prev.hunt, demoMode: updated.demoMode } } : prev,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update demo mode.');
    } finally {
      setTogglingDemo(false);
    }
  };

  const executeConfirmedAction = async () => {
    if (!confirmModal) return;
    const action = confirmModal;
    setConfirmModal(null);
    setBusyAction(action);
    setErrorMsg(null);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res =
        action === 'sample'
          ? await api.loadSampleDay(token)
          : await api.clearAllData(token);
      setData(res);
      onDataReplaced?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-[#8f2616]">
            Sample data — all figures below are for demonstration only
          </p>
          <h1 className="text-2xl font-bold text-[#10282c]">Live museum results</h1>
          {data?.cairoToday && (
            <p className="text-sm text-neutral-600 ltr-isolate">
              Cairo date: {data.cairoToday} · {data.orders} orders · Sample data
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void loadResults()}
            className="min-h-[44px] px-4 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-[#10282c] hover:bg-neutral-50 inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => setConfirmModal('sample')}
            className="min-h-[44px] px-4 rounded-xl bg-[#0d6b76] text-sm font-semibold text-white hover:bg-[#09525b] disabled:opacity-60 inline-flex items-center gap-2"
          >
            <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{busyAction === 'sample' ? 'Loading…' : 'Load sample day'}</span>
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => setConfirmModal('empty')}
            className="min-h-[44px] px-4 rounded-xl border border-[#e8604a] bg-white text-sm font-semibold text-[#8f2616] hover:bg-[#fef2f0] disabled:opacity-60 inline-flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{busyAction === 'empty' ? 'Clearing…' : 'Start empty'}</span>
          </button>
        </div>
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

      {loading && !data ? (
        <div className="py-12 text-center text-base text-neutral-600">
          Loading results…
        </div>
      ) : data ? (
        <>
          {data.allEventsOver && (
            <div
              role="alert"
              className="rounded-xl border border-[#e8604a] bg-[#fef2f0] px-4 py-3.5 text-base font-medium text-[#8f2616] flex items-start gap-2.5"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                All sample events are over. Press &ldquo;Load sample day&rdquo; (or &ldquo;Start empty&rdquo;) to set fresh dates from today in Cairo time.
              </span>
            </div>
          )}

          {/* GROUP 1: Bookings and young visitors first */}
          <div aria-labelledby="group-bookings-heading" className="space-y-5">
            <SectionGroupHeading
              id="group-bookings-heading"
              title="Bookings and young visitors"
              subtitle="Online booking share, visitors under 30, ticket income, today’s places, and recent sales"
            />

            {/* Three percentage bars with target lines */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <TargetBarCard
                label="Tickets sold online"
                value={data.onlinePercent}
                target={40}
                caption="Sample data · Share of all tickets booked online"
              />
              <TargetBarCard
                label="Visitors under 30"
                value={data.under30PercentWhereKnown}
                target={30}
                caption="Sample data · Share of visitors whose age group is known"
              />
              <TargetBarCard
                label="Tickets with an age group"
                value={data.ageRecordedPercent}
                target={90}
                caption="Sample data · Share of all tickets with a recorded age group"
              />
            </div>

            {/* Totals & Fee Estimate */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-neutral-200 bg-white p-5">
                <p className="text-sm text-neutral-600">Tickets sold (sample data)</p>
                <p className="text-3xl font-bold text-[#10282c] tabular-nums mt-1">
                  {data.tickets}
                </p>
                <p className="text-sm text-neutral-600 mt-1 tabular-nums">
                  Across {data.orders} orders
                </p>
              </div>

              <div className="rounded-2xl border border-neutral-200 bg-white p-5">
                <p className="text-sm text-neutral-600">Ticket income (sample prices)</p>
                <p className="text-3xl font-bold text-[#0d6b76] tabular-nums mt-1">
                  EGP {data.incomeEgp.toLocaleString('en-US')}
                </p>
                <p className="text-sm text-neutral-600 mt-1">Adult EGP 20 · Student EGP 10</p>
              </div>

              <div className="rounded-2xl border border-neutral-200 bg-white p-5">
                <p className="text-sm text-neutral-600">Estimated card fees (sample data)</p>
                <p className="text-3xl font-bold text-[#10282c] tabular-nums mt-1">
                  EGP {data.estimatedFeesEgp.toLocaleString('en-US')}
                </p>
                <p className="text-sm text-neutral-600 mt-1">
                  Estimate: 2.75% + EGP 3 per online order
                </p>
              </div>
            </div>

            {/* Free places for each entry time today */}
            <section className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-lg font-bold text-[#10282c]">
                  Free places today ({data.cairoToday})
                </h3>
                <span className="text-sm text-neutral-600">
                  Sample data · Capacity: {SLOT_CAPACITY} per entry time
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {ENTRY_TIMES.map((time) => {
                  const left = data.todayPlacesLeft[time] ?? SLOT_CAPACITY;
                  const usedPct = Math.round(((SLOT_CAPACITY - left) / SLOT_CAPACITY) * 100);
                  const isFull = left === 0;
                  return (
                    <div
                      key={time}
                      className={`rounded-xl border p-3.5 space-y-2 ${
                        isFull
                          ? 'border-[#e8604a]/50 bg-[#fef2f0]'
                          : 'border-neutral-200 bg-neutral-50/70'
                      }`}
                    >
                      <p className="text-base font-bold text-[#10282c] tabular-nums ltr-isolate">
                        {time}
                      </p>
                      <p
                        className={`text-xl font-bold tabular-nums ${
                          isFull ? 'text-[#8f2616]' : 'text-[#0d6b76]'
                        }`}
                      >
                        {isFull ? 'Full' : `${left} left`}
                      </p>
                      <div className="h-2 rounded-full bg-neutral-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isFull ? 'bg-[#e8604a]' : 'bg-[#0d6b76]'
                          }`}
                          style={{ width: `${usedPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Last 10 sales (strictly no emails) */}
            <section className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-lg font-bold text-[#10282c]">
                  Last 10 sales (no email addresses)
                </h3>
                <span className="text-sm text-neutral-600">Sample data</span>
              </div>
              {data.recentSales.length === 0 ? (
                <p className="text-base text-neutral-600 py-4">No sales recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-base">
                    <thead>
                      <tr className="border-b border-neutral-200 text-sm text-neutral-600">
                        <th className="py-2.5 pr-4 font-semibold">Code</th>
                        <th className="py-2.5 pr-4 font-semibold">Channel</th>
                        <th className="py-2.5 pr-4 font-semibold">Visit date</th>
                        <th className="py-2.5 pr-4 font-semibold">Entry</th>
                        <th className="py-2.5 pr-4 font-semibold">Visitors</th>
                        <th className="py-2.5 font-semibold text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {data.recentSales.map((sale) => (
                        <tr key={sale.saleId}>
                          <td className="py-2.5 pr-4 font-semibold tabular-nums ltr-isolate">
                            {sale.ticketCode}
                          </td>
                          <td className="py-2.5 pr-4 capitalize">{sale.channel}</td>
                          <td className="py-2.5 pr-4 tabular-nums ltr-isolate">
                            {sale.date}
                          </td>
                          <td className="py-2.5 pr-4 tabular-nums ltr-isolate">
                            {sale.time}
                          </td>
                          <td className="py-2.5 pr-4 tabular-nums">{sale.visitorCount}</td>
                          <td className="py-2.5 font-semibold text-right tabular-nums">
                            EGP {sale.totalEgp}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          {/* GROUP 2: What led to bookings (Stories, Tour, Artworks, Groups) */}
          <div aria-labelledby="group-what-led-heading" className="space-y-5">
            <SectionGroupHeading
              id="group-what-led-heading"
              title="What led to bookings"
              subtitle="Stories, virtual tour, artwork pages, and group links — totals only"
            />

            {/* 2.1 Stories & Visitor Posts */}
            <section
              aria-labelledby="stories-posts-results-heading"
              className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3
                    id="stories-posts-results-heading"
                    className="text-lg font-bold text-[#10282c] flex items-center gap-2"
                  >
                    <BookOpen className="w-5 h-5 text-[#0d6b76] shrink-0" aria-hidden="true" />
                    <span>Stories &amp; visitor posts</span>
                  </h3>
                  <p className="text-sm text-neutral-600">
                    Sample data · totals only · visitor posts are never linked to tickets, emails, or age groups
                  </p>
                </div>
                <Link
                  to="/stories-admin"
                  className="min-h-[44px] px-4 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-[#10282c] hover:bg-neutral-50 inline-flex items-center gap-2"
                >
                  <span>Manage stories &amp; posts</span>
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-sm text-neutral-600">Stories opened</p>
                  <p className="text-3xl font-bold text-[#10282c] tabular-nums mt-1">
                    {data.storiesAndPosts.storiesOpened}
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-sm text-neutral-600">Stories finished</p>
                  <p className="text-3xl font-bold text-[#10282c] tabular-nums mt-1">
                    {data.storiesAndPosts.storiesFinished}
                  </p>
                </div>
                <div className="rounded-xl border-2 border-[#0d6b76]/30 bg-[#eef6f7] p-4">
                  <p className="text-sm font-semibold text-[#0d6b76]">Bookings from a story</p>
                  <p className="text-3xl font-bold text-[#0d6b76] tabular-nums mt-1">
                    {data.storiesAndPosts.storyBookings}
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-sm text-neutral-600">Posts waiting</p>
                  <p className="text-3xl font-bold text-[#e8604a] tabular-nums mt-1">
                    {data.storiesAndPosts.postsWaiting}
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-sm text-neutral-600">Posts approved</p>
                  <p className="text-3xl font-bold text-[#0d6b76] tabular-nums mt-1">
                    {data.storiesAndPosts.postsApproved}
                  </p>
                </div>
              </div>
            </section>

            {/* 2.2 Virtual Tour (Bookings from the tour shown FIRST) */}
            <section
              aria-labelledby="virtual-tour-results-heading"
              className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 id="virtual-tour-results-heading" className="text-lg font-bold text-[#10282c]">
                  Virtual tour
                </h3>
                <span className="text-sm text-neutral-600">
                  Sample data · totals only · bookings from the tour shown first
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl border-2 border-[#0d6b76]/30 bg-[#eef6f7] p-4">
                  <p className="text-sm font-semibold text-[#0d6b76]">Bookings from the tour</p>
                  <p className="text-3xl font-bold text-[#0d6b76] tabular-nums mt-1">
                    {data.tour.tourBookings}
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-sm text-neutral-600">Tours started</p>
                  <p className="text-3xl font-bold text-[#10282c] tabular-nums mt-1">
                    {data.tour.toursStarted}
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-sm text-neutral-600">Tours finished</p>
                  <p className="text-3xl font-bold text-[#10282c] tabular-nums mt-1">
                    {data.tour.toursFinished}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-neutral-700">
                  Favourite artwork in each room
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {data.tour.rooms.map((room) => (
                    <div
                      key={room.galleryId}
                      className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5 space-y-1"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wide text-neutral-600">
                        {room.galleryName.en}
                      </p>
                      <p className="text-base font-bold text-[#10282c]">
                        {room.favouriteArtworkTitle
                          ? room.favouriteArtworkTitle.en
                          : '—'}
                      </p>
                      <p className="text-xs text-neutral-600 tabular-nums">
                        {room.totalVotes > 0
                          ? `${room.favouritePercent}% (${room.totalVotes} ${room.totalVotes === 1 ? 'vote' : 'votes'})`
                          : '0% (0 votes)'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 2.3 Artworks Interest */}
            <section
              aria-labelledby="interest-heading"
              className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 id="interest-heading" className="text-lg font-bold text-[#10282c]">
                  Artworks (Interest)
                </h3>
                <span className="text-sm text-neutral-600">
                  Sample data · totals only · no personal data collected
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-sm text-neutral-600">Artwork views</p>
                  <p className="text-3xl font-bold text-[#10282c] tabular-nums mt-1">
                    {data.interest.artworkViews}
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-sm text-neutral-600">Artwork shares</p>
                  <p className="text-3xl font-bold text-[#10282c] tabular-nums mt-1">
                    {data.interest.artworkShares}
                  </p>
                </div>
                <div className="rounded-xl border-2 border-[#0d6b76]/30 bg-[#eef6f7] p-4">
                  <p className="text-sm font-semibold text-[#0d6b76]">Bookings from an artwork page</p>
                  <p className="text-3xl font-bold text-[#0d6b76] tabular-nums mt-1">
                    {data.interest.artworkBookings}
                  </p>
                </div>
              </div>
            </section>

            {/* 2.4 Go with Friends (Groups) */}
            <section
              aria-labelledby="groups-results-heading"
              className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 id="groups-results-heading" className="text-lg font-bold text-[#10282c]">
                  Go with friends (Groups)
                </h3>
                <span className="text-sm text-neutral-600">
                  Sample data · totals only · no personal data stored
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-sm text-neutral-600">Groups created</p>
                  <p className="text-3xl font-bold text-[#10282c] tabular-nums mt-1">
                    {data.groups.groupsCount}
                  </p>
                </div>
                <div className="rounded-xl border-2 border-[#0d6b76]/30 bg-[#eef6f7] p-4">
                  <p className="text-sm font-semibold text-[#0d6b76]">Tickets booked through group links</p>
                  <p className="text-3xl font-bold text-[#0d6b76] tabular-nums mt-1">
                    {data.groups.groupTicketsBooked}
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* GROUP 3: Events, game and shop */}
          <div aria-labelledby="group-events-game-shop-heading" className="space-y-5">
            <SectionGroupHeading
              id="group-events-game-shop-heading"
              title="Events, game and shop"
              subtitle="Evening events, Art hunt activity, and click-and-collect souvenir shop"
            />

            {/* 3.1 Evening Events breakdown */}
            <section
              aria-labelledby="events-results-heading"
              className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 id="events-results-heading" className="text-lg font-bold text-[#10282c]">
                  Evening events
                </h3>
                <span className="text-sm text-neutral-600">
                  Sample data · separate places &amp; sample event prices (included in totals above)
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-base">
                  <thead>
                    <tr className="border-b border-neutral-200 text-sm text-neutral-600">
                      <th className="py-2.5 pr-4 font-semibold">Event</th>
                      <th className="py-2.5 pr-4 font-semibold">Date &amp; time</th>
                      <th className="py-2.5 pr-4 font-semibold text-right">Places sold</th>
                      <th className="py-2.5 pr-4 font-semibold text-right">Places left</th>
                      <th className="py-2.5 font-semibold text-right">Income</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {data.events.map((ev) => (
                      <tr key={ev.id}>
                        <td className="py-2.5 pr-4 font-semibold text-[#10282c]">
                          {ev.title.en}
                          {ev.started && (
                            <span className="ml-2 text-xs font-medium text-[#8f2616]">
                              (Ended)
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-4 tabular-nums ltr-isolate">
                          {ev.date} · {ev.time}
                        </td>
                        <td className="py-2.5 pr-4 text-right tabular-nums">{ev.soldCount}</td>
                        <td className="py-2.5 pr-4 text-right tabular-nums">
                          {ev.placesLeft === 0 ? (
                            <span className="font-semibold text-[#8f2616]">Full</span>
                          ) : (
                            ev.placesLeft
                          )}
                        </td>
                        <td className="py-2.5 font-semibold text-right tabular-nums">
                          EGP {ev.incomeEgp.toLocaleString('en-US')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* 3.2 Art Hunt Game (excludes classroom demo mode games) */}
            <section
              aria-labelledby="art-hunt-results-heading"
              className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 id="art-hunt-results-heading" className="text-lg font-bold text-[#10282c]">
                    Art hunt
                  </h3>
                  <p className="text-sm text-neutral-600">
                    Sample data · totals only · demo mode games are not counted
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={togglingDemo}
                    onClick={() => void handleToggleHuntDemoMode()}
                    className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold transition-colors ${
                      data.hunt.demoMode
                        ? 'border border-[#e8604a] bg-[#fef2f0] text-[#8f2616] hover:bg-[#fde4df]'
                        : 'border border-[#0d6b76] bg-[#eef6f7] text-[#0d6b76] hover:bg-[#dceeef]'
                    }`}
                  >
                    {togglingDemo
                      ? 'Updating…'
                      : data.hunt.demoMode
                        ? 'Demo mode: ON (turn off)'
                        : 'Demo mode: OFF (turn on)'}
                  </button>
                  <Link
                    to="/print-codes"
                    className="min-h-[44px] px-4 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-[#10282c] hover:bg-neutral-50 inline-flex items-center gap-2"
                  >
                    <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Print wall codes</span>
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-sm text-neutral-600">Games started</p>
                  <p className="text-3xl font-bold text-[#10282c] tabular-nums mt-1">
                    {data.hunt.gamesStarted}
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-sm text-neutral-600">Games finished</p>
                  <p className="text-3xl font-bold text-[#0d6b76] tabular-nums mt-1">
                    {data.hunt.gamesFinished}
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-sm text-neutral-600">Percent finished</p>
                  <p className="text-3xl font-bold text-[#10282c] tabular-nums mt-1">
                    {data.hunt.percentFinished}%
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-sm text-neutral-600">Most teams stop at</p>
                  <p className="text-lg font-bold text-[#10282c] mt-1">
                    {data.hunt.mostStoppedStop
                      ? `Stop ${data.hunt.mostStoppedStop.stop}: ${data.hunt.mostStoppedStop.artworkTitle.en}`
                      : '—'}
                  </p>
                  {data.hunt.mostStoppedStop && (
                    <p className="text-xs text-neutral-600 mt-0.5 tabular-nums">
                      {data.hunt.mostStoppedStop.count} unfinished{' '}
                      {data.hunt.mostStoppedStop.count === 1 ? 'team' : 'teams'}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* 3.3 Souvenir Shop (kept strictly separate from ticket income) */}
            <section
              aria-labelledby="shop-results-heading"
              className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3
                    id="shop-results-heading"
                    className="text-lg font-bold text-[#10282c] flex items-center gap-2"
                  >
                    <ShoppingBag className="w-5 h-5 text-[#0d6b76] shrink-0" aria-hidden="true" />
                    <span>Shop</span>
                  </h3>
                  <p className="text-sm text-neutral-600">
                    Sample data · sample prices · kept separate from ticket income
                  </p>
                </div>
                <Link
                  to="/shop-admin"
                  className="min-h-[44px] px-4 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-[#10282c] hover:bg-neutral-50 inline-flex items-center gap-2"
                >
                  <span>Manage stock &amp; visibility</span>
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-sm text-neutral-600">Shop orders</p>
                  <p className="text-3xl font-bold text-[#10282c] tabular-nums mt-1">
                    {data.shop.ordersCount}
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-sm text-neutral-600">Shop income (sample prices)</p>
                  <p className="text-3xl font-bold text-[#0d6b76] tabular-nums mt-1">
                    EGP {data.shop.incomeEgp.toLocaleString('en-US')}
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
                  <p className="text-sm text-neutral-600">Orders not collected</p>
                  <p className="text-3xl font-bold text-[#10282c] tabular-nums mt-1">
                    {data.shop.notCollectedCount}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-2">
                  <h4 className="text-sm font-semibold text-[#10282c]">Best three items</h4>
                  {data.shop.bestThreeItems.length === 0 ? (
                    <p className="text-sm text-neutral-600">No shop items sold yet.</p>
                  ) : (
                    <ol className="space-y-1.5 text-sm">
                      {data.shop.bestThreeItems.map((item, idx) => (
                        <li
                          key={item.itemId}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="font-medium text-[#10282c]">
                            {idx + 1}. {item.name.en}
                          </span>
                          <span className="text-neutral-700 tabular-nums whitespace-nowrap">
                            {item.soldCount} sold · EGP {item.incomeEgp.toLocaleString('en-US')}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>

                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-2">
                  <h4 className="text-sm font-semibold text-[#10282c]">Stock below 5</h4>
                  {data.shop.lowStockItems.length === 0 ? (
                    <p className="text-sm text-neutral-600">All items have 5 or more in stock.</p>
                  ) : (
                    <ul className="space-y-1.5 text-sm">
                      {data.shop.lowStockItems.map((item) => (
                        <li
                          key={item.itemId}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="font-medium text-[#10282c]">
                            {item.name.en}
                            {item.hidden ? ' (hidden)' : ''}
                          </span>
                          <span className="font-semibold text-[#8f2616] tabular-nums whitespace-nowrap">
                            {item.stock} in stock
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>
          </div>
        </>
      ) : null}

      {/* In-app Confirmation Modal (never window.confirm) */}
      {confirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-neutral-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 id="confirm-modal-title" className="text-xl font-bold text-[#10282c]">
              {confirmModal === 'sample'
                ? 'Load sample day?'
                : 'Start empty and clear all demo data?'}
            </h2>
            <p className="text-base text-neutral-700">
              {confirmModal === 'sample'
                ? 'This replaces all current tickets, sales, holds, visitor emails, events, groups, art hunt games, virtual tour totals, shop orders/stock, stories/posts, and interest totals with the 108 sample orders, fresh event dates, default shop stock, default 4 stories, and fresh wall codes (with Demo mode off).'
                : 'This deletes all tickets, sales, slot counts, holds, visitor emails, events, groups, art hunt games, virtual tour totals, shop orders, visitor posts, and interest totals, restores default shop stock and the 4 default stories, and refreshes event dates and wall codes (with Demo mode off).'}
            </p>
            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2">
              <button
                ref={cancelModalBtnRef}
                type="button"
                onClick={() => setConfirmModal(null)}
                className="min-h-[44px] px-5 rounded-xl border border-neutral-300 text-base font-medium text-[#10282c] hover:bg-neutral-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void executeConfirmedAction()}
                className={`min-h-[44px] px-5 rounded-xl text-base font-semibold text-white ${
                  confirmModal === 'sample'
                    ? 'bg-[#0d6b76] hover:bg-[#09525b]'
                    : 'bg-[#e8604a] hover:bg-[#cf4d38]'
                }`}
              >
                {confirmModal === 'sample' ? 'Yes, load sample day' : 'Yes, start empty'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
