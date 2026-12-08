'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import PageShell from '@/components/site/PageShell';
import { Container } from '@/components/site/ui';
import type { ArchiveEvent } from '@/lib/eventArchive';
import { EventMarquee } from './motion';

const formatDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

export default function EventRecapPage({ event, related }: { event: ArchiveEvent; related: ArchiveEvent[] }) {
  return (
    <PageShell minimalFooter>
      {() => (
        <Container className="pb-24 pt-28 sm:pt-36 lg:pb-32">
          <Link href="/events#event-archive" className="inline-flex items-center gap-2 text-sm text-purple-200 hover:text-white">
            <ArrowLeft size={16} aria-hidden="true" /> Event archive
          </Link>

          <article className="mt-8" aria-labelledby="recap-title">
            <header data-noreveal className="grid items-center gap-9 pb-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
              <div>
                <p className="text-xs font-medium uppercase tracking-[.22em] text-purple-200">{event.type}</p>
                <h1 id="recap-title" data-plain className="dd-h2 mt-4 text-balance font-medium">{event.title}</h1>
                <p className="mt-5 max-w-md text-base leading-relaxed text-white/70">{event.description}</p>
                <div className="mt-7 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/75">
                  <time dateTime={event.date}>{formatDate.format(new Date(event.date))}</time>
                  <span>{event.location}</span>
                </div>
              </div>
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#141217]">
                <Image src={event.image} alt={event.imageAlt || ""} fill preload sizes="(max-width: 1023px) 100vw, 640px" className={event.imageFit === 'contain' ? 'object-contain' : 'object-cover'} />
              </div>
            </header>

            <div className={`grid gap-10 py-14 lg:gap-16 lg:py-20 ${event.partners || (event.url && event.ctaLabel) ? 'lg:grid-cols-[minmax(0,3fr)_minmax(0,7fr)]' : ''}`}>
              {(event.partners || (event.url && event.ctaLabel)) && (
                <aside aria-label="Event information" className="space-y-4 text-sm leading-relaxed text-white/65">
                  {event.partners && <p><span className="block font-medium text-white">With support from</span>{event.partners}</p>}
                  {event.url && event.ctaLabel && (
                    <a href={event.url} className="inline-flex items-center gap-2 text-purple-200 underline underline-offset-4">
                      {event.ctaLabel} <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                  )}
                </aside>
              )}
              <div className="max-w-[66ch] space-y-10">
                {event.sections.length === 0 && event.recap && <p className="text-base leading-[1.8] text-white/75 sm:text-lg">{event.recap}</p>}
                {event.sections.map(({ title, body }, index) => (
                  <div key={index} className="space-y-4">
                    {title && <h2 className="dd-h3 font-medium">{title}</h2>}
                    {body.split(/\r?\n\s*\r?\n/).map((paragraph, paragraphIndex) => (
                      <p key={paragraphIndex} className="whitespace-pre-line text-base leading-[1.8] text-white/75 sm:text-lg">{paragraph}</p>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            {event.gallery && event.gallery.length > 0 && (
              <section aria-labelledby="recap-gallery" className="mb-14">
                <h2 id="recap-gallery" className="dd-h3 mb-6 font-medium">Event photos</h2>
                <div className="grid gap-5 sm:grid-cols-2">
                  {event.gallery.map(({ src, alt }, i) => (
                    <div key={`${src}-${i}`} className="relative aspect-[4/3] overflow-hidden rounded-xl">
                      <Image src={src} alt={alt || ''} fill sizes="(max-width: 639px) 100vw, 560px" className="object-cover" />
                    </div>
                  ))}
                </div>
              </section>
            )}
          </article>

          {related.length > 0 && <section aria-labelledby="more-events" className="pt-12">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h2 id="more-events" className="dd-h3 font-medium">More from Digital Den Events</h2>
              <Link href="/events#event-archive" className="inline-flex items-center gap-2 text-sm text-purple-200">
                Explore the archive <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div aria-hidden="true" className="my-8 motion-reduce:hidden">
              <EventMarquee className="text-[clamp(2.5rem,6vw,5rem)] font-light leading-tight tracking-[-.04em] text-purple-200/80">
                {related.map((item) => (
                  <span key={item.slug} className="inline-flex items-center">
                    {item.title}<span className="mx-[.4em] size-[.12em] rounded-full bg-purple-300" />
                  </span>
                ))}
              </EventMarquee>
            </div>
            <div className="mt-7 grid gap-8 sm:grid-cols-2">
              {related.map((item) => (
                <Link key={item.slug} href={`/events/${item.slug}`} className="group block">
                  <div className="relative aspect-[16/10] overflow-hidden bg-[#141217]">
                    <Image src={item.image} alt={item.imageAlt || ''} fill sizes="(max-width: 639px) 100vw, 560px" className={`${item.imageFit === 'contain' ? 'object-contain' : 'object-cover'} motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-[1.025]`} />
                  </div>
                  <p className="mt-5 text-xs uppercase tracking-[.18em] text-purple-200">{item.type}</p>
                  <div className="mt-2 flex items-start justify-between gap-4">
                    <h3 className="text-xl font-medium leading-snug">{item.title}</h3>
                    <ArrowUpRight size={18} className="mt-1 shrink-0 text-purple-200" aria-hidden="true" />
                  </div>
                  <time dateTime={item.date} className="mt-2 block text-sm text-white/65">{formatDate.format(new Date(item.date))}</time>
                </Link>
              ))}
            </div>
          </section>}
        </Container>
      )}
    </PageShell>
  );
}
