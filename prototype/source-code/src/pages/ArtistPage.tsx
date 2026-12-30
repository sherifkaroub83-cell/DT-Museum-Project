import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Share2 } from 'lucide-react';
import { getArtistById } from '../../shared/artists.ts';
import { ArtistPicture } from '../components/ArtistPicture.tsx';
import { MobileBottomBar } from '../components/MobileBottomBar.tsx';
import { VisitorFooter } from '../components/VisitorFooter.tsx';
import { VisitorHeader } from '../components/VisitorHeader.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useArtistPhotos } from '../lib/artistPhotos.ts';
import { Link } from '../lib/router.tsx';
import { shareOrCopyUrl } from '../lib/shareLink.ts';

export function ArtistPage({ artistId }: { artistId: string }) {
  const { lang, t, isRtl } = useLanguage();
  const [copied, setCopied] = useState(false);
  const artist = getArtistById(artistId);
  const photo = useArtistPhotos()[artistId];
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  useEffect(() => {
    if (artist) document.title = `${artist.name[lang]} | ${t.museumName}`;
  }, [artist, lang, t]);

  const share = async () => {
    if (!artist) return;
    const result = await shareOrCopyUrl({
      title: `${artist.name[lang]} | ${t.museumName}`,
      text: artist.summary[lang],
      url: window.location.href,
    });
    if (result === 'copied') {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3000);
    }
  };

  const backLink = (
    <Link
      to="/artists"
      className="min-h-[44px] inline-flex items-center gap-2 text-base font-medium text-[#0d6b76] hover:underline"
    >
      <BackIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
      <span>{t.allArtists}</span>
    </Link>
  );

  const place = (date: string, where: string) =>
    [date, where].filter(Boolean).join(isRtl ? '، ' : ', ');

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={lang}
      className="min-h-screen bg-white text-[#10282c] flex flex-col"
    >
      <VisitorHeader />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 lg:py-10 space-y-5">
        {backLink}

        {!artist ? (
          <h1 className="py-10 text-2xl font-bold">{t.noArtistFound}</h1>
        ) : (
          <article className="space-y-8">
            <header className="max-w-3xl space-y-4">
              <h1 className="text-4xl sm:text-5xl font-bold leading-tight text-balance">
                {artist.name[lang]}
              </h1>
              <p className="text-lg sm:text-xl leading-relaxed">{artist.summary[lang]}</p>
            </header>

            <div className="grid gap-8 lg:grid-cols-[1fr_340px] lg:gap-12 lg:items-start">
              <aside className="rounded-3xl border border-neutral-300 overflow-hidden lg:order-last">
                <ArtistPicture
                  artist={artist}
                  lang={lang}
                  photo={photo}
                  photoClassName="h-96"
                  className="h-36 text-3xl"
                />
                {photo && (
                  <p className="px-5 pt-3 text-sm text-neutral-700 [overflow-wrap:anywhere]">
                    {t.photoCredit}:{' '}
                    {photo.sourceUrl ? (
                      <a
                        href={photo.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#0d6b76] underline underline-offset-4"
                      >
                        <bdi>{photo.credit}</bdi>
                      </a>
                    ) : (
                      <bdi>{photo.credit}</bdi>
                    )}
                  </p>
                )}
                <dl className="p-5 space-y-3 text-base">
                  <Fact
                    label={t.artLabel}
                    value={
                      { painter: t.painter, sculptor: t.sculptor, both: t.painterAndSculptor }[
                        artist.role
                      ]
                    }
                  />
                  <Fact label={t.bornLabel} value={place(artist.born[lang], artist.bornPlace[lang])} />
                  <Fact label={t.diedLabel} value={place(artist.died[lang], artist.diedPlace[lang])} />
                  <Fact label={t.styleLabel} value={artist.style[lang]} />
                  <Fact label={t.otherSpellings} value={artist.alsoKnownAs.join(', ')} />
                  {artist.whereToSee.length > 0 && (
                    <div>
                      <dt className="text-sm font-semibold text-neutral-700">{t.whereToSee}</dt>
                      {artist.whereToSee.map((where) => (
                        <dd key={where.en} className="pt-0.5">
                          {where[lang]}
                        </dd>
                      ))}
                    </div>
                  )}
                </dl>
              </aside>

              <div className="space-y-8 min-w-0">
                <Part title={t.lifeHeading}>
                  <p className="text-lg leading-relaxed max-w-[65ch]">{artist.life[lang]}</p>
                </Part>
                <Part title={t.artHeading}>
                  <p className="text-lg leading-relaxed max-w-[65ch]">{artist.art[lang]}</p>
                </Part>

                {artist.works.length > 0 && (
                  <Part title={t.knownWorks}>
                    {isRtl && <p className="text-sm text-neutral-700">{t.namesInEnglish}</p>}
                    <ul lang="en" dir="ltr" className="divide-y divide-neutral-300 text-left">
                      {artist.works.map((work) => (
                        <li key={work.title + work.year} className="py-3">
                          <strong className="block text-lg leading-snug">{work.title}</strong>
                          <span className="block text-base text-neutral-800">
                            {[work.year, work.medium, work.place].filter(Boolean).join(', ')}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Part>
                )}

                {artist.awards.length > 0 && (
                  <Part title={t.awardsHeading}>
                    <ul lang="en" dir="ltr" className="list-disc ps-5 space-y-1 text-base text-left">
                      {artist.awards.map((award) => (
                        <li key={award}>{award}</li>
                      ))}
                    </ul>
                  </Part>
                )}

                <Part title={t.sourcesHeading}>
                  {artist.sourcesDiffer && <p className="text-base">{t.sourcesDiffer}</p>}
                  <ul dir="ltr" className="text-base text-left">
                    {artist.sources.map((url) => (
                      <li key={url}>
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block py-1.5 text-[#0d6b76] underline underline-offset-4 [overflow-wrap:anywhere]"
                        >
                          {url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
                        </a>
                      </li>
                    ))}
                  </ul>
                </Part>

                <button
                  type="button"
                  onClick={() => void share()}
                  className="min-h-[50px] rounded-full border-2 border-[#0d6b76] px-6 text-base font-bold text-[#0d6b76] hover:bg-[#eef6f7] inline-flex items-center gap-2 transition-colors"
                >
                  {copied ? (
                    <Check className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Share2 className="w-5 h-5" aria-hidden="true" />
                  )}
                  <span role="status">{copied ? t.linkCopied : t.share}</span>
                </button>
              </div>
            </div>
          </article>
        )}
      </main>

      <VisitorFooter />
      <MobileBottomBar />
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div>
      <dt className="text-sm font-semibold text-neutral-700">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-2xl font-bold">{title}</h2>
      {children}
    </section>
  );
}
