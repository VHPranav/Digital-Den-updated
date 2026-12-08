'use client';

import React, { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { PrimaryButton } from '@/components/site/ui';
import type { FeaturedEvent } from '@/lib/sitePagesSanity';
import type { ArchiveEvent } from '@/lib/eventArchive';
import PageShell from '@/components/site/PageShell';
import SplitWords from '@/components/site/SplitWords';
import FlutedShader from './FlutedShader';
import { CharReveal, ClipImage, ScrollMarquee, ScrubText, useScrollProgress } from './motion';
import { useLoaderDone } from '@/components/site/SiteLoader';

function Glyph({ name, className = 'h-[0.8em] w-[0.8em]' }: { name: 'ring' | 'clover' | 'sun' | 'spark'; className?: string }) {
  const common = { className, viewBox: '0 0 24 24', 'aria-hidden': true } as const;
  switch (name) {
    case 'ring':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="5" transform="rotate(45 12 12)" fill="none" stroke="#c084fc" strokeWidth="3.5" />
        </svg>
      );
    case 'clover':
      return (
        <svg {...common} fill="#a855f7">
          <circle cx="12" cy="6" r="4.2" />
          <circle cx="6" cy="12" r="4.2" />
          <circle cx="18" cy="12" r="4.2" />
          <circle cx="12" cy="18" r="4.2" />
        </svg>
      );
    case 'sun':
      return (
        <svg {...common} stroke="#c084fc" strokeWidth="2" strokeLinecap="round">
          {Array.from({ length: 16 }).map((_, i) => {
            const a = (i / 16) * Math.PI * 2;
            const r = (n: number) => Math.round(n * 1000) / 1000;
            return <line key={i} x1={r(12 + Math.cos(a) * 5)} y1={r(12 + Math.sin(a) * 5)} x2={r(12 + Math.cos(a) * 11)} y2={r(12 + Math.sin(a) * 11)} />;
          })}
        </svg>
      );
    case 'spark':
      return (
        <svg {...common} fill="#c084fc">
          <path d="M12 0c.8 6.4 4.8 10.6 12 12-7.2 1.4-11.2 5.6-12 12-.8-6.4-4.8-10.6-12-12C7.2 10.6 11.2 6.4 12 0z" />
        </svg>
      );
  }
}

const italic = 'italic font-light tracking-[-0.035em]';

const eventDateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

export default function EventsPage({ featured, archive }: { featured: FeaturedEvent | null; archive: ArchiveEvent[] }) {
  const date = featured?.date ? new Date(featured.date) : null;
  const dateLabel = date && Number.isFinite(date.getTime()) ? eventDateFormat.format(date) : null;
  // Hero type plays once the site loader has lifted (immediately on later visits).
  const loaderDone = useLoaderDone();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!loaderDone) return;
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, [loaderDone]);
  const [archiveIntroRef, archiveProgress] = useScrollProgress<HTMLDivElement>({ start: .9, end: .4 });

  return (
    <PageShell minimalFooter>
      {() => (
        <div className="bg-[#0b0b0c]">
          {/* ─── HERO: fluted-glass shader + staggered mixed type ─── */}
          <section className="relative h-[100svh] min-h-[680px] overflow-hidden">
            <div className="absolute inset-0">
              <FlutedShader />
            </div>
            <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#0b0b0c] via-[#0b0b0c]/70 to-transparent" />

            <div className="relative z-10 flex h-full justify-center px-6">
              <div className="flex w-fit max-w-full flex-col pt-24">
                <div className="flex flex-1 flex-col justify-center">
                  <p className="mb-6 text-[11px] font-medium tracking-[0.28em] text-purple-200">EVENTS</p>
                  <h1
                    data-plain
                    aria-label="Where ideas, people and opportunities meet"
                    className="dd-h1 flex flex-col font-medium"
                  >
                    <CharReveal text="Where ideas, people" play={ready} delay={0.1} className="self-start" />{' '}
                    <CharReveal text="and opportunities meet" play={ready} delay={0.35} className={`self-end pl-[.8em] md:pl-[2em] ${italic}`} />
                  </h1>
                </div>
                <p
                  className="max-w-xl self-end pb-10 text-right text-base leading-relaxed text-white/80 motion-safe:transition-opacity motion-safe:duration-700 motion-safe:delay-700 sm:text-lg"
                  style={{ opacity: ready ? 1 : 0 }}
                >
                  From industry roundtables and workshops to Demo Days, matchmaking sessions and international gatherings, Digital Den creates spaces for meaningful conversations, new connections and collaboration.
                </p>
              </div>
            </div>
          </section>

          {featured && (
            <section className="relative grid min-h-svh grid-rows-[1fr_auto] overflow-hidden" aria-labelledby="featured-event-title">
              <div className="absolute inset-0">
                <ClipImage
                  src={featured.image || '/images/events/reel-poster.jpg'}
                  video={featured.video || (featured.image ? undefined : '/videos/events-summit.mp4')}
                  alt={featured.image ? featured.imageAlt || '' : ''}
                  className={`h-full w-full ${featured.image || featured.video ? '' : 'grayscale'}`}
                />
              </div>
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/25" />
              <div aria-hidden="true" className="pointer-events-none relative hidden min-w-0 self-center py-12 motion-safe:md:block">
                <ScrollMarquee distance={32} className="text-[clamp(3.5rem,10vw,10rem)] leading-none tracking-[-.055em] text-white/90">
                  {Array.from({ length: 4 }, (_, index) => (
                    <span key={index} className={`inline-flex items-center ${index % 2 ? italic : ''}`}>
                      {featured.title}<span className="mx-[.35em] size-[.35em] rounded-full bg-purple-200" />
                    </span>
                  ))}
                </ScrollMarquee>
              </div>
              <div className="relative row-start-2 mx-auto w-full max-w-[1240px] px-6 pb-16 pt-8 lg:px-10">
                <p className="mb-5 text-xs font-medium tracking-[0.28em] text-purple-200">FEATURED EVENT</p>
                <h2 id="featured-event-title" className="dd-h2 max-w-3xl font-medium"><SplitWords>{featured.title}</SplitWords></h2>
                {featured.description && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/85">{featured.description}</p>}
                {(dateLabel || featured.location || featured.eventType) && (
                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/75">
                    {dateLabel && <time dateTime={featured.date}>{dateLabel}</time>}
                    {featured.location && <span>{featured.location}</span>}
                    {featured.eventType && <span>{featured.eventType}</span>}
                  </div>
                )}
                {featured.ctaUrl && <div className="mt-8"><PrimaryButton href={featured.ctaUrl}>{featured.ctaLabel?.trim() || 'View Event'}</PrimaryButton></div>}
              </div>
            </section>
          )}

          {archive.length > 0 && <section id="event-archive" aria-labelledby="event-archive-title" className="mx-auto max-w-[1240px] px-6 py-24 lg:px-10 lg:py-32">
            <div ref={archiveIntroRef} className="relative mb-16 md:pr-16 lg:pr-24">
              <h2 id="event-archive-title" className="dd-h2 font-medium"><SplitWords>Events that brought people together</SplitWords></h2>
              <ScrubText
                className="mt-8 max-w-5xl text-[clamp(1.6rem,3.2vw,2.75rem)] font-normal leading-[1.32] tracking-[-0.02em] text-white/90"
                minOpacity={.62}
                parts={[
                  'Explore selected Digital Den events',
                  { glyph: <Glyph name="ring" /> },
                  'designed to connect',
                  { underline: 'founders, companies, institutions,' },
                  'experts and partners',
                  { glyph: <Glyph name="clover" /> },
                  'around ideas, challenges and',
                  { underline: 'opportunities that matter.' },
                  { glyph: <Glyph name="sun" /> },
                ]}
              />
              <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden flex-col items-end justify-between py-2 md:flex lg:right-4">
                {Array.from({ length: 28 }, (_, index) => (
                  <span key={index} className={`h-px bg-white/25 ${index % 7 === 0 ? 'w-3' : 'w-1.5'}`} />
                ))}
                <span
                  className="absolute -left-2.5 hidden h-0 w-0 -translate-y-1/2 border-y-[4px] border-r-[6px] border-y-transparent border-r-purple-200 motion-safe:block"
                  style={{ top: `${archiveProgress * 100}%` }}
                />
              </div>
            </div>

            {archive.map((event) => (
              <article key={event.slug} className="grid min-h-svh content-center gap-8 py-10 md:py-14 lg:gap-10 lg:py-20">
                <div className="grid gap-5 md:grid-cols-12 md:items-end md:gap-8 lg:gap-12">
                  <div className="md:col-span-7">
                    <p className="text-xs font-medium uppercase tracking-[.2em] text-purple-200">{event.type}</p>
                    <h3 className="dd-h2 mt-3 max-w-[23ch] font-medium">{event.title}</h3>
                    <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm text-white/65">
                      <time dateTime={event.date} className="text-base font-medium text-white/90">{eventDateFormat.format(new Date(event.date))}</time>
                      <span>{event.location}</span>
                    </div>
                  </div>
                  <div className="md:col-span-5">
                    <p className="max-w-[42ch] text-lg leading-relaxed text-white/75">{event.description}</p>
                    <details className="group mt-5">
                      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-full border border-purple-300/30 px-4 text-sm font-medium text-purple-100 transition-colors hover:bg-purple-300/10 [&::-webkit-details-marker]:hidden">
                        <span className="group-open:hidden">View Event</span>
                        <span className="hidden group-open:inline">Hide event details</span>
                        <span aria-hidden="true" className="text-base group-open:rotate-45">+</span>
                      </summary>
                      <div className="mt-4 space-y-3 border-l border-purple-300/30 pl-4 text-sm leading-relaxed text-white/75">
                        {event.recap && <p>{event.recap}</p>}
                        {event.partners && <p>With support from {event.partners}.</p>}
                        <Link href={`/events/${event.slug}`} className="inline-flex items-center gap-2 text-purple-200 underline underline-offset-4">
                          Read the full recap <ArrowUpRight size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    </details>
                  </div>
                </div>
                <ClipImage
                  src={event.image}
                  alt={event.imageAlt || ""}
                  video={event.video}
                  sizes="(max-width: 1240px) calc(100vw - 3rem), 1160px"
                  className={`aspect-[16/10] w-full bg-[#141217] after:pointer-events-none after:absolute after:inset-0 after:bg-gradient-to-t after:from-black/40 after:to-transparent [&_img]:saturate-[.85] ${event.imageFit === 'contain' ? '[&_img]:object-contain' : ''}`}
                />
              </article>
            ))}
          </section>}

          {/* ─── KINETIC TYPE ─── */}
          <section aria-hidden="true" className="overflow-hidden py-20 motion-reduce:hidden">
            <ScrollMarquee distance={25} className="text-[clamp(4rem,11vw,11rem)] font-normal leading-[1] tracking-[-0.05em]">
              {Array.from({ length: 3 }).map((_, i) => (
                <span key={i} className="inline-flex items-center pr-[0.4em]">
                  Get notified
                  <Glyph name="sun" className="mx-[0.3em] h-[0.7em] w-[0.7em]" />
                </span>
              ))}
            </ScrollMarquee>
            <ScrollMarquee direction={-1} distance={25} className={`text-[clamp(4rem,11vw,11rem)] leading-[1.05] ${italic}`}>
              {Array.from({ length: 3 }).map((_, i) => (
                <span key={i} className="inline-flex items-center pr-[0.4em]">
                  pure signal
                  <Glyph name="spark" className="mx-[0.3em] h-[0.45em] w-[0.45em]" />
                </span>
              ))}
            </ScrollMarquee>
          </section>

          <section
            aria-labelledby="events-closing-title"
            className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_50%_100%,rgba(115,60,199,.18),transparent_65%)] px-6 py-24 text-center sm:py-32 lg:py-40"
          >
            <h2
              id="events-closing-title"
              data-plain
              className="mx-auto max-w-5xl text-balance text-[clamp(2.75rem,8vw,7.5rem)] font-medium leading-[1.05] tracking-[-0.055em]"
            >
              See what’s <em className="font-normal text-purple-200">next</em>
            </h2>
            <p className="mx-auto mt-7 max-w-lg text-base leading-relaxed text-white/75 sm:text-lg">
              Explore upcoming opportunities to engage with Digital Den.
            </p>
            <div className="mt-8"><PrimaryButton href="/opportunities">Explore Opportunities</PrimaryButton></div>
          </section>

        </div>
      )}
    </PageShell>
  );
}
