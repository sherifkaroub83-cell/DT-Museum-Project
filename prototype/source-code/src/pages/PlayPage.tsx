import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  Award,
  Camera,
  CameraOff,
  Check,
  CheckCircle2,
  Compass,
  Download,
  Footprints,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Share2,
  Sparkles,
  Users,
} from 'lucide-react';
import { ARTWORKS, type ArtworkItem } from '../../shared/catalog.ts';
import { GROUP_NAMES } from '../../shared/eventsAndGroups.ts';
import type { PublicHuntState } from '../../shared/types.ts';
import { MobileBottomBar } from '../components/MobileBottomBar.tsx';
import { VisitorHeader } from '../components/VisitorHeader.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { api } from '../lib/api.ts';
import { downloadArtworkWallpaper } from '../lib/wallpaper.ts';

const ACTIVE_HUNT_TOKEN_KEY = 'museum_active_hunt_token';

function readSavedHuntToken(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_HUNT_TOKEN_KEY);
  } catch {
    return null;
  }
}

function saveHuntToken(token: string | null) {
  try {
    if (token) {
      window.localStorage.setItem(ACTIVE_HUNT_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(ACTIVE_HUNT_TOKEN_KEY);
    }
  } catch {
    // Ignore storage failures
  }
}

export function PlayPage({
  initialState,
}: {
  initialState?: PublicHuntState | null;
} = {}) {
  const { lang, t, isRtl } = useLanguage();

  const hasInitialProp = initialState !== undefined;
  const [loading, setLoading] = useState(!hasInitialProp);
  const [gameState, setGameState] = useState<PublicHuntState | null>(
    hasInitialProp ? initialState : null,
  );
  const [demoModeOn, setDemoModeOn] = useState(
    Boolean(initialState?.demoModeActive),
  );

  // Setup state
  const [playersCount, setPlayersCount] = useState<number>(2);
  const [selectedTeamId, setSelectedTeamId] = useState<string>(GROUP_NAMES[0].id);
  const [starting, setStarting] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  // Find / code scanning state
  const [codeInput, setCodeInput] = useState('');
  const [submittingCode, setSubmittingCode] = useState(false);
  const [codeMessage, setCodeMessage] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  // Question / advance state
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [advancing, setAdvancing] = useState(false);

  // End screen state
  const [copiedShare, setCopiedShare] = useState(false);
  const [selectedWallpaperId, setSelectedWallpaperId] = useState<string>(ARTWORKS[0].id);
  const [downloadingWallpaper, setDownloadingWallpaper] = useState(false);
  const [wallpaperNotice, setWallpaperNotice] = useState<string | null>(null);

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

  // Resume saved game (or URL ?token=...) on mount
  useEffect(() => {
    if (hasInitialProp) return;
    let active = true;
    const init = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams(window.location.search);
        const queryToken = params.get('token');
        const tokenToLoad = queryToken || readSavedHuntToken();

        if (tokenToLoad) {
          try {
            const loaded = await api.getHuntGame(tokenToLoad);
            if (!active) return;
            saveHuntToken(loaded.token);
            setGameState(loaded);
            setDemoModeOn(loaded.demoModeActive);
            return;
          } catch {
            saveHuntToken(null);
          }
        }

        const cfg = await api.getHuntConfig();
        if (!active) return;
        setDemoModeOn(cfg.demoMode);
      } catch {
        // Keep defaults
      } finally {
        if (active) setLoading(false);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [hasInitialProp]);

  const handleStartGame = async () => {
    setStarting(true);
    setSetupError(null);
    setCodeMessage(null);
    try {
      const started = await api.startHuntGame({
        teamNameId: selectedTeamId,
        playersCount,
      });
      saveHuntToken(started.token);
      setGameState(started);
      setDemoModeOn(started.demoModeActive);
    } catch (err) {
      setSetupError(
        err instanceof Error
          ? err.message
          : lang === 'ar'
            ? 'تعذّر بدء اللعبة.'
            : 'Could not start game.',
      );
    } finally {
      setStarting(false);
    }
  };

  const submitCodeValue = useCallback(
    async (rawCode?: string, demoSkip?: boolean) => {
      if (!gameState) return;
      setSubmittingCode(true);
      setCodeMessage(null);
      try {
        const res = await api.submitHuntCode(gameState.token, {
          code: rawCode,
          demoSkip,
        });
        setGameState(res.state);
        setDemoModeOn(res.state.demoModeActive);
        if (res.matched) {
          setCodeInput('');
          stopCamera();
        } else if (res.wrongArtwork) {
          setCodeMessage(t.wrongArtworkCode);
        } else {
          setCodeMessage(t.codeNotFound);
        }
      } catch (err) {
        setCodeMessage(err instanceof Error ? err.message : t.codeNotFound);
      } finally {
        setSubmittingCode(false);
      }
    },
    [gameState, stopCamera, t.codeNotFound, t.wrongArtworkCode],
  );

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        lang === 'ar'
          ? 'الكاميرا غير متاحة في هذا المتصفح. اكتب الرمز بدلًا من ذلك.'
          : 'Camera is not available in this browser. Type the code instead.',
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
                setCodeInput(qr.data);
                void submitCodeValue(qr.data, false);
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
        lang === 'ar'
          ? 'تعذّر فتح الكاميرا. اكتب الرمز الموجود بجانب العمل الفني.'
          : 'Could not open camera. Type the code beside the artwork instead.',
      );
      stopCamera();
    }
  };

  const handleAnswer = async (optionIndex: number) => {
    if (!gameState || submittingAnswer) return;
    setSubmittingAnswer(true);
    try {
      const res = await api.submitHuntAnswer(gameState.token, optionIndex);
      setGameState(res.state);
    } catch {
      // Keep current state
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const handleNextStop = async () => {
    if (!gameState || advancing) return;
    setAdvancing(true);
    setCodeMessage(null);
    setCodeInput('');
    try {
      const next = await api.advanceHuntStop(gameState.token);
      setGameState(next);
      setDemoModeOn(next.demoModeActive);
    } finally {
      setAdvancing(false);
    }
  };

  const handlePlayAgain = () => {
    stopCamera();
    saveHuntToken(null);
    setGameState(null);
    setCodeInput('');
    setCodeMessage(null);
    setWallpaperNotice(null);
  };

  const handleShareBadge = async () => {
    if (!gameState) return;
    const playUrl = `${window.location.origin}/play`;
    const shareText =
      lang === 'ar'
        ? `${gameState.teamName.ar} — ${t.artHunt}: ${gameState.score}/${gameState.totalStops}`
        : `${gameState.teamName.en} — ${t.artHunt}: ${gameState.score}/${gameState.totalStops}`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: t.artHunt,
          text: shareText,
          url: playUrl,
        });
        return;
      } catch {
        // Fall back to clipboard
      }
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(`${shareText} — ${playUrl}`);
      }
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2600);
    } catch {
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2600);
    }
  };

  const handleDownloadWallpaper = async () => {
    const artwork: ArtworkItem | undefined = ARTWORKS.find((a) => a.id === selectedWallpaperId);
    if (!artwork || downloadingWallpaper) return;
    setDownloadingWallpaper(true);
    setWallpaperNotice(null);
    try {
      await downloadArtworkWallpaper(artwork, lang);
      setWallpaperNotice(t.wallpaperReady);
    } catch (err) {
      setWallpaperNotice(
        err instanceof Error
          ? err.message
          : lang === 'ar'
            ? 'تعذّر إنشاء الخلفية.'
            : 'Could not create wallpaper.',
      );
    } finally {
      setDownloadingWallpaper(false);
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={lang}
      className="min-h-screen bg-white text-[#10282c] flex flex-col pb-20 lg:pb-0"
    >
      <VisitorHeader maxWidthClass="max-w-lg" />
      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-6 space-y-6">
        {loading ? (
          <div className="rounded-2xl border border-neutral-200 bg-white p-8 text-center text-base text-neutral-600">
            {t.pleaseWait}
          </div>
        ) : !gameState ? (
          /* SETUP SCREEN */
          <section className="space-y-6">
            <div className="rounded-2xl border border-neutral-200 bg-[#eef6f7] p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2 text-[#0d6b76]">
                <Compass className="w-6 h-6 shrink-0" aria-hidden="true" />
                <h1 className="text-2xl sm:text-3xl font-bold text-[#10282c]">
                  {t.artHunt}
                </h1>
              </div>
              <p className="text-base text-neutral-700 leading-relaxed">
                {t.huntIntroDesc}
              </p>
              <div className="rounded-xl bg-white border border-[#0d6b76]/25 px-4 py-3 flex items-start gap-2.5 text-base font-medium text-[#10282c]">
                <Footprints className="w-5 h-5 text-[#0d6b76] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{t.walkDoNotRun}</span>
              </div>
            </div>

            {/* Player count 1..4 */}
            <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#10282c]">
                <Users className="w-5 h-5 text-[#0d6b76] shrink-0" aria-hidden="true" />
                <h2 className="text-lg font-bold">{t.howManyPlayers}</h2>
              </div>
              <div className="grid grid-cols-4 gap-2.5" role="radiogroup" aria-label={t.howManyPlayers}>
                {[1, 2, 3, 4].map((num) => {
                  const active = playersCount === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setPlayersCount(num)}
                      className={`min-h-[52px] rounded-xl border-2 text-lg font-bold transition-colors ${
                        active
                          ? 'border-[#0d6b76] bg-[#0d6b76] text-white'
                          : 'border-neutral-300 bg-white text-[#10282c] hover:border-[#0d6b76] hover:bg-[#eef6f7]'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ready team name (same 8 names as group invitations) */}
            <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-3">
              <h2 className="text-lg font-bold text-[#10282c]">{t.chooseTeamName}</h2>
              <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label={t.chooseTeamName}>
                {GROUP_NAMES.map((gn) => {
                  const active = selectedTeamId === gn.id;
                  return (
                    <button
                      key={gn.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setSelectedTeamId(gn.id)}
                      className={`min-h-[48px] px-3 py-2 rounded-xl border-2 text-base font-semibold transition-colors ${
                        active
                          ? 'border-[#0d6b76] bg-[#0d6b76] text-white'
                          : 'border-neutral-300 bg-white text-[#10282c] hover:border-[#0d6b76] hover:bg-[#eef6f7]'
                      }`}
                    >
                      {gn[lang]}
                    </button>
                  );
                })}
              </div>
            </div>

            {setupError && (
              <div
                role="alert"
                className="rounded-xl border border-[#e8604a] bg-[#fef2f0] px-4 py-3 text-base text-[#8f2616]"
              >
                {setupError}
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleStartGame()}
              disabled={starting}
              className="w-full min-h-[54px] px-6 rounded-xl bg-[#0d6b76] text-lg font-bold text-white hover:bg-[#09525b] disabled:bg-neutral-300 transition-colors"
            >
              {starting ? t.pleaseWait : t.start}
            </button>

            {demoModeOn && (
              <p className="text-sm text-center text-neutral-600">
                {lang === 'ar'
                  ? 'الوضع التجريبي للفصل الدراسي مفعّل.'
                  : 'Classroom demo mode is on.'}
              </p>
            )}
          </section>
        ) : gameState.finished ? (
          /* FINISHED SCREEN: BADGE + SHARE + 1080x1920 PHONE WALLPAPER */
          <section className="space-y-6">
            <div className="rounded-2xl border-2 border-[#0d6b76] bg-[#eef6f7] p-6 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-[#0d6b76] text-white flex items-center justify-center">
                <Award className="w-9 h-9" aria-hidden="true" />
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-[#10282c]">
                {t.finishedHunt}
              </h1>

              {/* Digital Badge */}
              <div className="rounded-2xl bg-white border border-[#0d6b76]/30 p-5 max-w-sm mx-auto space-y-2 shadow-sm">
                <p className="text-sm font-semibold uppercase tracking-wide text-[#0d6b76]">
                  {t.artHunt}
                </p>
                <p className="text-2xl font-bold text-[#10282c]">
                  {gameState.teamName[lang]}
                </p>
                <p className="text-xl font-bold text-[#0d6b76] tabular-nums">
                  {t.scoreLabel}: {gameState.score} / {gameState.totalStops}
                </p>
                <p className="text-xs text-neutral-500 pt-1">
                  {t.badgeNoMoneyValue}
                </p>
              </div>

              <div className="flex flex-wrap justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => void handleShareBadge()}
                  className="min-h-[48px] px-5 rounded-xl bg-[#0d6b76] text-base font-semibold text-white hover:bg-[#09525b] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {copiedShare ? (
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
                <button
                  type="button"
                  onClick={handlePlayAgain}
                  className="min-h-[48px] px-5 rounded-xl border-2 border-[#0d6b76] bg-white text-base font-semibold text-[#0d6b76] hover:bg-[#eef6f7] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.playAgain}</span>
                </button>
              </div>
            </div>

            {/* Free Phone Wallpaper (1080 x 1920 PNG made in browser) */}
            <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-4">
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-[#10282c] flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#e8604a] shrink-0" aria-hidden="true" />
                  <span>{t.getWallpaper}</span>
                </h2>
                <p className="text-sm text-neutral-600">{t.chooseWallpaperArt}</p>
              </div>

              <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label={t.chooseWallpaperArt}>
                {ARTWORKS.map((art) => {
                  const selected = selectedWallpaperId === art.id;
                  return (
                    <button
                      key={art.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setSelectedWallpaperId(art.id);
                        setWallpaperNotice(null);
                      }}
                      className={`rounded-xl overflow-hidden border-2 text-start transition-colors ${
                        selected
                          ? 'border-[#0d6b76] ring-2 ring-[#0d6b76]/30'
                          : 'border-neutral-200 hover:border-[#0d6b76]'
                      }`}
                    >
                      <div className="aspect-[4/3] bg-neutral-100">
                        <img
                          src={art.imageUrl}
                          alt={art.altText[lang]}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <p className="p-2 text-xs font-semibold text-[#10282c] truncate">
                        {art.title[lang]}
                      </p>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => void handleDownloadWallpaper()}
                disabled={downloadingWallpaper}
                className="w-full min-h-[52px] px-5 rounded-xl bg-[#0d6b76] text-base font-bold text-white hover:bg-[#09525b] disabled:bg-neutral-300 inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>
                  {downloadingWallpaper ? t.pleaseWait : t.downloadWallpaper}
                </span>
              </button>

              {wallpaperNotice && (
                <p role="status" className="text-sm font-semibold text-[#0d6b76] text-center">
                  {wallpaperNotice}
                </p>
              )}
            </div>
          </section>
        ) : gameState.currentStop ? (
          /* ACTIVE STOP LOOP: FIND -> QUESTION -> FACT */
          <section className="space-y-5">
            {/* Header strip (team + progress, no timer, no ranking) */}
            <div className="rounded-2xl border border-neutral-200 bg-[#eef6f7] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#0d6b76]">
                    {gameState.teamName[lang]}
                  </p>
                  <h1 className="text-xl font-bold text-[#10282c]">
                    {t.stopProgress} {gameState.currentStop.stepNumber} {t.ofTotal}{' '}
                    {gameState.currentStop.totalStops}
                  </h1>
                </div>
                <p className="text-sm font-bold text-[#10282c] bg-white border border-neutral-200 rounded-xl px-3 py-1.5 tabular-nums">
                  {t.scoreLabel}: {gameState.score} / {gameState.totalStops}
                </p>
              </div>

              {/* Progress bar (6 stops) */}
              <div
                className="grid grid-cols-6 gap-1.5"
                aria-label={`${t.stopProgress} ${gameState.currentStop.stepNumber} ${t.ofTotal} ${gameState.currentStop.totalStops}`}
              >
                {Array.from({ length: gameState.totalStops }).map((_, idx) => {
                  const completed = idx < gameState.currentStop!.stepNumber - 1;
                  const current = idx === gameState.currentStop!.stepNumber - 1;
                  return (
                    <div
                      key={idx}
                      className={`h-2 rounded-full ${
                        completed
                          ? 'bg-[#0d6b76]'
                          : current
                            ? 'bg-[#e8604a]'
                            : 'bg-neutral-300'
                      }`}
                    />
                  );
                })}
              </div>

              <p className="text-xs text-neutral-700 flex items-center gap-1.5">
                <Footprints className="w-4 h-4 text-[#0d6b76] shrink-0" aria-hidden="true" />
                <span>{t.walkDoNotRun}</span>
              </p>
            </div>

            {/* PHASE 1: FIND THE ARTWORK */}
            {gameState.currentStop.phase === 'find' && (
              <div className="rounded-2xl border border-neutral-200 bg-white p-5 space-y-5">
                <div className="rounded-xl bg-[#eef6f7] border border-[#0d6b76]/20 p-4 space-y-1.5">
                  <p className="text-sm font-semibold uppercase tracking-wide text-[#0d6b76]">
                    {t.artHunt}
                  </p>
                  <p className="text-xl font-bold text-[#10282c] leading-relaxed">
                    {gameState.currentStop.clue[lang]}
                  </p>
                </div>

                {gameState.demoModeActive ? (
                  <div className="space-y-3">
                    <button
                      type="button"
                      disabled={submittingCode}
                      onClick={() => void submitCodeValue(undefined, true)}
                      className="w-full min-h-[54px] px-5 rounded-xl bg-[#0d6b76] text-base font-bold text-white hover:bg-[#09525b] disabled:bg-neutral-300 transition-colors"
                    >
                      {submittingCode ? t.pleaseWait : t.demoFoundIt}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void submitCodeValue(codeInput, false);
                      }}
                      className="space-y-3"
                    >
                      <label
                        htmlFor="hunt-wall-code"
                        className="block text-base font-semibold text-[#10282c]"
                      >
                        {t.scanOrTypeCode}
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <input
                          id="hunt-wall-code"
                          type="text"
                          dir="ltr"
                          autoCapitalize="characters"
                          autoComplete="off"
                          spellCheck={false}
                          value={codeInput}
                          onChange={(e) => setCodeInput(e.target.value)}
                          placeholder="ABC123"
                          className="flex-1 min-h-[52px] rounded-xl border-2 border-neutral-300 bg-white px-4 text-xl font-bold uppercase tracking-[0.18em] text-[#10282c] ltr-isolate"
                        />
                        <button
                          type="submit"
                          disabled={submittingCode || !codeInput.trim()}
                          className="min-h-[52px] px-6 rounded-xl bg-[#0d6b76] text-base font-bold text-white hover:bg-[#09525b] disabled:bg-neutral-300 disabled:text-neutral-600 transition-colors"
                        >
                          {submittingCode ? t.pleaseWait : t.checkCode}
                        </button>
                      </div>
                    </form>

                    {codeMessage && (
                      <div
                        role="alert"
                        className="rounded-xl border border-[#e8604a] bg-[#fef2f0] px-4 py-3 text-base font-medium text-[#8f2616]"
                      >
                        {codeMessage}
                      </div>
                    )}

                    {/* Optional QR camera scanner */}
                    <div className="pt-2 border-t border-neutral-200 space-y-3">
                      {!cameraOpen ? (
                        <button
                          type="button"
                          onClick={() => void startCamera()}
                          className="min-h-[46px] px-4 rounded-xl border border-[#0d6b76] text-base font-semibold text-[#0d6b76] hover:bg-[#eef6f7] inline-flex items-center gap-2 transition-colors"
                        >
                          <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
                          <span>{t.scanWithCamera}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={stopCamera}
                          className="min-h-[46px] px-4 rounded-xl border border-[#e8604a] text-base font-semibold text-[#8f2616] hover:bg-[#fef2f0] inline-flex items-center gap-2 transition-colors"
                        >
                          <CameraOff className="w-5 h-5 shrink-0" aria-hidden="true" />
                          <span>{t.stopCamera}</span>
                        </button>
                      )}

                      {cameraError && (
                        <p role="alert" className="text-sm text-[#8f2616]">
                          {cameraError}
                        </p>
                      )}

                      {cameraOpen && (
                        <div className="relative rounded-2xl overflow-hidden border border-neutral-300 bg-black max-w-sm">
                          <video
                            ref={videoRef}
                            className="w-full h-auto block"
                            muted
                            playsInline
                          />
                          <canvas ref={canvasRef} className="hidden" />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* PHASE 2: ANSWER THE QUESTION */}
            {gameState.currentStop.phase === 'question' && (
              <div className="rounded-2xl border border-neutral-200 bg-white overflow-hidden">
                {gameState.currentStop.artworkImageUrl && (
                  <div className="aspect-[4/3] bg-neutral-100 border-b border-neutral-200">
                    <img
                      src={gameState.currentStop.artworkImageUrl}
                      alt={
                        gameState.currentStop.artworkAltText?.[lang] ??
                        gameState.currentStop.artworkTitle?.[lang] ??
                        ''
                      }
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-5 space-y-4">
                  {gameState.currentStop.artworkTitle && (
                    <p className="text-sm font-semibold text-[#0d6b76]">
                      {gameState.currentStop.artworkTitle[lang]}
                    </p>
                  )}

                  <h2 className="text-xl font-bold text-[#10282c] flex items-start gap-2">
                    <HelpCircle
                      className="w-6 h-6 text-[#0d6b76] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{gameState.currentStop.question?.[lang]}</span>
                  </h2>

                  {gameState.currentStop.hint && (
                    <div
                      role="status"
                      className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-1 text-base text-amber-950"
                    >
                      <p className="font-bold flex items-center gap-1.5">
                        <Lightbulb className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span>{t.hint}</span>
                      </p>
                      <p>{gameState.currentStop.hint[lang]}</p>
                      <p className="text-sm font-semibold text-amber-900 pt-0.5">
                        {t.tryOnceMore}
                      </p>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {gameState.currentStop.options?.map((opt, idx) => {
                      const alreadyWrong =
                        gameState.currentStop?.lastWrongOptionIndex === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={submittingAnswer || alreadyWrong}
                          onClick={() => void handleAnswer(idx)}
                          className={`w-full min-h-[52px] px-4 py-3 rounded-xl border-2 text-start text-base font-semibold transition-colors ${
                            alreadyWrong
                              ? 'border-neutral-200 bg-neutral-100 text-neutral-400 line-through cursor-not-allowed'
                              : 'border-neutral-300 bg-white text-[#10282c] hover:border-[#0d6b76] hover:bg-[#eef6f7]'
                          }`}
                        >
                          {opt[lang]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* PHASE 3: SHORT FACT + NEXT CLUE */}
            {gameState.currentStop.phase === 'fact' && (
              <div className="rounded-2xl border border-neutral-200 bg-white overflow-hidden">
                {gameState.currentStop.artworkImageUrl && (
                  <div className="aspect-[4/3] bg-neutral-100 border-b border-neutral-200">
                    <img
                      src={gameState.currentStop.artworkImageUrl}
                      alt={
                        gameState.currentStop.artworkAltText?.[lang] ??
                        gameState.currentStop.artworkTitle?.[lang] ??
                        ''
                      }
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-5 space-y-4">
                  {gameState.currentStop.wasCorrect ? (
                    <div
                      role="status"
                      className="rounded-xl bg-[#e7f6ee] border border-[#147a44]/30 px-4 py-3 flex items-center gap-2.5 text-lg font-bold text-[#0f5b32]"
                    >
                      <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                      <span>{t.correct}</span>
                    </div>
                  ) : (
                    <div
                      role="status"
                      className="rounded-xl bg-[#eef6f7] border border-[#0d6b76]/30 px-4 py-3 space-y-1 text-[#10282c]"
                    >
                      <p className="text-sm font-semibold text-[#0d6b76]">
                        {t.theAnswerIs}
                      </p>
                      <p className="text-lg font-bold">
                        {gameState.currentStop.correctOptionText?.[lang]}
                      </p>
                    </div>
                  )}

                  <p className="text-base text-neutral-800 leading-relaxed">
                    {gameState.currentStop.fact?.[lang]}
                  </p>

                  <button
                    type="button"
                    disabled={advancing}
                    onClick={() => void handleNextStop()}
                    className="w-full min-h-[54px] px-6 rounded-xl bg-[#0d6b76] text-base font-bold text-white hover:bg-[#09525b] disabled:bg-neutral-300 transition-colors"
                  >
                    {advancing
                      ? t.pleaseWait
                      : gameState.currentStop.stepNumber < gameState.currentStop.totalStops
                        ? t.nextClue
                        : t.seeYourBadge}
                  </button>
                </div>
              </div>
            )}
          </section>
        ) : null}
      </main>
      <MobileBottomBar />
    </div>
  );
}
