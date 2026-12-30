import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Flag,
  MessageSquare,
  Share2,
  ShoppingBag,
} from 'lucide-react';
import {
  getArtworkById,
  getGalleryById,
  getNextArtwork,
} from '../../shared/catalog.ts';
import { getShopItemsForArtwork } from '../../shared/shopCatalog.ts';
import type { PostFeeling } from '../../shared/storiesAndPosts.ts';
import type { PublicShopItem, PublicVisitorPost } from '../../shared/types.ts';
import { MobileBottomBar } from '../components/MobileBottomBar.tsx';
import { ShopProductIllustration } from '../components/ShopProductIllustration.tsx';
import { VisitorFooter } from '../components/VisitorFooter.tsx';
import { VisitorHeader } from '../components/VisitorHeader.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { api } from '../lib/api.ts';
import { Link } from '../lib/router.tsx';
import { shareOrCopyUrl } from '../lib/shareLink.ts';

interface ArtworkPageProps {
  artworkId: string;
  initialPosts?: PublicVisitorPost[];
}

function getFeelingLabel(
  feeling: PostFeeling,
  t: ReturnType<typeof useLanguage>['t'],
): string {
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
}

export function ArtworkPage({ artworkId, initialPosts }: ArtworkPageProps) {
  const { lang, t, isRtl } = useLanguage();
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [posts, setPosts] = useState<PublicVisitorPost[]>(() => initialPosts ?? []);
  const [reportedIds, setReportedIds] = useState<Record<string, boolean>>({});
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportStatusNotice, setReportStatusNotice] = useState<string | null>(null);
  const lastRecordedIdRef = useRef<string | null>(null);

  const artwork = getArtworkById(artworkId);
  const gallery = artwork ? getGalleryById(artwork.gallery) : null;
  const nextArtwork = artwork ? getNextArtwork(artwork.id) : null;
  const [matchingShopItems, setMatchingShopItems] = useState<PublicShopItem[]>(() =>
    artwork
      ? getShopItemsForArtwork(artwork.id).map((item) => ({
          id: item.id,
          artwork: item.artwork,
          priceEgp: item.priceEgp,
          name: item.name,
          soldOut: false,
        }))
      : [],
  );

  useEffect(() => {
    if (!artwork) {
      setMatchingShopItems([]);
      return;
    }
    const defaults = getShopItemsForArtwork(artwork.id).map((item) => ({
      id: item.id,
      artwork: item.artwork,
      priceEgp: item.priceEgp,
      name: item.name,
      soldOut: false,
    }));
    setMatchingShopItems(defaults);

    let active = true;
    api
      .getShopItems()
      .then((res) => {
        if (!active) return;
        setMatchingShopItems(res.items.filter((item) => item.artwork === artwork.id));
      })
      .catch(() => {
        // Keep static defaults
      });
    return () => {
      active = false;
    };
  }, [artwork]);

  useEffect(() => {
    if (!artwork) return;
    if (lastRecordedIdRef.current === artwork.id) return;
    lastRecordedIdRef.current = artwork.id;
    void api.recordArtworkView(artwork.id).catch(() => {
      // Non-blocking aggregate counter
    });
  }, [artwork]);

  useEffect(() => {
    if (initialPosts) return;
    if (!artwork) {
      setPosts([]);
      return;
    }
    let active = true;
    setReportStatusNotice(null);
    api
      .getArtworkPosts(artwork.id)
      .then((res) => {
        if (active && Array.isArray(res.posts)) {
          setPosts(res.posts);
        }
      })
      .catch(() => {
        // Keep empty list if network unavailable
      });
    return () => {
      active = false;
    };
  }, [artwork, initialPosts]);

  const handleReportPost = async (postId: string) => {
    if (reportingId || reportedIds[postId]) return;
    setReportingId(postId);
    setReportStatusNotice(null);
    try {
      const res = await api.reportVisitorPost(postId);
      setReportedIds((prev) => ({ ...prev, [postId]: true }));
      if (res.hidden) {
        setPosts((prev) => prev.filter((p) => p.id !== postId));
        setReportStatusNotice(t.reportHiddenNotice);
      } else {
        setReportStatusNotice(t.reportSent);
      }
    } catch {
      // Ignore transient error
    } finally {
      setReportingId(null);
    }
  };

  const BackIcon = isRtl ? ArrowRight : ArrowLeft;
  const ForwardIcon = isRtl ? ArrowLeft : ArrowRight;

  const handleShare = async () => {
    if (!artwork || typeof window === 'undefined') return;
    const result = await shareOrCopyUrl({
      title: `${artwork.title[lang]} — ${t.museumName}`,
      text: artwork.story[lang],
      url: window.location.href,
    });
    if (result === 'shared' || result === 'copied') {
      if (result === 'copied') {
        setCopiedNotice(true);
        window.setTimeout(() => setCopiedNotice(false), 3000);
      }
      void api.recordArtworkShare(artwork.id).catch(() => {
        // Non-blocking aggregate counter
      });
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={lang}
      className="min-h-screen bg-white text-[#10282c] flex flex-col"
    >
      <VisitorHeader maxWidthClass="max-w-2xl" />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 lg:py-10 space-y-6">
        {!artwork ? (
          <>
            <Link
              to="/"
              className="min-h-[44px] inline-flex items-center gap-2 text-base font-medium text-[#0d6b76] hover:underline"
            >
              <BackIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t.home}</span>
            </Link>

            <section className="rounded-2xl border border-neutral-200 p-6 text-center space-y-4">
              <AlertCircle className="w-10 h-10 text-[#e8604a] mx-auto" aria-hidden="true" />
              <h1 className="text-xl font-bold text-[#10282c]">{t.artworkNotFound}</h1>
              <Link
                to="/"
                className="min-h-[48px] px-6 rounded-xl bg-[#0d6b76] text-base font-semibold text-white hover:bg-[#09525b] inline-flex items-center justify-center"
              >
                {t.home}
              </Link>
            </section>
          </>
        ) : (
          <article className="space-y-5 lg:space-y-0 lg:grid lg:grid-cols-[1.25fr_1fr] lg:gap-x-12 lg:gap-y-6 lg:items-start">
            {gallery && (
              <Link
                to={`/gallery/${gallery.id}`}
                className="min-h-[44px] inline-flex items-center gap-2 text-base font-medium text-[#0d6b76] hover:underline lg:col-span-2 lg:justify-self-start"
              >
                <BackIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{gallery.name[lang]}</span>
              </Link>
            )}

            <div className="rounded-3xl overflow-hidden lg:sticky lg:top-24">
              <img
                src={artwork.imageUrl}
                alt={artwork.altText[lang]}
                className="w-full h-auto block aspect-[4/3] object-cover"
              />
            </div>

            <div className="space-y-6">
            <div className="space-y-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#10282c]">
                {artwork.title[lang]}
              </h1>
              <p className="text-base sm:text-lg leading-relaxed text-neutral-800">
                {artwork.story[lang]}
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <Link
                to={`/book?source=art:${artwork.id}`}
                className="w-full min-h-[50px] rounded-xl bg-[#0d6b76] px-5 py-3 text-base font-semibold text-white hover:bg-[#09525b] inline-flex items-center justify-center transition-colors"
              >
                {t.bookAVisit}
              </Link>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {nextArtwork && (
                  <Link
                    to={`/art/${nextArtwork.id}`}
                    className="min-h-[48px] rounded-xl border-2 border-[#0d6b76] bg-white px-4 py-2.5 text-base font-semibold text-[#0d6b76] hover:bg-[#eef6f7] inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{t.nextArtwork}</span>
                    <ForwardIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="min-h-[48px] rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-base font-semibold text-[#10282c] hover:border-[#0d6b76] hover:text-[#0d6b76] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {copiedNotice ? (
                    <>
                      <Check className="w-5 h-5 shrink-0 text-[#0d6b76]" aria-hidden="true" />
                      <span className="text-[#0d6b76]">{t.linkCopied}</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{t.share}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {matchingShopItems.length > 0 && (
              <section
                aria-labelledby="artwork-shop-heading"
                className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2
                    id="artwork-shop-heading"
                    className="text-base font-bold text-[#10282c] flex items-center gap-2"
                  >
                    <ShoppingBag
                      className="w-5 h-5 text-[#0d6b76] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t.matchingSouvenirs}</span>
                  </h2>
                  <span className="text-xs text-neutral-600">{t.samplePrices}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {matchingShopItems.map((item) => (
                    <Link
                      key={item.id}
                      to={`/shop/${item.id}`}
                      className="rounded-xl border border-neutral-200 bg-white p-3 hover:border-[#0d6b76] transition-colors flex items-center gap-3"
                    >
                      <ShopProductIllustration
                        itemId={item.id}
                        artworkId={item.artwork}
                        label={item.name[lang]}
                        className="w-20 h-16 shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="text-base font-semibold text-[#10282c] leading-snug">
                          {item.name[lang]}
                        </p>
                        <p className="text-sm font-bold text-[#0d6b76] tabular-nums">
                          {lang === 'ar'
                            ? `${item.priceEgp} ${t.currency}`
                            : `${t.currency} ${item.priceEgp}`}
                        </p>
                        {item.soldOut && (
                          <p className="text-xs font-semibold text-neutral-600">
                            {t.soldOut}
                          </p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {(posts.length > 0 || reportStatusNotice) && (
              <section
                aria-labelledby="artwork-reactions-heading"
                className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 space-y-3"
              >
                <h2
                  id="artwork-reactions-heading"
                  className="text-base font-bold text-[#10282c] flex items-center gap-2"
                >
                  <MessageSquare
                    className="w-5 h-5 text-[#0d6b76] shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t.visitorReactions}</span>
                </h2>

                {reportStatusNotice && (
                  <p
                    role="status"
                    className="text-sm font-medium text-[#0d6b76] bg-[#eef6f7] border border-[#0d6b76]/25 rounded-xl px-3.5 py-2.5"
                  >
                    {reportStatusNotice}
                  </p>
                )}

                {posts.length > 0 && (
                  <ul className="space-y-3">
                    {posts.map((post) => {
                      const alreadyReported = Boolean(reportedIds[post.id]);
                      return (
                        <li
                          key={post.id}
                          className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center rounded-lg bg-[#eef6f7] border border-[#0d6b76]/25 px-2.5 py-1 text-sm font-bold text-[#0d6b76]">
                              {getFeelingLabel(post.feeling, t)}
                            </span>

                            <button
                              type="button"
                              disabled={alreadyReported || reportingId === post.id}
                              onClick={() => void handleReportPost(post.id)}
                              className="min-h-[44px] px-3 rounded-lg border border-neutral-300 bg-white text-sm font-semibold text-neutral-700 hover:border-[#e8604a] hover:text-[#8f2616] disabled:opacity-60 inline-flex items-center gap-1.5 transition-colors"
                            >
                              <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>{alreadyReported ? t.reportSent : t.report}</span>
                            </button>
                          </div>

                          {post.text && (
                            <p className="text-base text-[#10282c] leading-relaxed break-words">
                              {post.text}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            )}

            </div>

            <div className="sr-only" role="status" aria-live="polite">
              {copiedNotice ? t.linkCopied : reportStatusNotice ?? ''}
            </div>
          </article>
        )}
      </main>

      <VisitorFooter />
      <MobileBottomBar />
    </div>
  );
}
