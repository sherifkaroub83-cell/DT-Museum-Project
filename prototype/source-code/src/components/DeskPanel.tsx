import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Plus,
  Search,
  ShoppingBag,
  Ticket,
  Trash2,
} from 'lucide-react';
import {
  ADULT_PRICE_EGP,
  MAX_VISITORS_PER_BOOKING,
  STUDENT_PRICE_EGP,
  type AgeGroup,
  type DayAvailability,
  type DeskCashSaleResponse,
  type DeskShopLookupResponse,
  type EntryTime,
  type TicketType,
  type VisitorItem,
} from '../../shared/types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';
import { useVisibleInterval } from '../lib/useVisibleInterval.ts';

interface DeskPanelProps {
  refreshSignal?: number;
  onSaleRecorded?: () => void;
}

/** The age group starts empty so staff must ask, not guess. */
type DraftVisitor = Omit<VisitorItem, 'ageGroup'> & { ageGroup: AgeGroup | '' };

export function DeskPanel({ refreshSignal = 0, onSaleRecorded }: DeskPanelProps) {
  const { getIdToken } = useAuth();
  const [activeTab, setActiveTab] = useState<'cash' | 'shop'>('cash');

  // --- Cash sales state ---
  const [today, setToday] = useState<DayAvailability | null>(null);
  const [cairoToday, setCairoToday] = useState('');
  const [selectedTime, setSelectedTime] = useState<EntryTime | ''>('');
  const [visitors, setVisitors] = useState<DraftVisitor[]>([
    { type: 'adult', ageGroup: '' },
  ]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastSale, setLastSale] = useState<DeskCashSaleResponse | null>(null);

  // --- Shop orders state ---
  const [shopCodeInput, setShopCodeInput] = useState('');
  const [shopLookingUp, setShopLookingUp] = useState(false);
  const [shopLookup, setShopLookup] = useState<DeskShopLookupResponse | null>(null);
  const [shopError, setShopError] = useState<string | null>(null);
  const [handingOver, setHandingOver] = useState(false);
  const [handOverNotice, setHandOverNotice] = useState<string | null>(null);

  // Optional camera QR scanner for Shop orders tab
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const loadSlots = useCallback(async () => {
    try {
      const token = await getIdToken();
      if (!token) return;
      const data = await api.getDeskSlots(token);
      setToday(data.today);
      setCairoToday(data.cairoToday);
      setSelectedTime((prev) => {
        const stillOpen = data.today.slots.find(
          (s) => s.time === prev && s.freePlaces > 0,
        );
        if (stillOpen) return stillOpen.time;
        const firstOpen = data.today.slots.find((s) => s.freePlaces > 0);
        return firstOpen ? firstOpen.time : '';
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load today slots.');
    } finally {
      setLoading(false);
    }
  }, [getIdToken]);

  useEffect(() => {
    void loadSlots();
  }, [loadSlots, refreshSignal]);

  useVisibleInterval(() => {
    void loadSlots();
  }, 15_000, true);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  useEffect(() => {
    if (activeTab !== 'shop') {
      stopCamera();
    }
  }, [activeTab, stopCamera]);

  const addVisitor = () => {
    if (visitors.length >= MAX_VISITORS_PER_BOOKING) return;
    setVisitors((prev) => [...prev, { type: 'adult', ageGroup: '' }]);
  };

  const removeVisitor = (idx: number) => {
    if (visitors.length <= 1) return;
    setVisitors((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateVisitor = (idx: number, patch: Partial<DraftVisitor>) => {
    setVisitors((prev) => prev.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  };

  const previewTotal = visitors.reduce(
    (sum, v) => sum + (v.type === 'student' ? STUDENT_PRICE_EGP : ADULT_PRICE_EGP),
    0,
  );

  const handleCashSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTime) return;
    if (visitors.some((v) => v.ageGroup === '')) {
      setErrorMsg('Choose an age group for each visitor.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    setLastSale(null);
    try {
      const token = await getIdToken();
      if (!token) {
        setErrorMsg('Please sign in again.');
        return;
      }
      const res = await api.recordDoorCashSale(token, {
        time: selectedTime,
        visitors: visitors as VisitorItem[],
      });
      setLastSale(res);
      setVisitors([{ type: 'adult', ageGroup: '' }]);
      await loadSlots();
      onSaleRecorded?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not record cash sale.');
    } finally {
      setSubmitting(false);
    }
  };

  const lookupShopOrder = useCallback(
    async (rawCode: string) => {
      const trimmed = rawCode.trim();
      if (!trimmed) return;
      setShopLookingUp(true);
      setShopError(null);
      setHandOverNotice(null);
      try {
        const token = await getIdToken();
        if (!token) {
          setShopError('Please sign in again.');
          return;
        }
        const res = await api.lookupDeskShopOrder(token, trimmed);
        setShopLookup(res);
      } catch (err) {
        setShopError(err instanceof Error ? err.message : 'Could not check order.');
      } finally {
        setShopLookingUp(false);
      }
    },
    [getIdToken],
  );

  const handleShopLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void lookupShopOrder(shopCodeInput);
  };

  const handleHandOver = async () => {
    if (!shopLookup?.order) return;
    setHandingOver(true);
    setShopError(null);
    setHandOverNotice(null);
    try {
      const token = await getIdToken();
      if (!token) {
        setShopError('Please sign in again.');
        return;
      }
      const res = await api.handOverShopOrder(token, shopLookup.order.code);
      setShopLookup({
        outcome: 'already_handed_over',
        normalizedCode: res.order.code,
        order: res.order,
        message: res.handedOver
          ? `Order ${res.order.code} handed over at ${res.order.handedOverAt ?? 'now'}.`
          : `Order ${res.order.code} was already handed over at ${res.order.handedOverAt ?? 'earlier'}.`,
      });
      if (res.handedOver) {
        setHandOverNotice(
          `Handed over ${res.order.code} (${res.order.itemCount} ${
            res.order.itemCount === 1 ? 'item' : 'items'
          }).`,
        );
        setShopCodeInput('');
        onSaleRecorded?.();
      }
    } catch (err) {
      setShopError(err instanceof Error ? err.message : 'Could not mark as handed over.');
    } finally {
      setHandingOver(false);
    }
  };

  const startShopCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Camera access is not available in this browser. Type the order code instead.',
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);

      requestAnimationFrame(() => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        video.setAttribute('playsinline', 'true');
        void video.play();

        const scanFrame = () => {
          if (!streamRef.current || !videoRef.current || !canvasRef.current) return;
          const v = videoRef.current;
          const canvas = canvasRef.current;
          if (v.readyState === v.HAVE_ENOUGH_DATA && v.videoWidth > 0) {
            canvas.width = v.videoWidth;
            canvas.height = v.videoHeight;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const qr = jsQR(imgData.data, imgData.width, imgData.height, {
                inversionAttempts: 'dontInvert',
              });
              if (qr && qr.data) {
                stopCamera();
                setShopCodeInput(qr.data);
                void lookupShopOrder(qr.data);
                return;
              }
            }
          }
          rafRef.current = requestAnimationFrame(scanFrame);
        };
        rafRef.current = requestAnimationFrame(scanFrame);
      });
    } catch {
      setCameraError(
        'Camera permission was denied or blocked in this window. Type the order code below.',
      );
      stopCamera();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold text-[#10282c]">Ticket desk</h1>
        {cairoToday && (
          <p className="text-sm text-neutral-600 tabular-nums ltr-isolate">
            Today in Cairo: {cairoToday}
          </p>
        )}
      </div>

      {/* Desk tabs: Cash sales | Shop orders */}
      <div
        role="tablist"
        aria-label="Ticket desk sections"
        className="grid grid-cols-2 gap-2 rounded-2xl bg-neutral-100 p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'cash'}
          onClick={() => setActiveTab('cash')}
          className={`min-h-[46px] rounded-xl px-4 text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
            activeTab === 'cash'
              ? 'bg-[#0d6b76] text-white shadow-sm'
              : 'text-[#10282c] hover:bg-white/70'
          }`}
        >
          <Ticket className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Cash sales</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'shop'}
          onClick={() => setActiveTab('shop')}
          className={`min-h-[46px] rounded-xl px-4 text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
            activeTab === 'shop'
              ? 'bg-[#0d6b76] text-white shadow-sm'
              : 'text-[#10282c] hover:bg-white/70'
          }`}
        >
          <ShoppingBag className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Shop orders</span>
        </button>
      </div>

      {activeTab === 'cash' ? (
        <div role="tabpanel" className="space-y-6">
          {lastSale && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl border border-[#147a44] bg-[#eef8f2] p-4 flex items-start gap-3 text-[#0e5630]"
            >
              <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-base font-bold">
                  Cash sale recorded — code{' '}
                  <span className="ltr-isolate tracking-wider">
                    {lastSale.ticket.code}
                  </span>{' '}
                  (admitted at {lastSale.ticket.usedAt})
                </p>
                <p className="text-sm">
                  {lastSale.ticket.visitorCount}{' '}
                  {lastSale.ticket.visitorCount === 1 ? 'visitor' : 'visitors'} · EGP{' '}
                  {lastSale.ticket.totalEgp} · Entry {lastSale.ticket.time} ·{' '}
                  {lastSale.remainingPlaces} places left
                </p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-[#e8604a] bg-[#fef2f0] px-4 py-3 text-base text-[#8f2616] flex items-start gap-2.5"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleCashSubmit} className="space-y-6">
            <fieldset className="space-y-2.5">
              <legend className="text-base font-semibold text-[#10282c]">
                Today&apos;s entry time
              </legend>
              {loading && !today ? (
                <div className="grid grid-cols-3 gap-2">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="h-[64px] rounded-xl border border-neutral-200 bg-neutral-100 animate-pulse"
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {today?.slots.map((slot) => {
                    const isFull = slot.freePlaces <= 0;
                    const active = !isFull && slot.time === selectedTime;
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={isFull}
                        onClick={() => setSelectedTime(slot.time)}
                        aria-pressed={active}
                        className={`min-h-[64px] px-2 py-2.5 rounded-xl border text-center transition-colors flex flex-col items-center justify-center gap-0.5 ${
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
                          {isFull ? 'Full' : `${slot.freePlaces} left`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </fieldset>

            <section className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold text-[#10282c]">
                  Visitors at the door
                </h2>
                <span className="text-sm text-neutral-600">Sample prices</span>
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
                          Ticket type
                        </span>
                        <select
                          value={visitor.type}
                          onChange={(e) =>
                            updateVisitor(idx, {
                              type: e.target.value as TicketType,
                            })
                          }
                          className="w-full min-h-[44px] rounded-lg border border-neutral-300 bg-white px-3 text-base text-[#10282c]"
                        >
                          <option value="adult">Adult, EGP 20</option>
                          <option value="student">Student, EGP 10</option>
                        </select>
                      </label>

                      <label className="block space-y-1">
                        <span className="block text-sm font-medium text-neutral-700">
                          Age group
                        </span>
                        <select
                          value={visitor.ageGroup}
                          onChange={(e) =>
                            updateVisitor(idx, {
                              ageGroup: e.target.value as AgeGroup,
                            })
                          }
                          className="w-full min-h-[44px] rounded-lg border border-neutral-300 bg-white px-3 text-base text-[#10282c]"
                        >
                          <option value="" disabled>
                            Choose an age group
                          </option>
                          <option value="under30">Under 30</option>
                          <option value="30to59">30 to 59</option>
                          <option value="60plus">60 or over</option>
                          <option value="notSaid">Prefer not to say</option>
                        </select>
                      </label>
                    </div>

                    {visitors.length > 1 && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => removeVisitor(idx)}
                          className="min-h-[44px] px-3 rounded-lg text-sm font-medium text-[#b9321f] hover:bg-[#fef2f0] inline-flex items-center gap-1.5"
                        >
                          <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Remove visitor</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {visitors.length < MAX_VISITORS_PER_BOOKING && (
                <button
                  type="button"
                  onClick={addVisitor}
                  className="w-full min-h-[44px] rounded-xl border border-dashed border-[#0d6b76] px-4 py-2 text-base font-medium text-[#0d6b76] hover:bg-[#eef6f7] inline-flex items-center justify-center gap-2"
                >
                  <Plus className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Add a visitor</span>
                </button>
              )}
            </section>

            <div className="pt-2 border-t border-neutral-200 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-base font-semibold text-[#10282c]">Cash total</span>
                <span className="text-2xl font-bold text-[#10282c] tabular-nums">
                  EGP {previewTotal}
                </span>
              </div>
              <p className="text-sm text-neutral-600">
                Door tickets are saved as used immediately for entry.
              </p>
              <button
                type="submit"
                disabled={submitting || !selectedTime}
                className="w-full min-h-[50px] rounded-xl bg-[#0d6b76] px-5 py-3 text-base font-semibold text-white hover:bg-[#09525b] disabled:bg-neutral-300 disabled:text-neutral-600 transition-colors"
              >
                {submitting ? 'Recording…' : 'Record cash sale'}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div role="tabpanel" className="space-y-5">
          <form onSubmit={handleShopLookupSubmit} className="space-y-3">
            <label
              htmlFor="desk-shop-code"
              className="block text-base font-semibold text-[#10282c]"
            >
              Enter shop order code (S-XXXXXX)
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                id="desk-shop-code"
                type="text"
                dir="ltr"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                value={shopCodeInput}
                onChange={(e) => setShopCodeInput(e.target.value)}
                placeholder="e.g. S-ASLAWS"
                className="flex-1 min-h-[52px] rounded-xl border-2 border-neutral-300 bg-white px-4 text-2xl font-bold uppercase tracking-[0.14em] text-[#10282c] ltr-isolate"
              />
              <button
                type="submit"
                disabled={shopLookingUp || !shopCodeInput.trim()}
                className="min-h-[52px] px-6 rounded-xl bg-[#0d6b76] text-base font-semibold text-white hover:bg-[#09525b] disabled:bg-neutral-300 disabled:text-neutral-600 inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
              >
                <Search className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{shopLookingUp ? 'Checking…' : 'Find order'}</span>
              </button>
            </div>
          </form>

          {/* Optional camera QR scanner */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              {!cameraOpen ? (
                <button
                  type="button"
                  onClick={() => void startShopCamera()}
                  className="min-h-[44px] px-4 rounded-xl border border-[#0d6b76] text-base font-medium text-[#0d6b76] hover:bg-[#eef6f7] inline-flex items-center gap-2 transition-colors"
                >
                  <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Scan order QR with camera</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="min-h-[44px] px-4 rounded-xl border border-[#e8604a] text-base font-medium text-[#8f2616] hover:bg-[#fef2f0] inline-flex items-center gap-2 transition-colors"
                >
                  <CameraOff className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Stop camera</span>
                </button>
              )}
            </div>

            {cameraError && (
              <p role="alert" className="text-sm text-[#8f2616]">
                {cameraError}
              </p>
            )}

            {cameraOpen && (
              <div className="relative rounded-2xl overflow-hidden border border-neutral-300 bg-black max-w-md">
                <video ref={videoRef} className="w-full h-auto block" muted playsInline />
                <canvas ref={canvasRef} className="hidden" />
              </div>
            )}
          </div>

          {handOverNotice && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl border border-[#147a44] bg-[#eef8f2] p-4 flex items-start gap-3 text-[#0e5630]"
            >
              <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-base font-bold">{handOverNotice}</p>
            </div>
          )}

          {shopError && (
            <div
              role="alert"
              className="rounded-xl border border-[#e8604a] bg-[#fef2f0] px-4 py-3 text-base text-[#8f2616] flex items-start gap-2.5"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{shopError}</span>
            </div>
          )}

          {shopLookup && (
            <section className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4">
              {shopLookup.outcome === 'is_ticket' ? (
                <div
                  role="alert"
                  className="rounded-xl border border-[#b45309]/40 bg-[#fffbeb] p-4 text-[#92400e] flex items-start gap-3"
                >
                  <Ticket className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="text-base font-bold">This is a museum entry ticket</p>
                    <p className="text-sm">
                      {shopLookup.message ??
                        'This is a museum entry ticket, not a shop order. Please check it at the gate.'}
                    </p>
                  </div>
                </div>
              ) : shopLookup.outcome === 'invalid_code' ||
                shopLookup.outcome === 'not_found' ? (
                <div
                  role="alert"
                  className="rounded-xl border border-[#e8604a] bg-[#fef2f0] p-4 text-[#8f2616] flex items-start gap-3"
                >
                  <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="text-base font-bold">Order not valid</p>
                    <p className="text-sm">
                      {shopLookup.message ?? 'This shop order code was not found.'}
                    </p>
                  </div>
                </div>
              ) : shopLookup.order ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-3">
                    <div>
                      <p className="text-sm text-neutral-600">Shop order code</p>
                      <p className="text-2xl font-bold tracking-wider text-[#10282c] ltr-isolate">
                        {shopLookup.order.code}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-neutral-600">Collection day</p>
                      <p className="text-base font-semibold text-[#10282c] tabular-nums ltr-isolate">
                        {shopLookup.order.collectionDate}
                      </p>
                    </div>
                  </div>

                  <ul className="divide-y divide-neutral-100 text-base">
                    {shopLookup.order.items.map((line) => (
                      <li
                        key={line.itemId}
                        className="py-2 flex items-center justify-between gap-2"
                      >
                        <span className="font-medium text-[#10282c]">
                          {line.name.en} × {line.quantity}
                        </span>
                        <span className="font-semibold tabular-nums">
                          EGP {line.lineTotalEgp}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex items-baseline justify-between gap-2 border-t border-neutral-200 pt-3">
                    <span className="text-base font-semibold text-[#10282c]">Total paid</span>
                    <span className="text-xl font-bold text-[#0d6b76] tabular-nums">
                      EGP {shopLookup.order.totalEgp}
                    </span>
                  </div>

                  {shopLookup.outcome === 'already_handed_over' ? (
                    <div
                      role="alert"
                      className="rounded-xl border border-[#e8604a] bg-[#fef2f0] p-4 text-[#8f2616] space-y-1"
                    >
                      <p className="text-base font-bold">Already handed over</p>
                      <p className="text-sm">
                        Handed over at {shopLookup.order.handedOverAt ?? 'earlier'}. Do not
                        hand over a second time.
                      </p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={handingOver}
                      onClick={() => void handleHandOver()}
                      className="w-full min-h-[52px] rounded-xl bg-[#147a44] px-5 py-3 text-base font-bold text-white hover:bg-[#0f6236] disabled:opacity-60 inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{handingOver ? 'Saving…' : 'Handed over'}</span>
                    </button>
                  )}
                </>
              ) : null}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
