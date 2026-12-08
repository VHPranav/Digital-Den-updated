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
import { CharReveal, ClipImage, useScrollProgress } from './motion';
import { useLoaderDone } from '@/components/site/SiteLoader';

const italic = 'italic font-light tracking-[-0.035em]';
const eventFormats = ['Roundtables', 'Demo Days', 'Workshops', 'Matchmaking', 'Networking', 'International Gatherings'];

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
  const [closingRef, closingProgress] = useScrollProgress<HTMLElement>({ start: 1, end: 0.35 });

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
            <section className="relative grid min-h-[100svh] items-end overflow-hidden" aria-labelledby="featured-event-title">
              <div className="absolute inset-0">
                <ClipImage
                  src={featured.image || '/images/events/reel-poster.jpg'}
                  video={featured.video || (featured.image ? undefined : '/videos/events-summit.mp4')}
                  alt={featured.image ? featured.imageAlt || '' : ''}
                  className={`h-full w-full ${featured.image || featured.video ? '' : 'grayscale'}`}
                />
              </div>
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/25" />
              <div className="relative mx-auto w-full max-w-[1240px] px-6 py-20 lg:px-10 lg:py-28">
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
            <div className="mb-16 max-w-3xl">
              <h2 id="event-archive-title" className="dd-h2 font-medium"><SplitWords>Events that brought people together</SplitWords></h2>
              <p className="mt-6 text-lg leading-relaxed text-white/70">
                Explore selected Digital Den events designed to connect founders, companies, institutions, experts and partners around ideas, challenges and opportunities that matter.
              </p>
            </div>

            {archive.map((event, index) => (
              <article
                key={event.slug}
                className={`grid min-h-svh content-center items-center gap-8 py-10 md:py-14 lg:gap-14 lg:py-20 ${index % 2 === 0 ? 'md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]' : 'md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]'}`}
              >
                <div className={index % 2 !== 0 ? 'md:order-last' : undefined}>
                  <p className="text-xs font-medium uppercase tracking-[.2em] text-purple-200">{event.type}</p>
                  <h3 className="dd-h3 mt-3 font-medium">{event.title}</h3>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/65">
                    <time dateTime={event.date}>{eventDateFormat.format(new Date(event.date))}</time>
                    <span>{event.location}</span>
                  </div>
                  <p className="mt-4 max-w-2xl leading-relaxed text-white/75">{event.description}</p>
                  <details className="group mt-5">
                    <summary className="inline-flex cursor-pointer list-none items-center gap-3 text-sm font-medium text-purple-200 underline-offset-4 hover:underline">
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
                <ClipImage
                  src={event.image}
                  alt={event.imageAlt || ""}
                  video={event.video}
                  sizes="(max-width: 767px) calc(100vw - 3rem), (max-width: 1240px) 60vw, 664px"
                  className="aspect-[16/10] w-full bg-[#141217] after:pointer-events-none after:absolute after:inset-0 after:bg-gradient-to-t after:from-black/40 after:to-transparent [&_img]:saturate-[.85]"
                />
              </article>
            ))}
          </section>}

          <section aria-labelledby="events-formats" className="mx-auto max-w-[1240px] px-6 pb-12 lg:px-10">
            <div className="flex flex-wrap items-baseline gap-x-8 gap-y-4 border-t border-white/10 pt-7">
              <h2 id="events-formats" data-plain className="text-xs font-medium uppercase tracking-[.22em] text-purple-200">
                What We Organize
              </h2>
              <ul role="list" className="flex flex-wrap gap-x-5 gap-y-3 text-sm text-white/75">
                {eventFormats.map((format) => <li key={format}>{format}</li>)}
              </ul>
            </div>
          </section>

          <section
            ref={closingRef}
            aria-labelledby="events-closing-title"
            className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_50%_100%,rgba(115,60,199,.18),transparent_65%)] px-6 py-24 text-center sm:py-32 lg:py-40"
          >
            <h2
              id="events-closing-title"
              data-plain
              className="mx-auto max-w-5xl text-balance text-[clamp(2.75rem,8vw,7.5rem)] font-medium leading-[1.05] tracking-[-0.055em] motion-safe:translate-y-(--closing-offset)"
              style={{ '--closing-offset': `${(1 - closingProgress) * 36}px` } as React.CSSProperties}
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
