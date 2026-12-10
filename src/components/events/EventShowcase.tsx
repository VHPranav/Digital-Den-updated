'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { PrimaryButton } from '@/components/site/ui';
import type { ArchiveEvent } from '@/lib/eventArchive';
import { gsap } from '@/lib/gsap';

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });
const formatDate = (date: string) => dateFormat.format(new Date(date));

/**
 * One event visual with the shared archive treatment: consistent crop, soft grade and a dark fade.
 * Graphics (imageFit "contain") sit whole on a blurred, darkened copy of themselves so they
 * still read as part of the same set as the photographs.
 */
function EventVisual({ event, sizes, priority = false, playVideo = false }: {
  event: ArchiveEvent;
  sizes: string;
  priority?: boolean;
  playVideo?: boolean;
}) {
  const contain = event.imageFit === 'contain';
  return (
    <>
      {contain && (
        <Image src={event.image} alt="" aria-hidden fill sizes="40vw" className="scale-110 object-cover opacity-60 blur-2xl brightness-50" />
      )}
      {playVideo && event.video ? (
        <video src={event.video} poster={event.image} autoPlay muted loop playsInline preload="metadata" aria-label={event.imageAlt || event.title} className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <Image
          src={event.image}
          alt={event.imageAlt || ''}
          fill
          sizes={sizes}
          priority={priority}
          className={contain ? 'object-contain p-[6%] drop-shadow-2xl' : 'object-cover saturate-[.85]'}
        />
      )}
    </>
  );
}

function EventDrawer({ event, onClose }: { event: ArchiveEvent; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const closing = useRef<gsap.core.Timeline | null>(null);
  const titleId = `event-drawer-${event.slug}`;

  useEffect(() => {
    const modal = dialog.current;
    if (!modal) return;
    const root = document.documentElement;
    const body = document.body;
    const previousRoot = root.style.overflow;
    const previousBody = body.style.overflow;
    root.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    modal.showModal();
    closeButton.current?.focus({ preventScroll: true });

    const motion = gsap.context(() => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      gsap.fromTo(panel.current, { xPercent: 100 }, { xPercent: 0, duration: reduced ? 0 : 0.55, ease: 'power3.out' });
      gsap.fromTo(backdrop.current, { opacity: 0 }, { opacity: 1, duration: reduced ? 0 : 0.4 });
    }, modal);

    return () => {
      closing.current?.kill();
      motion.revert();
      modal.close();
      root.style.overflow = previousRoot;
      body.style.overflow = previousBody;
    };
  }, []);

  function close() {
    if (closing.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onClose();
      return;
    }
    closing.current = gsap.timeline({ onComplete: onClose })
      .to(panel.current, { xPercent: 100, duration: 0.38, ease: 'power3.in', overwrite: true }, 0)
      .to(backdrop.current, { opacity: 0, duration: 0.38, overwrite: true }, 0);
  }

  const externalUrl = event.url?.startsWith('https://') ? event.url : undefined;

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      data-lenis-prevent
      data-noreveal
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-clip bg-transparent p-0 text-white backdrop:bg-transparent"
      onCancel={(e) => { e.preventDefault(); close(); }}
    >
      <div ref={backdrop} aria-hidden="true" className="absolute inset-0 bg-black/65 backdrop-blur-md" onClick={close} />
      <div ref={panel} className="absolute inset-y-0 right-0 w-full max-w-[760px] overflow-y-auto overscroll-contain border-l border-white/12 bg-[#0b0b0c] px-6 pb-16 pt-6 sm:px-10 lg:px-14 [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-4 [&_:focus-visible]:outline-purple-300">
        <button
          ref={closeButton}
          type="button"
          onClick={close}
          className="ml-auto flex cursor-pointer items-center gap-3 rounded-full border border-white/25 px-4 py-2 text-[13px] transition-colors hover:bg-white/10"
        >
          Close <span aria-hidden="true">×</span>
        </button>

        <p className="mt-8 text-[11px] font-medium uppercase tracking-[.24em] text-purple-200">{event.type}</p>
        <h2 id={titleId} data-plain className="dd-h2 mt-3 font-medium">{event.title}</h2>
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/65">
          <time dateTime={event.date} className="text-white/90">{formatDate(event.date)}</time>
          {event.location && <span>{event.location}</span>}
        </p>

        <div className="relative mt-8 aspect-[16/10] overflow-hidden bg-[#141217]">
          <EventVisual event={event} sizes="(max-width: 760px) 100vw, 760px" playVideo />
        </div>

        <p className="mt-8 text-lg leading-relaxed text-white/85">{event.description}</p>
        {event.recap && <p className="mt-4 leading-relaxed text-white/70">{event.recap}</p>}

        {event.sections.length > 0 && (
          <div className="mt-10 space-y-8 border-t border-white/10 pt-10">
            {event.sections.map((section, index) => (
              <div key={section.title || index}>
                {section.title && <h3 data-plain className="dd-h3 font-medium">{section.title}</h3>}
                <p className="mt-3 whitespace-pre-line leading-relaxed text-white/70">{section.body}</p>
              </div>
            ))}
          </div>
        )}

        {event.partners && (
          <div className="mt-10 border-t border-white/10 pt-8">
            <p className="text-[11px] font-medium uppercase tracking-[.24em] text-white/50">Partners</p>
            <p className="mt-3 leading-relaxed text-white/80">{event.partners}</p>
          </div>
        )}

        {event.gallery && event.gallery.length > 0 && (
          <div className="mt-10 border-t border-white/10 pt-8">
            <p className="text-[11px] font-medium uppercase tracking-[.24em] text-white/50">Photos</p>
            <ul className="mt-4 grid grid-cols-2 gap-3">
              {event.gallery.map((photo) => (
                <li key={photo.src} className="relative aspect-[4/3] overflow-hidden bg-[#141217]">
                  <Image src={photo.src} alt={photo.alt || ''} fill sizes="(max-width: 760px) 50vw, 360px" className="object-cover saturate-[.85]" />
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-5">
          {externalUrl && <PrimaryButton href={externalUrl}>{event.ctaLabel?.trim() || 'Visit event page'}</PrimaryButton>}
          <Link href={`/events/${event.slug}`} className="inline-flex items-center gap-2 text-sm font-medium text-white/80 transition-colors hover:text-white">
            Open full recap <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </dialog>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "A, B, and C" / "A and B" → ["A", "B", "C"] (commas first, so names containing "and" survive). */
function splitPartners(partners?: string) {
  if (!partners?.trim()) return [];
  const parts = partners.includes(',') ? partners.split(/\s*,\s*(?:and\s+)?/) : partners.split(/\s+and\s+/);
  return parts.map((part) => part.trim()).filter(Boolean);
}

/** Heading line that slides up into view (the reference's .ln / .ln__in). */
function RevealLine({ children, index = 0, shown }: { children: React.ReactNode; index?: number; shown: boolean }) {
  return (
    <span className="-my-[.1em] block overflow-hidden py-[.1em]">
      <span
        className="block transition-transform duration-[1300ms] ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:transform-none motion-reduce:transition-none"
        style={{ transform: shown ? 'none' : 'translate3d(0,108%,0)', transitionDelay: `${index * 90}ms` }}
      >
        {children}
      </span>
    </span>
  );
}

/**
 * Event archive, modelled 1:1 on the DOE "solution" section: a sticky panel (counter, visual,
 * name + step bars) on the left that follows the event being read in the list on the right.
 * Below 900px the panel becomes a short sticky bar above the list. "View event" opens the drawer.
 */
export default function EventShowcase({ events }: { events: ArchiveEvent[] }) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<ArchiveEvent | null>(null);
  const [headingShown, setHeadingShown] = useState(false);
  const openedBy = useRef<HTMLButtonElement | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  function openEvent(event: ArchiveEvent, button: HTMLButtonElement) {
    openedBy.current = button;
    setOpen(event);
  }

  useEffect(() => {
    if (!open && openedBy.current) {
      openedBy.current.focus({ preventScroll: true });
      openedBy.current = null;
    }
  }, [open]);

  useEffect(() => {
    const el = heading.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setHeadingShown(true);
        observer.disconnect();
      }
    }, { rootMargin: '0px 0px -12% 0px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The item crossing the middle of the viewport is the current one.
  useEffect(() => {
    const items = list.current?.querySelectorAll<HTMLElement>('[data-k]');
    if (!items?.length) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.k));
      });
    }, { rootMargin: '-50% 0px -50% 0px' });
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [events.length]);

  const tag = 'text-[12.5px] font-semibold uppercase tracking-[.13em]';

  return (
    <section id="event-archive" aria-labelledby="event-archive-title" className="scroll-mt-24 px-[clamp(20px,4vw,64px)] py-[clamp(110px,16vh,200px)] max-[900px]:py-[clamp(72px,10vh,96px)]">
      {/* sec__head: rule, then three tags */}
      <header className="mb-[clamp(48px,8vh,96px)] grid grid-cols-[1fr_2fr_2fr] gap-5 before:col-span-full before:mb-3.5 before:h-px before:bg-white/12 before:content-[''] max-[900px]:mb-10 max-[900px]:grid-cols-[auto_1fr]">
        <p className={tag}>( Archive )</p>
        <p className={tag}>Event archive</p>
        <p className={`${tag} justify-self-end text-right text-white/60 max-[900px]:hidden`}>{pad(events.length)} events</p>
      </header>

      <h2 ref={heading} id="event-archive-title" data-plain aria-label="Events that brought people together" className="dd-h1 font-medium">
        <RevealLine shown={headingShown}>Events that brought</RevealLine>
        <RevealLine shown={headingShown} index={1}><span className="font-light">people together</span></RevealLine>
      </h2>

      {events.length === 0 ? (
        <p className="mt-12 text-white/65">Event recaps will appear here once published.</p>
      ) : (
        <div className="mt-[clamp(40px,8vh,100px)] grid grid-cols-12 gap-5 max-[900px]:grid-cols-1 max-[900px]:gap-0">
          {/* Sticky image (the reference's pillars__stick), image only */}
          <div aria-hidden="true" className="sticky top-[92px] z-[1] col-span-5 h-[calc(100svh-124px)] max-[900px]:top-16 max-[900px]:col-span-1 max-[900px]:-mx-2 max-[900px]:h-[180px]">
            <div className="relative h-full overflow-hidden rounded-[24px] bg-[#141217] max-[900px]:rounded-[20px]">
              {events.map((event, index) => (
                <div
                  key={event.slug}
                  className={`absolute inset-0 transition-[opacity,scale] duration-700 ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none ${index === active ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0'}`}
                >
                  <EventVisual event={event} sizes="(max-width: 900px) 100vw, 40vw" priority={index === 0} />
                </div>
              ))}
            </div>
          </div>

          {/* pillars__list */}
          <div ref={list} className="col-span-6 col-start-7 max-[900px]:col-span-1 max-[900px]:col-start-1">
            {events.map((event, index) => {
              const partners = splitPartners(event.partners);
              const facts = [
                { value: event.type, label: 'Format' },
                { value: event.date.slice(0, 4), label: 'Year' },
                ...(partners.length ? [{ value: pad(partners.length), label: partners.length === 1 ? 'Partner' : 'Partners' }] : []),
              ];
              return (
                <article
                  key={event.slug}
                  data-k={index}
                  aria-labelledby={`event-${event.slug}-title`}
                  className="flex min-h-[82vh] flex-col justify-center gap-[18px] border-t border-white/12 py-[8vh] first:border-t-0 max-[900px]:min-h-0 max-[900px]:first:pt-7"
                >
                  <p className={`${tag} text-white/55`}>Event {pad(index + 1)}</p>
                  <h3 id={`event-${event.slug}-title`} data-plain className="dd-h2 font-medium">{event.title}</h3>
                  <p className="text-[clamp(34px,3.3vw,60px)] font-medium leading-[.95] tracking-[-.035em] text-purple-300">
                    <time dateTime={event.date}>{formatDate(event.date)}</time>
                    {event.location && (
                      <small className="mt-2.5 block text-[13.5px] font-semibold uppercase leading-snug tracking-[.1em] text-white/70">{event.location}</small>
                    )}
                  </p>
                  <p className="max-w-[600px] text-base leading-[1.6] text-white/70">{event.description}</p>
                  {event.recap && <p className="max-w-[600px] text-base leading-[1.6] text-white/70">{event.recap}</p>}

                  <ul className="grid max-w-[600px] rounded-[18px] border border-white/12 bg-[#141217] pb-[18px] pt-5" style={{ gridTemplateColumns: `repeat(${facts.length}, auto)` }}>
                    {facts.map((fact, factIndex) => (
                      <li key={fact.label} className={`px-[22px] max-[900px]:px-3.5 ${factIndex > 0 ? 'border-l border-white/12' : ''}`}>
                        <b className="block text-[clamp(22px,2.4vw,42px)] font-medium leading-none tracking-[-.035em] break-words">{fact.value}</b>
                        <span className="mt-1.5 block text-sm leading-[1.35] text-white/60">{fact.label}</span>
                      </li>
                    ))}
                  </ul>

                  {partners.length > 0 && (
                    <ul aria-label="Partners" className="flex max-w-[600px] flex-wrap gap-2">
                      {partners.map((partner) => (
                        <li key={partner} className="rounded-full border border-white/12 px-4 py-2.5 text-sm font-semibold text-white/85">{partner}</li>
                      ))}
                    </ul>
                  )}

                  <div className="pt-2">
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      aria-label={`View event: ${event.title}`}
                      onClick={(e) => openEvent(event, e.currentTarget)}
                      className="group inline-flex cursor-pointer items-center gap-3 rounded-full bg-white py-2 pl-6 pr-2 text-sm font-medium text-black transition-colors hover:bg-purple-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-300"
                    >
                      View event
                      <span className="flex size-8 items-center justify-center rounded-full bg-black text-white transition-transform duration-300 group-hover:rotate-45">
                        <ArrowUpRight className="size-4" aria-hidden="true" />
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {open && <EventDrawer event={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
