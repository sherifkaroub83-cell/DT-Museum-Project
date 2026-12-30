import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Check, Share2 } from 'lucide-react';
import {
  getArtworksForGallery,
  getGalleryById,
} from '../../shared/catalog.ts';
import { MobileBottomBar } from '../components/MobileBottomBar.tsx';
import { VisitorFooter } from '../components/VisitorFooter.tsx';
import { VisitorHeader } from '../components/VisitorHeader.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { Link } from '../lib/router.tsx';
import { shareOrCopyUrl } from '../lib/shareLink.ts';

interface GalleryPageProps {
  galleryId: string;
}

export function GalleryPage({ galleryId }: GalleryPageProps) {
  const { lang, t, isRtl } = useLanguage();
  const [copiedNotice, setCopiedNotice] = useState(false);

  const gallery = getGalleryById(galleryId);
  const artworks = gallery ? getArtworksForGallery(gallery.id) : [];
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  const handleShare = async () => {
    if (!gallery || typeof window === 'undefined') return;
    const result = await shareOrCopyUrl({
      title: `${gallery.name[lang]} — ${t.museumName}`,
      url: window.location.href,
    });
    if (result === 'copied') {
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 3000);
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
        <Link
          to="/"
          className="min-h-[44px] inline-flex items-center gap-2 text-base font-medium text-[#0d6b76] hover:underline"
        >
          <BackIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t.home}</span>
        </Link>

        {!gallery ? (
          <section className="rounded-2xl border border-neutral-200 p-6 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-[#e8604a] mx-auto" aria-hidden="true" />
            <h1 className="text-xl font-bold text-[#10282c]">{t.galleryNotFound}</h1>
            <Link
              to="/"
              className="min-h-[48px] px-6 rounded-xl bg-[#0d6b76] text-base font-semibold text-white hover:bg-[#09525b] inline-flex items-center justify-center"
            >
              {t.home}
            </Link>
          </section>
        ) : (
          <>
            <header className="space-y-1">
              <h1 className="text-3xl sm:text-4xl font-bold text-[#10282c]">
                {gallery.name[lang]}
              </h1>
            </header>

            <div className="grid gap-6 md:grid-cols-3">
              {artworks.map((artwork) => (
                <article
                  key={artwork.id}
                  className="rounded-2xl border border-neutral-200 bg-white overflow-hidden"
                >
                  <Link to={`/art/${artwork.id}`} className="group block overflow-hidden">
                    <img
                      src={artwork.imageUrl}
                      alt={artwork.altText[lang]}
                      className="art-zoom w-full h-auto block aspect-[4/3] object-cover"
                    />
                  </Link>
                  <div className="p-5 space-y-3">
                    <h2 className="text-xl font-bold text-[#10282c]">
                      <Link
                        to={`/art/${artwork.id}`}
                        className="hover:text-[#0d6b76] transition-colors"
                      >
                        {artwork.title[lang]}
                      </Link>
                    </h2>
                    <p className="text-base leading-relaxed text-neutral-800">
                      {artwork.story[lang]}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 max-w-xl">
              <button
                type="button"
                onClick={() => void handleShare()}
                className="min-h-[50px] rounded-xl border-2 border-[#0d6b76] bg-white px-5 py-3 text-base font-semibold text-[#0d6b76] hover:bg-[#eef6f7] inline-flex items-center justify-center gap-2 transition-colors"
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
                to="/book?source=gallery"
                className="min-h-[50px] rounded-xl bg-[#0d6b76] px-5 py-3 text-base font-semibold text-white hover:bg-[#09525b] inline-flex items-center justify-center transition-colors"
              >
                {t.bookAVisit}
              </Link>
            </div>

            <div className="sr-only" role="status" aria-live="polite">
              {copiedNotice ? t.linkCopied : ''}
            </div>
          </>
        )}
      </main>

      <VisitorFooter />
      <MobileBottomBar />
    </div>
  );
}
