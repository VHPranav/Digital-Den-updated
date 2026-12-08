'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useInView } from '@/hooks/use-in-view';
import Link from 'next/link';
import { PrimaryButton } from '@/components/site/ui';
import type { FeaturedEvent } from '@/lib/sitePagesSanity';
import type { ArchiveEvent } from '@/lib/eventArchive';
import PageShell from '@/components/site/PageShell';
import FlutedShader from './FlutedShader';
import { CharReveal, ClipImage, EventMarquee, ScrollMarquee, ScrubText, useScrollProgress } from './motion';
import { useLoaderDone } from '@/components/site/SiteLoader';
import { useImmediateScroll } from '@/components/SmoothScroll';

function Glyph({ name, className = 'h-[0.8em] w-[0.8em]' }: { name: 'ring' | 'clover' | 'sun' | 'spark' | 'asterisk'; className?: string }) {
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
    default:
      return (
        <svg {...common} fill="#a855f7">
          {[0, 45, 90, 135].map((r) => (
            <rect key={r} x="10" y="1" width="4" height="22" rx="2" transform={`rotate(${r} 12 12)`} />
          ))}
        </svg>
      );
  }
}

function Counter({ to }: { to: number }) {
  const [ref, inView] = useInView({ triggerOnce: true, rootMargin: '-60px' });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let f = 0;
    const s = performance.now();
    const tick = (n: number) => {
      const t = Math.min((n - s) / 1400, 1);
      setV(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) f = requestAnimationFrame(tick);
    };
    f = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(f);
  }, [inView, to]);
  return <span ref={ref}>
    <span aria-hidden="true" className="motion-reduce:hidden">{String(v).padStart(2, '0')}</span>
    <span className="sr-only motion-reduce:not-sr-only">{String(to).padStart(2, '0')}</span>
  </span>;
}

function Ruler({ progress }: { progress: number }) {
  return (
    <div className="pointer-events-none absolute right-6 lg:right-10 top-0 bottom-0 hidden md:flex flex-col justify-between py-2" aria-hidden="true">
      {Array.from({ length: 28 }).map((_, i) => (
        <span key={i} className={`h-px bg-white/25 ${i % 7 === 0 ? 'w-3' : 'w-1.5'}`} />
      ))}
      <span
        className="absolute -left-2.5 h-0 w-0 border-y-[4px] border-r-[6px] border-y-transparent border-r-white transition-[top] duration-150 motion-reduce:hidden"
        style={{ top: `${progress * 100}%` }}
      />
    </div>
  );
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
  const [scrubRef, scrubProgress] = useScrollProgress<HTMLDivElement>({ start: .85, end: .45 });
  const [activeEvent, setActiveEvent] = useState<string | null>(null);
  const scrollImmediately = useImmediateScroll();
  const previewAnchor = useRef<{ button: HTMLButtonElement; top: number } | null>(null);

  function openEvent(slug: string, button: HTMLButtonElement) {
    if (activeEvent === slug) return;
    previewAnchor.current = { button, top: button.getBoundingClientRect().top };
    setActiveEvent(slug);
  }

  useLayoutEffect(() => {
    const anchor = previewAnchor.current;
    if (!anchor) return;
    previewAnchor.current = null;
    // Keep the selected row in place when an earlier preview collapses.
    const offset = anchor.button.getBoundingClientRect().top - anchor.top;
    if (offset) scrollImmediately(window.scrollY + offset);
  }, [activeEvent, scrollImmediately]);
  const stats = [
    { value: archive.length, unit: 'Events', caption: 'Selected events in the archive' },
    { value: new Set(archive.map((event) => event.type)).size, unit: 'Formats', caption: 'Event formats represented' },
    { value: new Set(archive.map((event) => event.date.slice(0, 4))).size, unit: 'Years', caption: 'Calendar years represented' },
    { value: new Set(archive.map((event) => event.location).filter(Boolean)).size, unit: 'Settings', caption: 'Locations and online settings in the archive' },
  ];
  const reelTitle = featured?.title || 'Relive the events';
  const reelHref = featured?.ctaUrl;

  return (
    <PageShell minimalFooter>
      {() => (
        <div className="bg-[#0b0b0c]">
          {/* ─── HERO: fluted-glass shader + staggered mixed type ─── */}
          <section className="relative grid min-h-svh overflow-hidden" aria-labelledby="events-hero-title">
            <div className="absolute inset-0">
              <FlutedShader />
            </div>
            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#0b0b0c] via-[#0b0b0c]/70 to-transparent" />

            <div className="relative z-10 mx-auto grid w-fit max-w-full px-6 pb-10 pt-28 md:px-10 md:pb-14">
              <div className="self-center">
                <p className="mb-6 text-[11px] font-medium tracking-[0.28em] text-purple-200">EVENTS</p>
                <h1 id="events-hero-title" data-plain aria-label="Where ideas, people and opportunities meet" className="dd-h1 flex max-w-full flex-col font-medium">
                  <CharReveal text="Where ideas, people" play={ready} delay={0.1} className="self-start" />{' '}
                  <CharReveal text="and opportunities meet" play={ready} delay={0.35} className={`self-end md:pl-[1.8em] ${italic}`} />
                </h1>
              </div>
            </div>
          </section>

          {/* ─── SCRUBBED MANIFESTO ─── */}
          <section className="relative mx-auto max-w-[1240px] px-6 pb-32 pt-28 md:pb-44 md:pt-40 lg:px-10" aria-label="About Digital Den events">
            <div ref={scrubRef} className="relative md:pr-16">
              <ScrubText
                className="text-[clamp(1.6rem,3.2vw,2.75rem)] font-normal leading-[1.32] tracking-[-0.02em]"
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
              <Ruler progress={scrubProgress} />
            </div>
          </section>

          {/* ─── FULL-SCREEN REEL ─── */}
          <section className="relative grid min-h-[max(100svh,560px)] grid-rows-[1fr_auto] overflow-hidden" aria-labelledby="events-reel-title">
            <div className="absolute inset-0">
              <ClipImage
                src={featured?.image || '/images/events/reel-poster.jpg'}
                video={featured?.video || (featured?.image ? undefined : '/videos/events-summit.mp4')}
                alt={featured?.imageAlt || ''}
                className={`h-full w-full ${featured?.image || featured?.video ? '' : 'grayscale'}`}
              />
            </div>
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/30" />
            <div className="relative min-w-0 self-center py-10">
              <h2 id="events-reel-title" data-plain className="dd-h2 mx-auto px-6 text-center motion-safe:sr-only">{reelTitle}</h2>
              <div aria-hidden="true" className="motion-reduce:hidden">
                <ScrollMarquee distance={35} className="text-[clamp(4rem,13vw,13rem)] leading-[0.95] tracking-[-0.05em]">
                  {Array.from({ length: 3 }, (_, index) => (
                    <span key={index} className="inline-flex items-center">
                      {featured ? reelTitle : <>Relive the <span className={`${italic} ml-[0.25em]`}>events</span></>}
                      <span className="mx-[0.35em] inline-block size-[0.55em] rounded-full bg-white" />
                    </span>
                  ))}
                </ScrollMarquee>
              </div>
            </div>
            <div className="relative row-start-2 px-6 pb-10 lg:px-10">
              {featured && (
                <>
                  <p className="text-xs font-medium uppercase tracking-[0.3em] text-purple-200">Featured Event</p>
                  <p className="mt-2 text-lg font-medium">{featured.title}</p>
                  {featured.description && <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/80">{featured.description}</p>}
                  {(dateLabel || featured.location || featured.eventType) && (
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-white/75">
                      {dateLabel && <time dateTime={featured.date}>{dateLabel}</time>}
                      {featured.location && <span>{featured.location}</span>}
                      {featured.eventType && <span>{featured.eventType}</span>}
                    </div>
                  )}
                  {reelHref && <div className="mt-5"><PrimaryButton href={reelHref}>{featured.ctaLabel?.trim() || 'View Event'}</PrimaryButton></div>}
                </>
              )}
            </div>
          </section>

          {/* ─── STATS ─── */}
          <section className="mx-auto max-w-[1240px] px-6 py-32 lg:px-10">
            <div className="grid grid-cols-2 lg:grid-cols-4">
              {stats.map((s, i) => (
                <div key={s.unit} className={`border-l border-white/15 px-5 py-6 lg:px-6 ${i === 3 ? 'border-r' : i === 1 ? 'border-r lg:border-r-0' : ''}`}>
                  <div className="flex items-start gap-2">
                    <span className="text-[clamp(3.5rem,7vw,6rem)] font-normal leading-none tracking-[-0.05em] tabular-nums">
                      <Counter to={s.value} />
                    </span>
                    <span className="pt-2 text-xs text-white/70">{s.unit}</span>
                  </div>
                  <p className="mt-8 max-w-[12rem] text-white/50 text-[13px] leading-relaxed">{s.caption}</p>
                </div>
              ))}
            </div>
          </section>

          <section id="event-archive" className="scroll-mt-24 py-24 md:py-28" aria-labelledby="event-index-title">
            <div className="mx-auto mb-16 grid max-w-[1240px] gap-6 px-6 text-sm lg:grid-cols-3 lg:px-10">
              <h2 id="event-index-title" data-plain className="font-medium text-white">Event index</h2>
              <p className="max-w-sm text-white/60">Find recaps from events organized or co-organized by Digital Den.</p>
            </div>
            {archive.length > 0 ? (
              <ul className="[overflow-anchor:none]">
                {archive.map((event, index) => {
                  const active = activeEvent === event.slug;
                  const panelId = `event-preview-${event.slug}`;
                  const dateLabel = eventDateFormat.format(new Date(event.date));
                  const glyph = (['sun', 'spark', 'asterisk'] as const)[index % 3];

                  return (
                    <li key={event.slug}>
                      <h3 data-plain>
                        <button
                          type="button"
                          id={`${panelId}-trigger`}
                          aria-expanded={active}
                          aria-controls={panelId}
                          className="grid w-full cursor-pointer items-center gap-2 px-6 py-6 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-purple-300 lg:grid-cols-[10rem_minmax(0,1fr)_12rem] lg:gap-4 lg:px-16 lg:py-10"
                          onPointerEnter={(e) => {
                            if (e.pointerType === 'mouse') openEvent(event.slug, e.currentTarget);
                          }}
                          onFocus={(e) => {
                            if (e.currentTarget.matches(':focus-visible')) openEvent(event.slug, e.currentTarget);
                          }}
                          onClick={(e) => openEvent(event.slug, e.currentTarget)}
                        >
                          <time dateTime={event.date} className="text-[13px] text-white/65">{dateLabel}</time>
                          <span className={`flex items-center gap-[.2em] text-[clamp(2rem,5.8vw,6.25rem)] font-normal uppercase leading-[1.02] tracking-[-.035em] transition-colors lg:justify-center ${active ? 'text-white' : activeEvent ? 'text-white/45' : 'text-white/65'}`}>
                            <Glyph name={glyph} className="size-[.62em] shrink-0" />
                            <span className="min-w-0 [overflow-wrap:anywhere]">{event.title}</span>
                          </span>
                          <span className="text-[13px] text-white/65 lg:text-right">{event.location}</span>
                        </button>
                      </h3>
                      <div id={panelId} role="region" aria-labelledby={`${panelId}-trigger`} hidden={!active}>
                        {active && (
                          <div className="mx-auto grid max-w-[1240px] gap-8 px-6 pb-12 pt-8 lg:gap-10 lg:px-10">
                            <div className="grid gap-5 md:grid-cols-12 md:items-end md:gap-8 lg:gap-12">
                              <div className="md:col-span-7">
                                <p className="text-xs font-medium uppercase tracking-[.2em] text-purple-200">{event.type}</p>
                                <p className="dd-h2 mt-3 max-w-[23ch] font-medium">{event.title}</p>
                                <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm text-white/65">
                                  <time dateTime={event.date} className="text-base font-medium text-white/90">{dateLabel}</time>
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
                              alt={event.imageAlt || ''}
                              video={event.video}
                              revealFrom="top"
                              sizes="(max-width: 1240px) calc(100vw - 3rem), 1160px"
                              className={`aspect-[16/10] w-full bg-[#141217] after:pointer-events-none after:absolute after:inset-0 after:bg-gradient-to-t after:from-black/40 after:to-transparent [&_img]:saturate-[.85] ${event.imageFit === 'contain' ? '[&_img]:object-contain' : ''}`}
                            />
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="mx-auto max-w-[1240px] px-6 text-white/65 lg:px-10">Event recaps will appear here once published.</p>}
          </section>

          {/* ─── KINETIC TYPE ─── */}
          {archive.length > 0 && <section aria-hidden="true" className="overflow-hidden py-20 motion-reduce:hidden">
            <EventMarquee className="text-[clamp(4rem,11vw,11rem)] font-normal leading-[1] tracking-[-0.05em]">
              {[...archive, ...archive].map((event, index) => (
                <span key={`${event.slug}-${index}`} className="inline-flex items-center pr-[0.4em]">
                  {event.title}
                  <Glyph name="sun" className="mx-[0.3em] h-[0.7em] w-[0.7em]" />
                </span>
              ))}
            </EventMarquee>
            <EventMarquee direction={-1} className={`text-[clamp(4rem,11vw,11rem)] leading-[1.05] ${italic}`}>
              {[...archive].reverse().concat([...archive].reverse()).map((event, index) => (
                <span key={`${event.slug}-${index}`} className="inline-flex items-center pr-[0.4em]">
                  {event.title}
                  <Glyph name="spark" className="mx-[0.3em] h-[0.45em] w-[0.45em]" />
                </span>
              ))}
            </EventMarquee>
          </section>}

          {/* ─── CLOSING CTA ─── */}
          <section aria-labelledby="events-closing-title" className="mx-auto max-w-[1240px] px-6 pb-32 pt-24 lg:px-10 lg:pb-40">
            <h2 id="events-closing-title" data-plain className={`dd-h2 ${italic}`}>See what’s next</h2>
            <div className="mt-10 grid items-end gap-6 lg:grid-cols-2">
              <p className="max-w-lg text-base leading-relaxed text-white/75">Explore upcoming opportunities to engage with Digital Den.</p>
              <div className="lg:justify-self-end"><PrimaryButton href="/opportunities">Explore Opportunities</PrimaryButton></div>
            </div>
          </section>

        </div>
      )}
    </PageShell>
  );
}
