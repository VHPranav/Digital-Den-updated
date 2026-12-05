'use client';

import Link from 'next/link';
import { ArrowUpRight, FlaskConical, MessagesSquare, Network, Repeat2, Route, X } from 'lucide-react';
import PageShell from '@/components/site/PageShell';
import SplitWords from '@/components/site/SplitWords';
import { FadeIn } from '@/components/FadeIn';
import { Container, Figure, Label, PrimaryButton, Section, body, heading, lead } from '@/components/site/ui';
import type { OpportunitiesContent } from '@/lib/opportunities';
import { contact } from '@/lib/homeContent';
import dynamic from 'next/dynamic';
import { useRef, useSyncExternalStore } from 'react';
import DotRoundtable from './DotRoundtable';

// WebGL roundtable (client only); the 2D canvas version is the fallback when WebGL is unavailable
const RoundtableScene = dynamic(() => import('./roundtable/RoundtableScene'), { ssr: false });

const noop = () => () => {};
let webglSupport: boolean | undefined;
const hasWebgl = () => {
  if (webglSupport === undefined) {
    try { const c = document.createElement('canvas'); webglSupport = Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch { webglSupport = false; }
  }
  return webglSupport;
};

function HeroArtwork({ sector, className }: { sector: string; className: string }) {
  // null on the server; WebGL support is read once on the client
  const webgl = useSyncExternalStore(noop, hasWebgl, () => null);
  if (webgl === null) return null;
  return webgl ? <RoundtableScene sector={sector} className={className} /> : <DotRoundtable sector={sector} className={className} />;
}
import styles from './OpportunitiesPage.module.css';

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

const outcomes = [
  { text: 'Structured dialogue around real market needs', icon: MessagesSquare },
  { text: 'Direct exchange between industry stakeholders and relevant startups', icon: Network },
  { text: 'Opportunities to identify and test potential solutions', icon: FlaskConical },
  { text: 'Pathways for pilots, introductions and follow-up collaboration', icon: Route },
  { text: 'Ongoing matchmaking beyond the event itself', icon: Repeat2 },
];

export default function OpportunitiesPage({ content }: { content: OpportunitiesContent }) {
  const interestDialog = useRef<HTMLDialogElement>(null);
  const interestTrigger = useRef<HTMLDivElement>(null);
  const { hero, verticals, testimonials, cta } = content;
  const { sector, title, supportingCopy, status, date, time, location, ctaLabel, ctaLink } = hero;
  const eventDate = date ? new Date(date) : null;
  const dateLabel = eventDate && Number.isFinite(eventDate.getTime()) ? dateFormat.format(eventDate) : null;
  const subject = encodeURIComponent(`Roundtable interest: ${sector}`);
  const emailHref = `mailto:${contact.email}?subject=${subject}`;

  return (
    <PageShell minimalFooter>
      {() => (
        <>
          {/* ─── HERO: next sector focus (CMS) ─── */}
          <section aria-labelledby="opportunities-title" className="relative isolate flex min-h-svh items-end overflow-hidden" data-noreveal>
            <HeroArtwork sector={sector} className={styles.ring} />
            <div aria-hidden="true" className={styles.heroShade} />
            <Container className="relative pt-36 pb-16 sm:pb-20 lg:pb-24">
              <Label className="text-white/80">{sector.toUpperCase()}</Label>
              <h1 id="opportunities-title" data-plain className="dd-h1 mt-6 max-w-5xl text-balance font-medium">
                <SplitWords>{title}</SplitWords>
              </h1>
              {supportingCopy && <p className="mt-6 max-w-2xl text-lg text-white/85">{supportingCopy}</p>}
              <p className={styles.status}><span aria-hidden="true" />{status}</p>
              {(dateLabel || time || location) && (
                <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
                  {dateLabel && <li><time dateTime={date}>{dateLabel}</time></li>}
                  {time && <li>{time}</li>}
                  {location && <li>{location}</li>}
                </ul>
              )}
              {ctaLabel && ctaLink && (
                <div className="mt-8"><PrimaryButton href={ctaLink}>{ctaLabel}</PrimaryButton></div>
              )}
            </Container>
          </section>

          {/* ─── THREE PRIORITY VERTICALS ─── */}
          <Section bordered={false}>
            <Container>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end lg:gap-10">
                <h2 className={`${heading} lg:col-span-7`}><SplitWords>Priority Verticals</SplitWords></h2>
                <p className={`${lead} lg:col-span-4 lg:col-start-9`}>
                  Strategic sectors where we accelerate high-impact innovation.
                </p>
              </div>
              <div className="mt-24 grid grid-cols-1 gap-x-10 gap-y-20 md:grid-cols-3">
                {verticals.map(({ key, title: name, description, image: src }, i) => (
                  <FadeIn key={key} animation="slideUp" delay={i * 0.1}>
                    <Link id={key} href={`/verticals/${key}`} className="group block scroll-mt-32">
                      <Figure src={src} alt="" sizes="(max-width: 767px) 100vw, 400px" className="aspect-[3/4]" />
                      <div className="mt-8 flex items-center justify-between gap-3 border-b border-white/[0.12] pb-5">
                        <h3 className="dd-h3 font-semibold transition-colors group-hover:text-purple-200 group-focus-visible:text-purple-200">{name}</h3>
                        <ArrowUpRight aria-hidden="true" className="h-5 w-5 shrink-0 text-white/40 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white group-focus-visible:text-white" />
                      </div>
                      <p className={`mt-5 ${body}`}>{description}</p>
                    </Link>
                  </FadeIn>
                ))}
              </div>
            </Container>
          </Section>

          {/* ─── WHAT THE ROUNDTABLES CREATE ─── */}
          <Section id="roundtable-value" bordered={false}>
            <Container>
              <h2 className={`max-w-3xl text-balance ${heading}`}><SplitWords>What the roundtables create</SplitWords></h2>
              <ol role="list" className={styles.flow}>
                {outcomes.map(({ text, icon: Icon }) => (
                  <li key={text} className={styles.flowStep}>
                    <span className={styles.flowNode} aria-hidden="true"><Icon size={21} strokeWidth={1.55} /></span>
                    <p className={styles.flowText}>{text}</p>
                  </li>
                ))}
              </ol>
            </Container>
          </Section>

          {/* ─── PARTNER VOICE (CMS) ─── */}
          <Section bordered={false}>
            <Container>
              <div className="space-y-28">
                {testimonials.map(({ quote, name, role }, i) => (
                  <FadeIn key={`${name}-${i}`} animation="blurInUp" duration={1}>
                    <figure className={`max-w-4xl ${i % 2 === 1 ? 'lg:ml-auto' : ''}`}>
                      <blockquote className="text-2xl font-medium leading-[1.3] tracking-[-0.025em] text-white/85 sm:text-4xl">
                        &ldquo;{quote}&rdquo;
                      </blockquote>
                      <figcaption className="mt-10 flex items-center gap-4 text-sm">
                        <span className="h-px w-10 bg-purple-400/70" />
                        <span className="font-medium">{name}</span>
                        {role && <span className="text-white/40">{role}</span>}
                      </figcaption>
                    </figure>
                  </FadeIn>
                ))}
              </div>
            </Container>
          </Section>

          {/* ─── FINAL CTA (CMS label/link) ─── */}
          <section className={styles.cta} aria-labelledby="opportunities-cta">
            <h2 id="opportunities-cta" className="dd-h2 font-semibold"><SplitWords>{cta.heading}</SplitWords></h2>
            <div ref={interestTrigger} className="mt-10">
              {cta.link
                ? <PrimaryButton href={cta.link}>{cta.label}</PrimaryButton>
                : <PrimaryButton onClick={() => interestDialog.current?.showModal()}>{cta.label}</PrimaryButton>}
            </div>
          </section>
          {!cta.link && (
            <dialog
              ref={interestDialog}
              className={styles.interestDialog}
              aria-labelledby="interest-title"
              aria-describedby="interest-description"
              data-lenis-prevent
              data-noreveal
              onClose={() => interestTrigger.current?.querySelector('button')?.focus({ preventScroll: true })}
              onClick={(event) => {
                if (event.target === event.currentTarget) event.currentTarget.close();
              }}
            >
              <div className={styles.interestPanel}>
                <div className={styles.interestArtwork} aria-hidden="true" />
                <button
                  type="button"
                  className={styles.interestClose}
                  aria-label="Close register interest overlay"
                  onClick={() => interestDialog.current?.close()}
                >
                  <X size={18} aria-hidden="true" />
                </button>
                <div className={styles.interestCopy}>
                  <div className={styles.interestSector}>{sector}</div>
                  <h2 id="interest-title" data-plain className="dd-h2 font-medium">Register interest</h2>
                  <p id="interest-description">
                    Tell us which market challenges or potential collaborations you’d like to explore at the roundtable.
                  </p>
                  <div className={styles.interestActions}>
                    <PrimaryButton href={emailHref}>Email the team</PrimaryButton>
                    <span>{contact.email}</span>
                  </div>
                </div>
              </div>
            </dialog>
          )}
        </>
      )}
    </PageShell>
  );
}
