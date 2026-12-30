import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Share2,
  X,
} from 'lucide-react';
import { getArtworkById } from '../../shared/catalog.ts';
import { DEFAULT_STORIES } from '../../shared/storiesAndPosts.ts';
import type { MuseumStory } from '../../shared/types.ts';
import { useLanguage } from '../context/LanguageContext.tsx';
import { api } from '../lib/api.ts';
import { Link } from '../lib/router.tsx';
import { shareOrCopyUrl } from '../lib/shareLink.ts';

const FALLBACK_STORIES: MuseumStory[] = DEFAULT_STORIES.map((story) => ({
  id: story.id,
  artwork: story.artwork,
  title: { en: story.title.en, ar: story.title.ar },
  cards: story.cards.map((card) => ({
    en: card.en,
    ar: card.ar,
    ...(card.videoUrl ? { videoUrl: card.videoUrl } : {}),
  })),
  published: true,
}));

export function moveStoryCardIndex(
  currentIndex: number,
  totalCards: number,
  key: 'ArrowRight' | 'ArrowLeft',
  isRtl: boolean,
): number {
  if (totalCards <= 1) return 0;
  const goForward = isRtl ? key === 'ArrowLeft' : key === 'ArrowRight';
  if (goForward) {
    return Math.min(totalCards - 1, currentIndex + 1);
  }
  return Math.max(0, currentIndex - 1);
}

interface StoriesStripAndViewerProps {
  initialStories?: MuseumStory[];
  initialOpenStoryId?: string;
  initialCardIndex?: number;
  initialReducedMotion?: boolean;
}

export function StoriesStripAndViewer({
  initialStories,
  initialOpenStoryId,
  initialCardIndex = 0,
  initialReducedMotion = false,
}: StoriesStripAndViewerProps) {
  const { lang, t, isRtl } = useLanguage();
  const [stories, setStories] = useState<MuseumStory[]>(
    () => initialStories ?? FALLBACK_STORIES,
  );
  const [openStoryId, setOpenStoryId] = useState<string | null>(
    initialOpenStoryId ?? null,
  );
  const [cardIndex, setCardIndex] = useState<number>(initialCardIndex);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(initialReducedMotion);

  const finishedRecordedForStoryRef = useRef<string | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (initialStories) return;
    let active = true;
    api
      .getStories()
      .then((res) => {
        if (active && Array.isArray(res.stories)) {
          setStories(res.stories);
        }
      })
      .catch(() => {
        // Keep built-in default stories fallback
      });
    return () => {
      active = false;
    };
  }, [initialStories]);

  const activeStory = openStoryId
    ? stories.find((s) => s.id === openStoryId) ?? null
    : null;
  const totalCards = activeStory ? activeStory.cards.length : 0;
  const safeCardIndex = activeStory
    ? Math.max(0, Math.min(cardIndex, Math.max(0, totalCards - 1)))
    : 0;
  const activeCard = activeStory ? activeStory.cards[safeCardIndex] ?? null : null;
  const activeArtwork = activeStory ? getArtworkById(activeStory.artwork) : null;
  const isLastCard = activeStory ? safeCardIndex >= totalCards - 1 : false;

  const markFinishedIfLast = useCallback((story: MuseumStory, idx: number) => {
    if (idx >= story.cards.length - 1 && finishedRecordedForStoryRef.current !== story.id) {
      finishedRecordedForStoryRef.current = story.id;
      void api.recordStoryFinish().catch(() => {
        // Non-blocking aggregate counter
      });
    }
  }, []);

  const handleOpenStory = (story: MuseumStory) => {
    setOpenStoryId(story.id);
    setCardIndex(0);
    setCopiedNotice(false);
    finishedRecordedForStoryRef.current = null;
    void api.recordStoryOpen().catch(() => {
      // Non-blocking aggregate counter
    });
    if (story.cards.length <= 1) {
      markFinishedIfLast(story, 0);
    }
  };

  const handleCloseStory = useCallback(() => {
    setOpenStoryId(null);
    setCardIndex(0);
    setCopiedNotice(false);
  }, []);

  const handleNext = useCallback(() => {
    if (!activeStory) return;
    setCardIndex((prev) => {
      const nextIdx = Math.min(activeStory.cards.length - 1, prev + 1);
      markFinishedIfLast(activeStory, nextIdx);
      return nextIdx;
    });
  }, [activeStory, markFinishedIfLast]);

  const handlePrevious = useCallback(() => {
    if (!activeStory) return;
    setCardIndex((prev) => Math.max(0, prev - 1));
  }, [activeStory]);

  useEffect(() => {
    if (!activeStory) return;
    closeButtonRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleCloseStory();
      } else if (event.key === 'Tab') {
        // Keep the keyboard inside the open story
        const dialog = closeButtonRef.current?.closest('[role="dialog"]');
        const targets = Array.from(
          dialog?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), video') ?? [],
        );
        const first = targets[0];
        const last = targets[targets.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        setCardIndex((prev) => {
          const nextIdx = moveStoryCardIndex(
            prev,
            activeStory.cards.length,
            event.key as 'ArrowRight' | 'ArrowLeft',
            isRtl,
          );
          markFinishedIfLast(activeStory, nextIdx);
          return nextIdx;
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [activeStory, handleCloseStory, isRtl, markFinishedIfLast]);

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    touchStartXRef.current = null;
    if (startX === null) return;
    const endX = event.changedTouches[0]?.clientX;
    if (typeof endX !== 'number') return;
    const delta = endX - startX;
    if (Math.abs(delta) < 40) return;

    const swipedForward = isRtl ? delta > 0 : delta < 0;
    if (swipedForward) {
      handleNext();
    } else {
      handlePrevious();
    }
  };

  const handleShareStory = async () => {
    if (!activeStory || typeof window === 'undefined') return;
    const shareUrl = `${window.location.origin}/art/${activeStory.artwork}`;
    const result = await shareOrCopyUrl({
      title: `${activeStory.title[lang]} — ${t.museumName}`,
      text: activeStory.cards[0]?.[lang] ?? activeStory.title[lang],
      url: shareUrl,
    });
    if (result === 'copied') {
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 3000);
    }
  };

  if (stories.length === 0) {
    return null;
  }

  const PrevIcon = isRtl ? ArrowRight : ArrowLeft;
  const NextIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <>
      <section aria-labelledby="home-stories-heading" className="space-y-3">
        <h2
          id="home-stories-heading"
          className="text-2xl sm:text-3xl font-bold text-[#10282c]"
        >
          {t.stories}
        </h2>

        <div
          className="quiet-scroll -mx-4 px-4 scroll-px-4 flex gap-4 sm:gap-6 overflow-x-auto pb-2 snap-x snap-mandatory"
          role="list"
          aria-label={t.stories}
        >
          {stories.map((story) => {
            const art = getArtworkById(story.artwork);
            return (
              <div
                key={story.id}
                role="listitem"
                className="snap-start shrink-0 w-[104px] sm:w-[128px]"
              >
                <button
                  type="button"
                  onClick={() => handleOpenStory(story)}
                  className="w-full min-h-[44px] rounded-xl flex flex-col items-center gap-2 text-center group"
                >
                  <span
                    className={`w-[88px] h-[88px] sm:w-[112px] sm:h-[112px] rounded-full p-1 border-[3px] border-[#e8604a] bg-white inline-flex items-center justify-center group-hover:border-[#0d6b76] ${
                      reducedMotion ? '' : 'transition-colors'
                    }`}
                  >
                    {art ? (
                      <img
                        src={art.imageUrl}
                        alt={art.altText[lang]}
                        className="w-full h-full rounded-full object-cover block bg-neutral-100"
                      />
                    ) : (
                      <span className="w-full h-full rounded-full bg-[#eef6f7] block" />
                    )}
                  </span>
                  <span className="text-sm font-semibold text-[#10282c] leading-snug line-clamp-2 group-hover:text-[#0d6b76]">
                    {story.title[lang]}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {activeStory && activeCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="story-viewer-title"
          dir={isRtl ? 'rtl' : 'ltr'}
          lang={lang}
          data-reduced-motion={reducedMotion ? 'true' : 'false'}
          data-dark-surface="true"
          className="fixed inset-0 !m-0 z-50 bg-[#0d1f23] text-white flex flex-col"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className="w-full max-w-lg mx-auto flex-1 flex flex-col px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] gap-4 min-h-0">
            {/* Top card progress bars (manual navigation only — never auto-advances) */}
            <div className="flex gap-1.5" aria-hidden="true">
              {activeStory.cards.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 flex-1 rounded-full ${
                    idx <= safeCardIndex ? 'bg-white' : 'bg-white/25'
                  }`}
                />
              ))}
            </div>

            {/* Header with story title, card counter, and Close button */}
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id="story-viewer-title"
                  className="text-base font-bold text-white truncate"
                >
                  {activeStory.title[lang]}
                </h2>
                <p className="text-xs text-white/75 tabular-nums">
                  {safeCardIndex + 1} / {totalCards}
                </p>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={handleCloseStory}
                aria-label={t.closeLabel}
                className="min-h-[44px] min-w-[44px] rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Main story card area (artwork image or muted video + card text) */}
            <div className="flex-1 min-h-0 flex flex-col gap-4 overflow-y-auto">
              <div className="rounded-3xl overflow-hidden bg-black relative flex-1 min-h-[200px]">
                {activeCard.videoUrl ? (
                  <video
                    src={activeCard.videoUrl}
                    muted
                    playsInline
                    controls
                    className="absolute inset-0 w-full h-full object-cover bg-black block"
                  />
                ) : activeArtwork ? (
                  <img
                    src={activeArtwork.imageUrl}
                    alt={activeArtwork.altText[lang]}
                    key={activeCard.en}
                    className="story-picture absolute inset-0 w-full h-full object-cover block"
                  />
                ) : null}
              </div>

              <div className="px-1 py-2 space-y-4">
                <p className="text-[1.75rem] sm:text-3xl font-bold leading-snug text-white text-balance">
                  {activeCard[lang]}
                </p>

                {isLastCard && (
                  <div className="space-y-3 pt-2 border-t border-white/15">
                    <Link
                      to={`/book?source=story:${activeStory.id}`}
                      onClick={handleCloseStory}
                      className="w-full min-h-[48px] rounded-xl bg-[#f4c9bb] hover:bg-white px-5 py-3 text-lg font-bold text-[#10282c] inline-flex items-center justify-center"
                    >
                      {t.bookAVisit}
                    </Link>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <Link
                        to={`/art/${activeStory.artwork}`}
                        onClick={handleCloseStory}
                        className="min-h-[44px] rounded-xl bg-white text-[#10282c] hover:bg-[#eef6f7] px-4 py-2.5 text-sm font-bold inline-flex items-center justify-center"
                      >
                        {activeArtwork
                          ? `${t.viewArtwork}: ${activeArtwork.title[lang]}`
                          : t.viewArtwork}
                      </Link>

                      <button
                        type="button"
                        onClick={() => void handleShareStory()}
                        className="min-h-[44px] rounded-xl border border-white/40 bg-white/10 hover:bg-white/20 px-4 py-2.5 text-sm font-bold text-white inline-flex items-center justify-center gap-2"
                      >
                        {copiedNotice ? (
                          <>
                            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{t.linkCopied}</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{t.share}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom manual Previous / Next controls */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={handlePrevious}
                disabled={safeCardIndex <= 0}
                className="min-h-[48px] rounded-xl border border-white/30 bg-white/10 hover:bg-white/20 disabled:opacity-35 px-4 text-base font-semibold text-white inline-flex items-center justify-center gap-2"
              >
                <PrevIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t.previousCard}</span>
              </button>

              <button
                type="button"
                onClick={isLastCard ? handleCloseStory : handleNext}
                className="min-h-[48px] rounded-xl bg-[#0d6b76] hover:bg-[#09525b] px-4 text-base font-semibold text-white inline-flex items-center justify-center gap-2"
              >
                <span>{isLastCard ? t.closeLabel : t.nextCard}</span>
                {!isLastCard && <NextIcon className="w-5 h-5 shrink-0" aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div className="sr-only" role="status" aria-live="polite">
            {copiedNotice ? t.linkCopied : `${safeCardIndex + 1} / ${totalCards}`}
          </div>
        </div>
      )}
    </>
  );
}
