import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  List,
  Map as MapIcon,
  Square,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  GALLERIES,
  getArtworksForGallery,
  type ArtworkItem,
  type GalleryId,
} from '../../shared/catalog.ts';
import type {
  Language,
  TourPublicStateResponse,
  TourRoomStats,
} from '../../shared/types.ts';
import { MobileBottomBar } from '../components/MobileBottomBar.tsx';
import { VisitorHeader } from '../components/VisitorHeader.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { api } from '../lib/api.ts';
import { getLastTicketToken } from '../lib/lastTicket.ts';
import { Link } from '../lib/router.tsx';
import {
  getCurrentRoomArtworks,
  getRoomTheme,
  moveTourByKey,
  splitStoryIntoShortLines,
  stepToNextRoom,
  stepToPreviousRoom,
  stepTourBackward,
  stepTourForward,
  type TourNavState,
} from '../lib/tourNavigation.ts';

const LOCAL_VOTES_STORAGE_KEY = 'museum_tour_votes_v1';

interface StoredLocalVotes {
  resetVersion: string;
  choices: Partial<Record<GalleryId, string>>;
}

function buildEmptyTourRooms(): Record<GalleryId, TourRoomStats> {
  const rooms = {} as Record<GalleryId, TourRoomStats>;
  for (const gallery of GALLERIES) {
    const artworks = getArtworksForGallery(gallery.id);
    const votesByArtwork: Record<string, number> = {};
    const percentsByArtwork: Record<string, number> = {};
    for (const art of artworks) {
      votesByArtwork[art.id] = 0;
      percentsByArtwork[art.id] = 0;
    }
    rooms[gallery.id] = {
      galleryId: gallery.id,
      galleryName: gallery.name,
      totalVotes: 0,
      votesByArtwork,
      percentsByArtwork,
      favouriteArtworkId: null,
      favouriteArtworkTitle: null,
      favouritePercent: 0,
    };
  }
  return rooms;
}

function readStoredLocalVotes(): StoredLocalVotes | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(LOCAL_VOTES_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredLocalVotes;
    if (!parsed || typeof parsed.resetVersion !== 'string') return null;
    return {
      resetVersion: parsed.resetVersion,
      choices: parsed.choices && typeof parsed.choices === 'object' ? parsed.choices : {},
    };
  } catch {
    return null;
  }
}

function writeStoredLocalVotes(data: StoredLocalVotes): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(LOCAL_VOTES_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors in private browsing modes
  }
}

function findVoiceForLanguage(lang: Language): SpeechSynthesisVoice | null {
  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof window.speechSynthesis?.getVoices !== 'function'
  ) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const targetPrefix = lang.toLowerCase();
  return (
    voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix)) ?? null
  );
}

export interface TourPageProps {
  initialListView?: boolean;
  initialReducedMotion?: boolean;
  initialTourState?: TourPublicStateResponse;
  initialFinished?: boolean;
}

export function TourPage({
  initialListView = false,
  initialReducedMotion,
  initialTourState,
  initialFinished = false,
}: TourPageProps = {}) {
  const { lang, t, isRtl } = useLanguage();

  const [listView, setListView] = useState(initialListView);
  const [nav, setNav] = useState<TourNavState>({
    roomIndex: 0,
    artworkIndex: 0,
    zoomedArtworkId: null,
    finished: initialFinished,
  });
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof initialReducedMotion === 'boolean') return initialReducedMotion;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });

  const [tourState, setTourState] = useState<TourPublicStateResponse>(() => {
    if (initialTourState) return initialTourState;
    return {
      resetVersion: '',
      votedRooms: [],
      rooms: buildEmptyTourRooms(),
    };
  });
  const [localChoices, setLocalChoices] = useState<Partial<Record<GalleryId, string>>>({});
  const [votingRoom, setVotingRoom] = useState<GalleryId | null>(null);

  const [availableVoice, setAvailableVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [speakingArtworkId, setSpeakingArtworkId] = useState<string | null>(null);

  const [savedTicketToken, setSavedTicketToken] = useState<string | null>(null);

  const startedRef = useRef(false);
  const finishedRef = useRef(false);
  const touchStartXRef = useRef<number | null>(null);
  const closeupCloseRef = useRef<HTMLButtonElement | null>(null);

  // Sync reduced motion preference dynamically
  useEffect(() => {
    if (typeof initialReducedMotion === 'boolean') {
      setReducedMotion(initialReducedMotion);
      return;
    }
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
    return undefined;
  }, [initialReducedMotion]);

  // Detect saved ticket for "Invite friends" button on final screen
  useEffect(() => {
    setSavedTicketToken(getLastTicketToken());
  }, []);

  // Load current totals and record tour start once per page visit
  useEffect(() => {
    if (initialTourState) return;
    let active = true;

    api
      .getTourState()
      .then((data) => {
        if (!active) return;
        setTourState(data);
        const stored = readStoredLocalVotes();
        if (stored && stored.resetVersion === data.resetVersion) {
          setLocalChoices(stored.choices);
        } else {
          setLocalChoices({});
          writeStoredLocalVotes({ resetVersion: data.resetVersion, choices: {} });
        }
      })
      .catch(() => {
        // Keep zero-vote fallback cleanly
      });

    if (!startedRef.current) {
      startedRef.current = true;
      api.recordTourStart().catch(() => {
        // Best-effort aggregate counter
      });
    }

    return () => {
      active = false;
    };
  }, [initialTourState]);

  // Record tour finish once when reaching the final screen
  useEffect(() => {
    if (nav.finished && !finishedRef.current && !initialTourState) {
      finishedRef.current = true;
      api.recordTourFinish().catch(() => {
        // Best-effort aggregate counter
      });
    }
  }, [nav.finished, initialTourState]);

  // Detect speech synthesis voice for chosen language; hide "Listen" if unavailable
  useEffect(() => {
    const updateVoice = () => {
      setAvailableVoice(findVoiceForLanguage(lang));
    };
    updateVoice();

    if (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof window.speechSynthesis.addEventListener === 'function'
    ) {
      window.speechSynthesis.addEventListener('voiceschanged', updateVoice);
      return () => {
        window.speechSynthesis.removeEventListener('voiceschanged', updateVoice);
        window.speechSynthesis.cancel();
      };
    }

    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [lang]);

  // Stop speech when switching language or closing artwork
  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingArtworkId(null);
  }, []);

  useEffect(() => {
    stopSpeaking();
  }, [lang, nav.zoomedArtworkId, listView, stopSpeaking]);

  const handleToggleListen = useCallback(
    (artwork: ArtworkItem) => {
      if (!availableVoice || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }
      if (speakingArtworkId === artwork.id) {
        stopSpeaking();
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(
        `${artwork.title[lang]}. ${artwork.story[lang]}`,
      );
      utterance.voice = availableVoice;
      utterance.lang = availableVoice.lang || (lang === 'ar' ? 'ar' : 'en');
      utterance.rate = 0.96;
      utterance.onend = () => setSpeakingArtworkId(null);
      utterance.onerror = () => setSpeakingArtworkId(null);
      setSpeakingArtworkId(artwork.id);
      window.speechSynthesis.speak(utterance);
    },
    [availableVoice, lang, speakingArtworkId, stopSpeaking],
  );

  // Global keyboard navigation when in gallery rooms mode
  useEffect(() => {
    if (listView) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (
        event.key === 'ArrowLeft' ||
        event.key === 'ArrowRight' ||
        event.key === 'Escape'
      ) {
        setNav((prev) => {
          const next = moveTourByKey(prev, event.key, isRtl);
          if (next !== prev) {
            event.preventDefault();
            if (next.zoomedArtworkId !== prev.zoomedArtworkId) {
              setZoomLevel(1);
            }
          }
          return next;
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isRtl, listView]);

  const currentGallery = GALLERIES[nav.roomIndex] ?? GALLERIES[0];
  const currentRoomArtworks = useMemo(
    () => getCurrentRoomArtworks(nav.roomIndex),
    [nav.roomIndex],
  );
  const activeArtwork = currentRoomArtworks[nav.artworkIndex] ?? currentRoomArtworks[0];
  const zoomedArtwork = useMemo(() => {
    if (!nav.zoomedArtworkId) return null;
    for (const gallery of GALLERIES) {
      const found = getArtworksForGallery(gallery.id).find(
        (a) => a.id === nav.zoomedArtworkId,
      );
      if (found) return found;
    }
    return null;
  }, [nav.zoomedArtworkId]);

  useEffect(() => {
    if (zoomedArtwork && !listView) {
      closeupCloseRef.current?.focus();
    }
  }, [zoomedArtwork, listView]);

  const roomTheme = getRoomTheme(currentGallery.id);

  const hasVotedInRoom = useCallback(
    (galleryId: GalleryId) =>
      tourState.votedRooms.includes(galleryId) || Boolean(localChoices[galleryId]),
    [tourState.votedRooms, localChoices],
  );

  const handleVoteRoom = async (galleryId: GalleryId, artworkId: string) => {
    if (hasVotedInRoom(galleryId) || votingRoom === galleryId) return;
    setVotingRoom(galleryId);
    try {
      const res = await api.voteTourRoom(galleryId, artworkId);
      setTourState((prev) => ({
        resetVersion: res.resetVersion,
        votedRooms: res.votedRooms,
        rooms: {
          ...prev.rooms,
          [galleryId]: res.room,
        },
      }));
      const nextChoices: Partial<Record<GalleryId, string>> = {
        ...localChoices,
        [galleryId]: artworkId,
      };
      setLocalChoices(nextChoices);
      writeStoredLocalVotes({
        resetVersion: res.resetVersion,
        choices: nextChoices,
      });
    } catch {
      // Keep UI responsive without throwing
    } finally {
      setVotingRoom(null);
    }
  };

  const handleTouchStart = (event: React.TouchEvent) => {
    if (event.touches.length !== 1) return;
    touchStartXRef.current = event.touches[0].clientX;
  };

  const handleTouchEnd = (event: React.TouchEvent) => {
    if (touchStartXRef.current === null || event.changedTouches.length !== 1) return;
    const dx = event.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) < 42) return;
    // Swiping left (dx < 0) advances in LTR and steps back in RTL
    const forward = isRtl ? dx > 0 : dx < 0;
    setNav((prev) => (forward ? stepTourForward(prev) : stepTourBackward(prev)));
  };

  const inviteHref = savedTicketToken
    ? `/ticket/${encodeURIComponent(savedTicketToken)}`
    : '/my-ticket';

  const motionClass = reducedMotion ? 'transition-none' : 'transition-all duration-300';
  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;
  const ForwardArrow = isRtl ? ArrowLeft : ArrowRight;

  const renderRoomPoll = (galleryId: GalleryId, compact = false) => {
    const artworks = getArtworksForGallery(galleryId);
    const roomStats = tourState.rooms[galleryId] ?? buildEmptyTourRooms()[galleryId];
    const voted = hasVotedInRoom(galleryId);
    const pickedId = localChoices[galleryId];

    return (
      <section
        aria-label={t.hangInYourRoom}
        className={`rounded-2xl border border-neutral-200 bg-white ${compact ? 'p-4' : 'p-5'} space-y-3`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-bold text-[#10282c]">{t.hangInYourRoom}</h3>
          <span className="text-xs font-medium text-neutral-600">
            {voted ? t.yourVoteSaved : t.oneVotePerRoom}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {artworks.map((art) => {
            const pct = roomStats.percentsByArtwork[art.id] ?? 0;
            const isPicked = pickedId === art.id;
            return (
              <button
                key={art.id}
                type="button"
                disabled={voted || votingRoom === galleryId}
                onClick={() => handleVoteRoom(galleryId, art.id)}
                className={`min-h-[52px] rounded-xl border px-3.5 py-2.5 text-start ${motionClass} ${
                  isPicked
                    ? 'border-[#0d6b76] bg-[#eef6f7] text-[#10282c]'
                    : voted
                      ? 'border-neutral-200 bg-neutral-50 text-[#10282c]'
                      : 'border-neutral-300 bg-white text-[#10282c] hover:border-[#0d6b76] hover:bg-[#eef6f7]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold leading-snug">
                    {art.title[lang]}
                  </span>
                  {voted && (
                    <span className="text-sm font-bold text-[#0d6b76] ltr-isolate shrink-0">
                      {pct}%
                    </span>
                  )}
                </div>
                {voted && (
                  <div className="mt-2 h-2 w-full rounded-full bg-neutral-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isPicked ? 'bg-[#0d6b76]' : 'bg-[#0d6b76]/55'} ${motionClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>
    );
  };

  const renderFinalActions = () => (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <Link
        to="/book?source=tour"
        className="min-h-[48px] rounded-xl bg-[#0d6b76] px-5 py-3 text-base font-semibold text-white hover:bg-[#09525b] inline-flex items-center justify-center text-center"
      >
        {t.bookAVisit}
      </Link>
      <Link
        to="/play"
        className="min-h-[48px] rounded-xl border-2 border-[#0d6b76] bg-white px-5 py-3 text-base font-semibold text-[#0d6b76] hover:bg-[#eef6f7] inline-flex items-center justify-center text-center"
      >
        {t.playArtHunt}
      </Link>
      <Link
        to={inviteHref}
        className="min-h-[48px] rounded-xl border border-neutral-300 bg-white px-5 py-3 text-base font-semibold text-[#10282c] hover:bg-neutral-50 inline-flex items-center justify-center text-center"
      >
        {t.inviteFriends}
      </Link>
    </div>
  );

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={lang}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      className="min-h-screen bg-white text-[#10282c] flex flex-col pb-24 md:pb-10"
    >
      <VisitorHeader />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-5 space-y-5">
        {/* Top bar: Title + List View toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#10282c] leading-tight">
              {t.virtualTour}
            </h1>
            <p className="text-sm text-neutral-600 mt-0.5">{t.tourIntroHint}</p>
          </div>

          <button
            type="button"
            onClick={() => setListView((v) => !v)}
            aria-pressed={listView}
            className="min-h-[44px] rounded-xl border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-[#10282c] hover:bg-[#eef6f7] hover:border-[#0d6b76] inline-flex items-center gap-2"
          >
            {listView ? (
              <>
                <Compass className="w-4 h-4 text-[#0d6b76]" aria-hidden="true" />
                <span>{t.showGalleryView}</span>
              </>
            ) : (
              <>
                <List className="w-4 h-4 text-[#0d6b76]" aria-hidden="true" />
                <span>{t.showAsList}</span>
              </>
            )}
          </button>
        </div>

        {/* ACCESSIBLE LIST VIEW */}
        {listView ? (
          <div className="space-y-8" data-testid="tour-list-view">
            {GALLERIES.map((gallery, gIdx) => {
              const artworks = getArtworksForGallery(gallery.id);
              const theme = getRoomTheme(gallery.id);
              return (
                <section
                  key={gallery.id}
                  aria-labelledby={`list-room-${gallery.id}`}
                  className="rounded-2xl border border-neutral-200 overflow-hidden bg-white"
                >
                  <div
                    className="px-5 py-3.5 border-b border-neutral-200 flex items-center justify-between"
                    style={{ backgroundColor: theme.wallBg }}
                  >
                    <h2
                      id={`list-room-${gallery.id}`}
                      className="text-lg font-bold text-[#10282c]"
                    >
                      {gIdx + 1}. {gallery.name[lang]}
                    </h2>
                  </div>

                  <ul className="divide-y divide-neutral-200">
                    {artworks.map((art) => {
                      const lines = splitStoryIntoShortLines(art.story[lang]);
                      const isSpeaking = speakingArtworkId === art.id;
                      return (
                        <li key={art.id} className="p-5 flex flex-col sm:flex-row gap-4">
                          <img
                            src={art.imageUrl}
                            alt={art.altText[lang]}
                            className="w-full sm:w-40 h-40 object-contain rounded-xl border border-neutral-200 bg-[#faf9f6] p-2 shrink-0"
                            loading="lazy"
                          />
                          <div className="flex-1 space-y-2.5">
                            <h3 className="text-lg font-bold text-[#10282c]">
                              {art.title[lang]}
                            </h3>
                            <div className="space-y-1 text-base text-neutral-800 leading-relaxed">
                              {lines.map((line, i) => (
                                <p key={i}>{line}</p>
                              ))}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              {availableVoice && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleListen(art)}
                                  className="min-h-[44px] rounded-xl border border-[#0d6b76] bg-[#eef6f7] px-4 py-2 text-sm font-semibold text-[#0d6b76] hover:bg-[#dfeef1] inline-flex items-center gap-2"
                                >
                                  {isSpeaking ? (
                                    <>
                                      <Square className="w-4 h-4" aria-hidden="true" />
                                      <span>{t.stopListening}</span>
                                    </>
                                  ) : (
                                    <>
                                      <Volume2 className="w-4 h-4" aria-hidden="true" />
                                      <span>{t.listen}</span>
                                    </>
                                  )}
                                </button>
                              )}
                              {art.videoUrl && (
                                <a
                                  href={art.videoUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="min-h-[44px] rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold text-[#10282c] inline-flex items-center"
                                >
                                  {t.watchVideo}
                                </a>
                              )}
                              {art.photo360Url && (
                                <a
                                  href={art.photo360Url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="min-h-[44px] rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold text-[#10282c] inline-flex items-center"
                                >
                                  {t.open360Photo}
                                </a>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="p-4 bg-neutral-50 border-t border-neutral-200">
                    {renderRoomPoll(gallery.id, true)}
                  </div>
                </section>
              );
            })}

            {/* Final invitation in list view */}
            <section className="rounded-2xl border-2 border-[#0d6b76]/25 bg-[#eef6f7] p-6 space-y-4">
              <h2 className="text-xl font-bold text-[#10282c]">{t.realOnesBigger}</h2>
              {renderFinalActions()}
            </section>
          </div>
        ) : (
          <>
            {/* SMALL 3-ROOM FLOOR MAP */}
            <nav
              aria-label={t.tourMapLabel}
              className="rounded-2xl border border-neutral-200 bg-neutral-50 p-3"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-neutral-600 mb-2 px-1">
                <MapIcon className="w-4 h-4 text-[#0d6b76]" aria-hidden="true" />
                <span>{t.tourMapLabel}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {GALLERIES.map((gallery, idx) => {
                  const isCurrent = !nav.finished && nav.roomIndex === idx;
                  const theme = getRoomTheme(gallery.id);
                  return (
                    <button
                      key={gallery.id}
                      type="button"
                      onClick={() => {
                        setZoomLevel(1);
                        setNav({
                          roomIndex: idx,
                          artworkIndex: 0,
                          zoomedArtworkId: null,
                          finished: false,
                        });
                      }}
                      aria-current={isCurrent ? 'step' : undefined}
                      className={`min-w-0 min-h-[52px] rounded-xl border-2 px-2.5 py-2 text-start ${motionClass} ${
                        isCurrent
                          ? 'border-[#0d6b76] shadow-xs'
                          : 'border-neutral-200 hover:border-neutral-400'
                      }`}
                      style={{ backgroundColor: theme.wallBg }}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs sm:text-sm font-bold text-[#10282c] truncate">
                          {gallery.name[lang]}
                        </span>
                        <span className="text-[11px] font-semibold text-neutral-600 ltr-isolate">
                          {idx + 1}/3
                        </span>
                      </div>
                      {/* 3 artwork position pips on this wall */}
                      <div className="mt-1.5 flex items-center gap-1.5">
                        {[0, 1, 2].map((pos) => (
                          <span
                            key={pos}
                            className={`h-2 rounded-full ${motionClass} ${
                              isCurrent && nav.artworkIndex === pos
                                ? 'w-5 bg-[#0d6b76]'
                                : 'w-2 bg-[#10282c]/25'
                            }`}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </nav>

            {/* FINAL SCREEN OR DRAWN 2D GALLERY ROOM */}
            {nav.finished ? (
              <section
                aria-label={t.realOnesBigger}
                className="rounded-3xl border-2 border-[#0d6b76]/25 bg-[#eef6f7] p-6 sm:p-8 space-y-6 text-center"
              >
                {/* Mini drawn 3-artwork souvenir row */}
                <div className="flex items-center justify-center gap-3">
                  {GALLERIES.map((g) => {
                    const first = getArtworksForGallery(g.id)[0];
                    return (
                      <div
                        key={g.id}
                        className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg border-4 border-[#2d3b3e] bg-white p-1.5 shadow-sm"
                      >
                        <img
                          src={first.imageUrl}
                          alt={first.altText[lang]}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    );
                  })}
                </div>

                <h2 className="text-2xl sm:text-3xl font-bold text-[#10282c] leading-snug max-w-xl mx-auto">
                  {t.realOnesBigger}
                </h2>

                <div className="max-w-2xl mx-auto">{renderFinalActions()}</div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setNav({
                        roomIndex: 0,
                        artworkIndex: 0,
                        zoomedArtworkId: null,
                        finished: false,
                      })
                    }
                    className="min-h-[44px] px-4 py-2 text-sm font-semibold text-[#0d6b76] hover:underline"
                  >
                    {t.previousRoom}
                  </button>
                </div>
              </section>
            ) : (
              <div className="space-y-5">
                {/* DRAWN 2D MUSEUM ROOM */}
                <section
                  aria-label={currentGallery.name[lang]}
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                  className="rounded-3xl border border-neutral-300 overflow-hidden shadow-xs"
                  style={{ backgroundColor: roomTheme.wallBg }}
                >
                  {/* Room header strip */}
                  <div
                    className="px-4 py-3 border-b flex items-center justify-between gap-2"
                    style={{
                      backgroundColor: roomTheme.wallUpperBg,
                      borderColor: roomTheme.dadoBorder,
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: roomTheme.accentDot }}
                        aria-hidden="true"
                      />
                      <h2 className="text-base sm:text-lg font-bold text-[#10282c] truncate">
                        {currentGallery.name[lang]}
                      </h2>
                    </div>
                    <span className="text-xs font-semibold text-[#10282c]/75 ltr-isolate shrink-0">
                      {nav.artworkIndex + 1} / {currentRoomArtworks.length}
                    </span>
                  </div>

                  {/* Gallery wall with drawn spotlights, 3 framed artworks, dado rail & floor */}
                  <div className="relative pt-5 pb-0 overflow-hidden">
                    {/* Soft overhead track lighting SVG */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 900 120"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute top-0 inset-x-0 w-full h-24"
                    >
                      <line
                        x1="40"
                        y1="8"
                        x2="860"
                        y2="8"
                        stroke="#2d3b3e"
                        strokeOpacity="0.22"
                        strokeWidth="3"
                      />
                      <polygon
                        points="170,10 60,120 280,120"
                        fill={roomTheme.spotlightColor}
                        opacity="0.45"
                      />
                      <polygon
                        points="450,10 310,120 590,120"
                        fill={roomTheme.spotlightColor}
                        opacity="0.82"
                      />
                      <polygon
                        points="730,10 620,120 840,120"
                        fill={roomTheme.spotlightColor}
                        opacity="0.45"
                      />
                      <rect x="160" y="5" width="20" height="8" rx="3" fill="#2d3b3e" opacity="0.55" />
                      <rect x="440" y="5" width="20" height="8" rx="3" fill="#2d3b3e" opacity="0.7" />
                      <rect x="720" y="5" width="20" height="8" rx="3" fill="#2d3b3e" opacity="0.55" />
                    </svg>

                    {/* 3 Framed Artworks along the wall */}
                    <div className="relative z-10 px-3 sm:px-6 pt-6 pb-7">
                      <div className="grid grid-cols-3 gap-2.5 sm:gap-5 items-end">
                        {currentRoomArtworks.map((art, artIdx) => {
                          const isFocused = artIdx === nav.artworkIndex;
                          return (
                            <div
                              key={art.id}
                              className={`min-w-0 flex flex-col items-center ${motionClass} ${
                                isFocused ? 'scale-[1.03]' : 'opacity-80 hover:opacity-100'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  if (isFocused) {
                                    setZoomLevel(1);
                                    setNav((prev) => ({
                                      ...prev,
                                      zoomedArtworkId: art.id,
                                    }));
                                  } else {
                                    setNav((prev) => ({
                                      ...prev,
                                      artworkIndex: artIdx,
                                      zoomedArtworkId: null,
                                    }));
                                  }
                                }}
                                aria-label={`${art.title[lang]} — ${t.lookCloser}`}
                                aria-current={isFocused ? 'true' : undefined}
                                className={`w-full rounded-sm p-1.5 sm:p-2.5 shadow-md focus-visible:outline-offset-4 ${motionClass} ${
                                  isFocused
                                    ? 'ring-3 ring-[#0d6b76] ring-offset-2'
                                    : ''
                                }`}
                                style={{
                                  backgroundColor: roomTheme.frameOuter,
                                }}
                              >
                                <div
                                  className="w-full aspect-[4/3] p-1.5 sm:p-2 flex items-center justify-center"
                                  style={{ backgroundColor: roomTheme.frameMat }}
                                >
                                  <img
                                    src={art.imageUrl}
                                    alt={art.altText[lang]}
                                    className="w-full h-full object-contain"
                                  />
                                </div>
                              </button>

                              {/* Wall plaque beneath each frame */}
                              <div className="mt-2 px-2 py-1 rounded bg-white/90 border border-neutral-300/80 text-center max-w-full shadow-2xs">
                                <p className="text-[11px] sm:text-xs font-bold text-[#10282c] truncate">
                                  {art.title[lang]}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Dado / wainscoting strip */}
                    <div
                      className="h-5 border-t border-b"
                      style={{
                        backgroundColor: roomTheme.dadoBg,
                        borderColor: roomTheme.dadoBorder,
                      }}
                      aria-hidden="true"
                    />

                    {/* Drawn gallery floor */}
                    <div
                      className="h-10 relative border-t"
                      style={{
                        backgroundColor: roomTheme.floorBg,
                        borderColor: roomTheme.floorLine,
                      }}
                      aria-hidden="true"
                    >
                      <div
                        className="absolute inset-x-0 top-1/2 border-t opacity-45"
                        style={{ borderColor: roomTheme.floorLine }}
                      />
                    </div>
                  </div>

                  {/* Active Artwork Controls Bar */}
                  <div className="bg-white border-t border-neutral-200 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setNav((prev) => stepTourBackward(prev))}
                        disabled={nav.roomIndex === 0 && nav.artworkIndex === 0}
                        aria-label={t.previousArtwork}
                        className="min-h-[44px] min-w-[44px] rounded-xl border border-neutral-300 bg-white inline-flex items-center justify-center text-[#10282c] hover:bg-[#eef6f7] disabled:opacity-40"
                      >
                        <PrevIcon className="w-5 h-5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setNav((prev) => stepTourForward(prev))}
                        aria-label={t.nextArtwork}
                        className="min-h-[44px] min-w-[44px] rounded-xl border border-neutral-300 bg-white inline-flex items-center justify-center text-[#10282c] hover:bg-[#eef6f7]"
                      >
                        <NextIcon className="w-5 h-5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex-1 min-w-[140px]">
                      <p className="text-base font-bold text-[#10282c] leading-tight">
                        {activeArtwork.title[lang]}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setZoomLevel(1);
                        setNav((prev) => ({
                          ...prev,
                          zoomedArtworkId: activeArtwork.id,
                        }));
                      }}
                      className="min-h-[44px] rounded-xl bg-[#0d6b76] px-4 py-2 text-sm font-semibold text-white hover:bg-[#09525b] inline-flex items-center gap-2"
                    >
                      <ZoomIn className="w-4 h-4" aria-hidden="true" />
                      <span>{t.lookCloser}</span>
                    </button>
                  </div>
                </section>

                {/* END-OF-ROOM LIGHT POLL */}
                {renderRoomPoll(currentGallery.id)}

                {/* ROOM-TO-ROOM NAVIGATION */}
                <div className="flex items-center justify-between gap-3">
                  {nav.roomIndex > 0 ? (
                    <button
                      type="button"
                      onClick={() => setNav((prev) => stepToPreviousRoom(prev))}
                      className="min-h-[48px] rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#10282c] hover:bg-neutral-50"
                    >
                      {t.previousRoom}
                    </button>
                  ) : (
                    <span />
                  )}

                  <button
                    type="button"
                    onClick={() => setNav((prev) => stepToNextRoom(prev))}
                    className="min-h-[48px] rounded-xl bg-[#0d6b76] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#09525b] inline-flex items-center gap-2"
                  >
                    <span>
                      {nav.roomIndex < GALLERIES.length - 1 ? t.nextRoom : t.finishTour}
                    </span>
                    <ForwardArrow className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* ARTWORK CLOSE-UP ("LOOK CLOSER") MODAL */}
      {zoomedArtwork && !listView && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tour-closeup-title"
          className="fixed inset-0 z-50 bg-[#10282c]/75 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl overflow-hidden my-auto">
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-neutral-200">
              <h2
                id="tour-closeup-title"
                className="text-lg font-bold text-[#10282c] truncate"
              >
                {zoomedArtwork.title[lang]}
              </h2>
              <button
                ref={closeupCloseRef}
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setZoomLevel(1);
                  setNav((prev) => ({ ...prev, zoomedArtworkId: null }));
                }}
                aria-label={t.closeLabel}
                className="min-h-[44px] min-w-[44px] rounded-xl border border-neutral-300 bg-white inline-flex items-center justify-center text-[#10282c] hover:bg-neutral-100"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Large zoomable artwork picture */}
            <div className="bg-[#f7f5f0] border-b border-neutral-200 p-4">
              <div className="w-full max-h-[340px] overflow-auto rounded-xl border border-neutral-200 bg-white flex items-center justify-center p-3">
                <img
                  src={zoomedArtwork.imageUrl}
                  alt={zoomedArtwork.altText[lang]}
                  className={`max-h-[290px] w-auto object-contain origin-center ${motionClass}`}
                  style={{ transform: `scale(${zoomLevel})` }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.max(1, Number((z - 0.5).toFixed(2))))}
                    disabled={zoomLevel <= 1}
                    aria-label={t.zoomOut}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-neutral-300 bg-white inline-flex items-center justify-center text-[#10282c] disabled:opacity-40"
                  >
                    <ZoomOut className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="text-xs font-semibold text-neutral-700 ltr-isolate min-w-[40px] text-center">
                    {Math.round(zoomLevel * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.min(2.5, Number((z + 0.5).toFixed(2))))}
                    disabled={zoomLevel >= 2.5}
                    aria-label={t.zoomIn}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-neutral-300 bg-white inline-flex items-center justify-center text-[#10282c] disabled:opacity-40"
                  >
                    <ZoomIn className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Hide "Listen" completely if browser has no voice for chosen language */}
                {availableVoice && (
                  <button
                    type="button"
                    onClick={() => handleToggleListen(zoomedArtwork)}
                    className="min-h-[44px] rounded-xl border border-[#0d6b76] bg-[#eef6f7] px-4 py-2 text-sm font-semibold text-[#0d6b76] hover:bg-[#dfeef1] inline-flex items-center gap-2"
                  >
                    {speakingArtworkId === zoomedArtwork.id ? (
                      <>
                        <Square className="w-4 h-4" aria-hidden="true" />
                        <span>{t.stopListening}</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4" aria-hidden="true" />
                        <span>{t.listen}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Story in short readable lines */}
            <div className="p-5 space-y-2.5 text-base text-neutral-800 leading-relaxed">
              {splitStoryIntoShortLines(zoomedArtwork.story[lang]).map((line, idx) => (
                <p key={idx}>{line}</p>
              ))}

              {/* Optional future media links: render nothing if empty (never "coming soon") */}
              {(zoomedArtwork.videoUrl || zoomedArtwork.photo360Url) && (
                <div className="pt-2 flex flex-wrap gap-2">
                  {zoomedArtwork.videoUrl && (
                    <a
                      href={zoomedArtwork.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold text-[#10282c] inline-flex items-center"
                    >
                      {t.watchVideo}
                    </a>
                  )}
                  {zoomedArtwork.photo360Url && (
                    <a
                      href={zoomedArtwork.photo360Url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold text-[#10282c] inline-flex items-center"
                    >
                      {t.open360Photo}
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <MobileBottomBar />
    </div>
  );
}
