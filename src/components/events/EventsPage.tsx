'use client';

import { useEffect, useRef, useState } from 'react';
import { PrimaryButton } from '@/components/site/ui';
import type { FeaturedEvent } from '@/lib/sitePagesSanity';
import type { ArchiveEvent } from '@/lib/eventArchive';
import PageShell from '@/components/site/PageShell';
import FlutedShader from './FlutedShader';
import EventShowcase from './EventShowcase';
import { CharReveal, ClipImage, ContinuousMarquee } from './motion';
import { gsap } from '@/lib/gsap';
import { useLoaderDone } from '@/components/site/SiteLoader';

// Mirrors the Partners page intro (size, colour, width, spacing and word reveal).
// Key phrases get the same white → lilac → purple ombré as the Services intro.
const introParts: { text: string; emphasis?: boolean }[] = [
  { text: 'Explore selected Digital Den events that bring' },
  { text: 'founders, companies, institutions, experts and partners', emphasis: true },
  { text: 'together around' },
  { text: 'ideas, challenges and opportunities', emphasis: true },
  { text: 'that matter.' },
];
const introAccent =
  'bg-[linear-gradient(100deg,#ffffff_8%,#e4d5ff_52%,#c4a0ff_100%)] bg-clip-text text-transparent';

function EventsIntro({ parts }: { parts: typeof introParts }) {
  const paragraph = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const element = paragraph.current;
    if (!element) return;

    const motion = gsap.matchMedia();
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from(element.querySelectorAll('[data-intro-word]'), {
        opacity: 0,
        y: 16,
        filter: 'blur(8px)',
        duration: 0.65,
        stagger: 0.04,
        ease: 'power2.out',
        clearProps: 'opacity,transform,filter',
        scrollTrigger: { trigger: element, start: 'top 88%', once: true },
      });
    });
    return () => motion.revert();
  }, []);

  return (
    <section aria-label="About Digital Den events" data-noreveal className="grid min-h-[80svh] place-items-center bg-[#0b0b0c] px-6 py-[clamp(64px,10svh,112px)] text-center">
      <p ref={paragraph} className="max-w-[34ch] text-pretty text-[clamp(28px,3.2vw,44px)] leading-[1.3] text-[#c6c1cd]">
        {parts.map(({ text, emphasis }, index) => (
          <span key={text} className={emphasis ? 'font-semibold' : undefined}>
            {index > 0 && ' '}
            {text.split(/(\s+)/).map((word, position) =>
              /^\s+$/.test(word) ? word : (
                <span key={position} data-intro-word className={`inline-block ${emphasis ? introAccent : ''}`}>{word}</span>
              ),
            )}
          </span>
        ))}
      </p>
    </section>
  );
}

const italic = 'italic font-light tracking-[-0.035em]';

const eventDateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

export default function EventsPage({ featured, archive, stripNames: cmsStripNames = [] }: { featured: FeaturedEvent | null; archive: ArchiveEvent[]; stripNames?: string[] }) {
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
  const reelHref = featured?.ctaUrl;
  const stripNames = cmsStripNames.length > 0 ? cmsStripNames : [...new Set(archive.map((event) => event.title))];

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

          {/* ─── INTRO: same treatment as the Partners intro ─── */}
          <EventsIntro parts={introParts} />

          {/* ─── FULL-SCREEN REEL ─── */}
          <section className="relative grid min-h-[max(100svh,560px)] grid-rows-[1fr_auto] overflow-hidden" {...(featured ? { 'aria-labelledby': 'events-reel-title' } : { 'aria-label': 'Digital Den events in motion' })}>
            <div className="absolute inset-0">
              <ClipImage
                src={featured?.image || '/images/events/reel-poster.jpg'}
                video={featured?.video || (featured?.image ? undefined : '/videos/events-summit.mp4')}
                alt={featured?.imageAlt || ''}
                // Default reel: grayscale, and zoomed 1.16x from the left edge so the generator
                // mark in its bottom-right corner (x ≈ 88.5–92.5%) never shows at any aspect ratio.
                className={`h-full w-full ${featured?.image || featured?.video ? '' : 'grayscale [&_video]:origin-left [&_video]:scale-[1.16]'}`}
              />
            </div>
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/30" />
            <div className="relative min-w-0 self-center py-10">
              {featured && <h2 id="events-reel-title" data-plain className="sr-only">{featured.title}</h2>}
              {stripNames.length > 0 && (
                <div aria-hidden="true">
                <ContinuousMarquee speed={120} className="text-[clamp(3.5rem,10vw,10rem)] leading-[1.05] tracking-[-0.05em]">
                  {[...stripNames, ...stripNames].map((name, index) => (
                    <span key={`${name}-${index}`} className="inline-flex items-center">
                      {name}
                      <span className="mx-[0.4em] inline-block size-[0.4em] rounded-full bg-white" />
                    </span>
                  ))}
                </ContinuousMarquee>
                </div>
              )}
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

          {/* ─── EVENT ARCHIVE: index + photo stage ─── */}
          <EventShowcase events={archive} />

          {/* ─── CLOSING CTA ─── */}
          <section aria-labelledby="events-closing-title" className="mx-auto max-w-[1240px] px-6 pb-32 pt-24 lg:px-10 lg:pb-40">
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
              <h2 id="events-closing-title" data-plain className={`dd-h2 ${italic}`}>See what’s next</h2>
              <PrimaryButton href="/opportunities">Explore Opportunities</PrimaryButton>
            </div>
          </section>

        </div>
      )}
    </PageShell>
  );
}
