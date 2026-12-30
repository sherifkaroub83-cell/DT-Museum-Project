import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  CalendarX,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Search,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import type { GateCheckResponse } from '../../shared/types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';
import { useVisibleInterval } from '../lib/useVisibleInterval.ts';

interface GatePanelProps {
  embedded?: boolean;
  prefillCode?: string;
  onAfterCheck?: () => void;
}

export function GatePanel({
  embedded = false,
  prefillCode,
  onAfterCheck,
}: GatePanelProps) {
  const { getIdToken } = useAuth();
  const [codeInput, setCodeInput] = useState('');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<GateCheckResponse | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [todayClock, setTodayClock] = useState<{ date: string; time: string } | null>(
    null,
  );

  // Camera scanning state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const nextButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (prefillCode) {
      setCodeInput(prefillCode);
    }
  }, [prefillCode]);

  const refreshClock = useCallback(async () => {
    try {
      const token = await getIdToken();
      if (!token) return;
      const data = await api.getDeskSlots(token);
      setTodayClock({ date: data.cairoToday, time: data.cairoNowTime });
    } catch {
      // Non-critical status refresh
    }
  }, [getIdToken]);

  useEffect(() => {
    void refreshClock();
  }, [refreshClock]);

  useVisibleInterval(() => {
    void refreshClock();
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

  const performCheck = useCallback(
    async (rawCode: string) => {
      const trimmed = rawCode.trim();
      if (!trimmed) return;
      setChecking(true);
      setApiError(null);
      try {
        const token = await getIdToken();
        if (!token) {
          setApiError('Please sign in again.');
          return;
        }
        const res = await api.checkGateTicket(token, trimmed);
        setResult(res);
        setCodeInput('');
        void refreshClock();
        onAfterCheck?.();
      } catch (err) {
        setApiError(err instanceof Error ? err.message : 'Unable to check ticket.');
      } finally {
        setChecking(false);
      }
    },
    [getIdToken, onAfterCheck, refreshClock],
  );

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera access is not available in this browser. Type the code instead.');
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
                setCodeInput(qr.data);
                void performCheck(qr.data);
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
        'Camera permission was denied or blocked in this window. Type the 6-character code below.',
      );
      stopCamera();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performCheck(codeInput);
  };

  const clearResult = useCallback(() => {
    setResult(null);
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!result) return;
    nextButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        clearResult();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [result, clearResult]);

  const renderResultContent = (res: GateCheckResponse) => {
    const isValid = res.outcome === 'valid';
    const isShopOrder = res.outcome === 'shop_order';
    const bgClass = isValid
      ? 'bg-[#147a44] text-white'
      : isShopOrder
        ? 'bg-[#b45309] text-white'
        : 'bg-[#b92b27] text-white';

    let icon = <CheckCircle2 className="w-16 h-16 mx-auto" aria-hidden="true" />;
    let headline = '';
    let subline = '';
    let extraNote: string | null = null;

    if (res.outcome === 'valid') {
      const n = res.visitorCount ?? 1;
      headline = `Let in ${n} ${n === 1 ? 'visitor' : 'visitors'}`;
      subline = res.eventTitle
        ? `Event: ${res.eventTitle} · ${res.time} (${res.date})`
        : `Booked entry time: ${res.time} (${res.date})`;
      if (res.differentHourToday) {
        extraNote = `Different entry hour today — booked for ${res.time} (Cairo time now ${res.currentCairoTime}). Entry allowed.`;
      }
    } else if (res.outcome === 'shop_order') {
      icon = <ShoppingBag className="w-16 h-16 mx-auto" aria-hidden="true" />;
      headline = 'Shop order';
      subline = 'This is a shop order. Please go to the ticket desk.';
    } else if (res.outcome === 'already_used') {
      icon = <XCircle className="w-16 h-16 mx-auto" aria-hidden="true" />;
      headline = 'Already used';
      subline = res.eventTitle
        ? `${res.eventTitle} (${res.time}) — first scanned at ${res.usedAt ?? 'earlier'}`
        : `First scanned at ${res.usedAt ?? 'earlier'}`;
    } else if (res.outcome === 'wrong_day') {
      icon = <CalendarX className="w-16 h-16 mx-auto" aria-hidden="true" />;
      headline = 'Wrong day';
      subline = res.eventTitle
        ? `${res.eventTitle} is on ${res.date} at ${res.time} (today in Cairo is ${res.cairoToday})`
        : `Valid date is ${res.date} at ${res.time} (today in Cairo is ${res.cairoToday})`;
    } else if (res.outcome === 'invalid_check_char') {
      icon = <AlertTriangle className="w-16 h-16 mx-auto" aria-hidden="true" />;
      headline = 'Not valid';
      subline = 'Check character does not match — code appears to be typed wrongly.';
    } else {
      icon = <AlertTriangle className="w-16 h-16 mx-auto" aria-hidden="true" />;
      headline = 'Not valid';
      subline = 'This ticket code does not exist.';
    }

    return (
      <div
        role="status"
        aria-live="assertive"
        data-dark-surface="true"
        className={`${bgClass} ${
          embedded
            ? 'rounded-2xl p-6 text-center space-y-4'
            : 'fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center'
        }`}
      >
        <div className="max-w-lg w-full space-y-4">
          {icon}
          <p className="text-lg font-semibold tracking-[0.2em] opacity-90 ltr-isolate">
            {res.normalizedCode || '—'}
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold leading-tight">{headline}</h2>
          <p className="text-xl font-medium opacity-95">{subline}</p>
          {extraNote && (
            <div className="rounded-xl bg-black/20 px-4 py-3 text-base font-medium flex items-center justify-center gap-2">
              <Clock className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{extraNote}</span>
            </div>
          )}
          <div className="pt-4">
            <button
              ref={nextButtonRef}
              type="button"
              onClick={clearResult}
              className="min-h-[52px] px-8 rounded-xl bg-white text-[#10282c] text-base font-bold hover:bg-neutral-100 transition-colors"
            >
              Check next ticket
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold text-[#10282c]">Gate ticket check</h1>
        {todayClock && (
          <p className="text-sm text-neutral-600 tabular-nums ltr-isolate">
            Cairo: {todayClock.date} · {todayClock.time}
          </p>
        )}
      </div>

      {/* Full-screen or inline result */}
      {result && renderResultContent(result)}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <label
            htmlFor={embedded ? 'demo-gate-code' : 'gate-code'}
            className="block text-base font-semibold text-[#10282c]"
          >
            Enter 6-character ticket code
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              ref={inputRef}
              id={embedded ? 'demo-gate-code' : 'gate-code'}
              type="text"
              dir="ltr"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="e.g. ASLAWS"
              className="flex-1 min-h-[52px] rounded-xl border-2 border-neutral-300 bg-white px-4 text-2xl font-bold uppercase tracking-[0.18em] text-[#10282c] ltr-isolate"
            />
            <button
              type="submit"
              disabled={checking || !codeInput.trim()}
              className="min-h-[52px] px-6 rounded-xl bg-[#0d6b76] text-base font-semibold text-white hover:bg-[#09525b] disabled:bg-neutral-300 disabled:text-neutral-600 inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
            >
              <Search className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{checking ? 'Checking…' : 'Check ticket'}</span>
            </button>
          </div>
          <p className="text-sm text-neutral-600">
            Spaces and upper/lower case are ignored automatically.
          </p>
        </div>
      </form>

      {apiError && (
        <div
          role="alert"
          className="rounded-xl border border-[#e8604a] bg-[#fef2f0] px-4 py-3 text-base text-[#8f2616]"
        >
          {apiError}
        </div>
      )}

      {/* Optional camera QR scanner */}
      <div className="pt-2 border-t border-neutral-200 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          {!cameraOpen ? (
            <button
              type="button"
              onClick={() => void startCamera()}
              className="min-h-[44px] px-4 rounded-xl border border-[#0d6b76] text-base font-medium text-[#0d6b76] hover:bg-[#eef6f7] inline-flex items-center gap-2 transition-colors"
            >
              <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Scan QR with camera</span>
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
    </div>
  );
}
