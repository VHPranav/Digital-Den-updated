import { eventArchive, type ArchiveEvent } from '@/lib/eventArchive';
import { impactSlides as defaultImpact, platformClosing as defaultClosing, platformHero as defaultPlatformHero, platformTransition as defaultTransition, missionVision as defaultMissionVision, operationalTeam as defaultOps, founders as defaultFounders } from '@/lib/platformContent';
import { programsCopy as defaultProgramsCopy } from '@/lib/programsContent';
import { contact as defaultContact, legal as defaultLegal } from '@/lib/homeContent';
import { defaultServicesContent, type ServicesPageContent } from '@/lib/servicesContent';
import { SANITY_BUILD_TAG } from '@/lib/sanityBuildTag';

const API_VERSION = '2025-02-19';
const PROJECT = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'inise1vg';
const DATASET = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production';

async function query<T>(queryText: string, fallback: T): Promise<T> {
  try {
    const params = new URLSearchParams({ query: queryText });
    const response = await fetch(`https://${PROJECT}.api.sanity.io/v${API_VERSION}/data/query/${DATASET}?${params}&tag=${SANITY_BUILD_TAG}`, { cache: 'force-cache' });
    if (!response.ok) throw new Error(`Sanity query failed (${response.status})`);
    const payload = await response.json() as { result?: T };
    return payload.result ?? fallback;
  } catch (error) {
    console.warn('Unable to load page content from Sanity; using approved local content.', error);
    return fallback;
  }
}

const filled = (items?: string[] | null) => (items ?? []).map((item) => item?.trim()).filter(Boolean) as string[];

export async function getServicesPageContent(): Promise<ServicesPageContent> {
  const record = await query<Partial<ServicesPageContent> | null>(
    '*[_type == "servicesPage" && _id == "servicesPage"][0]{hero,statement[]{text,emphasis},chapters[]{id,title,description,"image":{"src":image.asset->url,"alt":image.alt},keyServices,extendedServices,addOns,bestFor},glance[]{label,text},closing}',
    null,
  );
  const fallback = defaultServicesContent;
  const statement = (record?.statement ?? []).filter((part) => part?.text?.trim());
  const glance = (record?.glance ?? []).filter((item) => item?.label?.trim() && item?.text?.trim());

  return {
    hero: {
      title: record?.hero?.title || fallback.hero.title,
      body: record?.hero?.body || fallback.hero.body,
      talkLabel: record?.hero?.talkLabel || fallback.hero.talkLabel,
      exploreLabel: record?.hero?.exploreLabel || fallback.hero.exploreLabel,
    },
    statement: statement.length ? statement.map(({ text, emphasis }) => ({ text: text.trim(), emphasis: Boolean(emphasis) })) : fallback.statement,
    // The CMS list decides which areas show and in what order; an area keeps its current
    // image (and any empty list) until an editor replaces it.
    chapters: (record?.chapters?.filter((chapter) => chapter?.id && chapter?.title).length ? record.chapters : fallback.chapters)
      .filter((chapter) => chapter?.id && chapter?.title)
      .map((chapter) => {
        const base = fallback.chapters.find((item) => item.id === chapter.id);
        return {
          id: chapter.id,
          title: chapter.title,
          description: chapter.description || base?.description || '',
          image: chapter.image?.src ? { src: chapter.image.src, alt: chapter.image.alt || base?.image.alt || chapter.title } : base?.image ?? { src: fallback.chapters[0].image.src, alt: chapter.title },
          keyServices: filled(chapter.keyServices).length ? filled(chapter.keyServices) : base?.keyServices ?? [],
          extendedServices: chapter.extendedServices ? filled(chapter.extendedServices) : base?.extendedServices ?? [],
          addOns: chapter.addOns ? filled(chapter.addOns) : base?.addOns ?? [],
          bestFor: filled(chapter.bestFor).length ? filled(chapter.bestFor) : base?.bestFor ?? [],
        };
      }),
    glance: glance.length ? glance : fallback.glance,
    closing: {
      title: record?.closing?.title || fallback.closing.title,
      body: record?.closing?.body || fallback.closing.body,
    },
  };
}

export type HomeCard = { title: string; body: string; cta: string; href: string; image: string; position?: string };
export type HomeJourneyStage = {title: string; body: string; color?: string};
export type HomePageContent = {
  heroLine1: string; heroLine2: string; positioning: string; exploreTitle: string; cards: HomeCard[];
  journey: {eyebrow: string; title: string; lead: string; stages: HomeJourneyStage[]};
  presence: {title: string; lead: string};
  proof: {eyebrow: string; title: string; sentence: string; linkLabel: string};
  finalCta: {eyebrow: string; title: string; body: string; primaryCta: string; secondaryCta: string};
  contact: typeof defaultContact; legal: typeof defaultLegal;
};
export const defaultHomePage: HomePageContent = {
  heroLine1: 'Your Gateway to', heroLine2: 'Global Markets',
  positioning: 'A startup launch platform and venture studio connecting founders with the right support, strategic partners, capital and international markets',
  exploreTitle: 'Explore Digital Den',
  cards: [
    { title: 'Venture Building', body: 'Hands-on support that helps founders validate, structure and build stronger ventures ready for growth.', cta: 'See How We Build', href: '/discover', image: '/images/platform/building.jpg', position: '30% center' },
    { title: 'Programs', body: 'Startup readiness, acceleration and internationalization programs designed to move founders from early stage to global opportunity.', cta: 'Find Your Program', href: '/programs', image: '/images/firstimg.png', position: 'center' },
    { title: 'Services', body: 'A matchmaking space connecting startup solutions with industry challenges, partners, investors and pilot opportunities.', cta: 'Discover Services', href: '/services', image: '/images/opportunities/featured-poster.jpg', position: '38% center' },
    { title: 'Global Network', body: 'Access strategic partners, mentors and market connections across Montenegro, the Western Balkans, Benelux, the United States, Jordan and beyond.', cta: 'Connect Globally', href: '/network', image: '/images/platform/global.jpg', position: '64% center' },
  ],
  journey: {eyebrow: 'Startup Journey', title: 'From Idea to Global', lead: 'From first idea to global opportunity, we support founders through every stage of startup growth.', stages: [
    {title: 'Idea', body: 'Validation of innovation concepts with global potential.', color: '#a855f7'}, {title: 'Build', body: 'Hands-on architecture, design, strategy and development support.', color: '#8b7cf6'},
    {title: 'Validate', body: 'Program testing, mentorship and real-market scenarios.', color: '#6c9bf8'}, {title: 'Scale', body: 'Operational support and access to growth opportunities.', color: '#4cb4f5'},
    {title: 'Global', body: 'Access to international markets, strategic partners and soft-landing opportunities.', color: '#22d3ee'},
  ]},
  presence: {title: 'Global Presence', lead: 'Connecting founders with international partners, markets and opportunities across key global hubs.'},
  proof: {eyebrow: 'Portfolio Highlights', title: 'Proof of Growth', sentence: 'Startups that turned potential into investment, revenue, clients and international market presence.', linkLabel: 'Explore Full Portfolio'},
  finalCta: {eyebrow: 'Work with Digital Den', title: 'Ready to Go Beyond Borders?', body: 'Whether you are building a startup with global ambitions or looking to connect with high-potential ventures, Digital Den creates the connections and opportunities to move forward.', primaryCta: 'Apply as Startup', secondaryCta: 'Partner with Us'},
  contact: defaultContact, legal: defaultLegal,
};

export async function getHomePageContent() {
  const record = await query<Partial<HomePageContent>>(`*[_type == "homePage" && _id == "homePage"][0]{heroLine1,heroLine2,positioning,exploreTitle,"cards":cards[]{title,body,cta,href,"image":image.asset->url,position},journey,presence,proof,finalCta}`, defaultHomePage);
  return {...defaultHomePage, ...record,
    cards: record.cards?.length ? record.cards.map((card, i) => ({...defaultHomePage.cards[i % defaultHomePage.cards.length], ...card, image: card.image || defaultHomePage.cards[i % defaultHomePage.cards.length].image})) : defaultHomePage.cards,
    journey: {...defaultHomePage.journey, ...record.journey, stages: record.journey?.stages?.length ? record.journey.stages.map((stage, i) => ({...defaultHomePage.journey.stages[i % defaultHomePage.journey.stages.length], ...stage})) : defaultHomePage.journey.stages},
    presence: {...defaultHomePage.presence, ...record.presence}, proof: {...defaultHomePage.proof, ...record.proof}, finalCta: {...defaultHomePage.finalCta, ...record.finalCta},
  };
}

export const defaultPlatformPage = {
  hero: defaultPlatformHero, transition: defaultTransition, impact: defaultImpact, missionVision: defaultMissionVision,
  teamTitleOperational: 'Team', teamTitleFounders: 'Founders', operationalTeam: defaultOps, founders: defaultFounders,
  closing: defaultClosing,
};
export type PlatformPageContent = typeof defaultPlatformPage;
export async function getPlatformPageContent() {
  const record = await query<Partial<PlatformPageContent>>(`*[_type == "platformPage" && _id == "platformPage"][0]{"hero":{video,"poster":poster.asset->url,headline,body,primaryCta,"secondaryCta":{"label":secondaryCtaLabel,"href":secondaryCtaHref}},"transition":{"line1":line1,"line2Before":line2Before,"line2Accent":line2Accent,"scrollLabel":scrollLabel},"impact":impact[]{metric,label,support,"image":image.asset->url,position},"missionVision":{mission,vision},teamTitleOperational,teamTitleFounders,operationalTeam[]{name,role,"photo":photo.asset->url,linkedin},founders[]{name,role,"photo":photo.asset->url,linkedin},"closing":{"video":closingVideo,"poster":closingPoster.asset->url,"title":closingTitle,"body":closingBody,"primaryCta":closingPrimaryCta,"secondaryCta":closingSecondaryCta}}`, defaultPlatformPage);
  return {
    ...defaultPlatformPage, ...record,
    teamTitleOperational: record.teamTitleOperational?.trim() === 'Operational Team'
      ? defaultPlatformPage.teamTitleOperational
      : record.teamTitleOperational || defaultPlatformPage.teamTitleOperational,
    hero: {
      ...defaultPlatformPage.hero,
      ...record.hero,
      // Keep the new footage and its matching poster together even if Sanity still has the previous assets.
      video: defaultPlatformHero.video,
      poster: defaultPlatformHero.poster,
      secondaryCta: {...defaultPlatformPage.hero.secondaryCta, ...record.hero?.secondaryCta},
    },
    transition: {
      ...defaultPlatformPage.transition,
      ...record.transition,
      line2Before: record.transition?.line2Before === 'Built to move innovation ecosystem'
        ? defaultTransition.line2Before
        : record.transition?.line2Before ?? defaultTransition.line2Before,
      line2Accent: record.transition?.line2Accent === 'forward.'
        ? defaultTransition.line2Accent
        : record.transition?.line2Accent ?? defaultTransition.line2Accent,
    },
    impact: record.impact?.length ? record.impact.map((item, i) => ({...defaultPlatformPage.impact[i % defaultPlatformPage.impact.length], ...item, image: item.image || defaultPlatformPage.impact[i % defaultPlatformPage.impact.length].image})) : defaultPlatformPage.impact,
    missionVision: {mission: {...defaultPlatformPage.missionVision.mission, ...record.missionVision?.mission}, vision: {...defaultPlatformPage.missionVision.vision, ...record.missionVision?.vision}},
    operationalTeam: record.operationalTeam?.length ? record.operationalTeam : defaultPlatformPage.operationalTeam,
    founders: record.founders?.length ? record.founders.slice(0, 2) : defaultPlatformPage.founders,
    closing: {...defaultPlatformPage.closing, ...record.closing, poster: record.closing?.poster || defaultPlatformPage.closing.poster},
  };
}

export type ProgramsPageCopy = typeof defaultProgramsCopy;
export async function getProgramsPageCopy() {
  const record = await query<Partial<ProgramsPageCopy>>(`*[_type == "programsPage" && _id == "programsPage"][0]{"hero":{"line1":heroLine1,"line2":heroLine2,"body":heroBody,"video":heroVideo,"poster":heroPoster.asset->url},"globalReach":{"label":reachLabel,"title":reachTitle,"video":reachVideo,"poster":reachPoster.asset->url,figures,"body":reachBody},"closing":{"label":closingLabel,"title":closingTitle,"body":closingBody}}`, defaultProgramsCopy);
  return {...defaultProgramsCopy, ...record, hero: {...defaultProgramsCopy.hero, ...record.hero, poster: record.hero?.poster || defaultProgramsCopy.hero.poster}, globalReach: {...defaultProgramsCopy.globalReach, ...record.globalReach, poster: record.globalReach?.poster || defaultProgramsCopy.globalReach.poster, figures: record.globalReach?.figures?.length ? record.globalReach.figures : defaultProgramsCopy.globalReach.figures}, closing: {...defaultProgramsCopy.closing, ...record.closing}};
}

export type FeaturedEvent = {
  title: string;
  description?: string;
  date?: string;
  location?: string;
  eventType?: string;
  image?: string;
  imageAlt?: string;
  video?: string;
  ctaLabel?: string;
  ctaUrl?: string;
};

export async function getFeaturedEvent(): Promise<FeaturedEvent | null> {
  const fields = 'title, description, date, location, eventType, "image": image.asset->url, "imageAlt": image.alt, "video": video.asset->url, ctaLabel, ctaUrl';
  const settings = await query<{ manual?: FeaturedEvent; selected?: FeaturedEvent } | null>(
    `*[_type == "eventsPage" && _id == "eventsPage" && featuredEnabled == true][0]{
      "manual": featured{${fields}},
      "selected": *[_type == "archiveEvent" && status == "featured" && defined(title)]
        | order(coalesce(order, 999) asc, date desc, _id asc)[0]{${fields}}
    }`,
    null,
  );
  const event = settings?.manual?.title?.trim() ? settings.manual : settings?.selected;
  if (!event?.title?.trim()) return null;
  const ctaUrl = event.ctaUrl?.trim();
  return { ...event, title: event.title.trim(), ctaUrl: ctaUrl?.startsWith('https://') ? ctaUrl : undefined };
}

/** Names for the moving strip over the Events video; empty means "use the archive titles". */
export async function getEventStripNames(): Promise<string[]> {
  const names = await query<unknown[] | null>(
    `*[_type == "eventsPage" && _id == "eventsPage"][0].stripEventNames`,
    null,
  );
  if (!Array.isArray(names)) return [];
  return [...new Set(names.flatMap((name) => (typeof name === 'string' && name.trim() ? [name.trim()] : [])))];
}

export async function getEventArchive(): Promise<ArchiveEvent[]> {
  const content = await query<{ managed: boolean; events: ArchiveEvent[] } | null>(
    `{
      "managed": *[_type == "eventsPage" && _id == "eventsPage"][0].archiveManaged == true,
      "events": *[_type == "archiveEvent" && status == "past" && defined(slug.current) && defined(image.asset->url)]
        | order(coalesce(order, 999) asc, date desc, _id asc){
          "slug": slug.current, title, date, location, "type": eventType, description, recap, partners,
          "image": image.asset->url, "imageAlt": image.alt, "video": video.asset->url,
          sections, "gallery": gallery[defined(asset->url)]{"src": asset->url, alt},
          "url": ctaUrl, ctaLabel, "imageFit": select(showWholeImage == true => "contain")
        }
    }`,
    null,
  );
  if (!content?.managed) return eventArchive;

  const unique = new Set<string>();
  return content.events.flatMap((event) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(event.slug) || unique.has(event.slug) ||
        !event.title?.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(event.date) ||
        !Number.isFinite(Date.parse(event.date))) return [];
    unique.add(event.slug);
    return [{
      ...event,
      sections: event.sections ?? [],
      url: event.url?.startsWith('https://') ? event.url : undefined,
    }];
  });
}

// ─── Events page copy (Sanity `eventsPage`, with the approved copy as fallback) ───
export type EventsPageCopy = {
  heroLabel: string; heroLine1: string; heroLine2: string;
  intro: { text: string; emphasis?: boolean }[];
  archiveTitleLine1: string; archiveTitleLine2: string;
  closingTitle: string; closingCtaLabel: string; closingCtaHref: string;
};

export const defaultEventsPageCopy: EventsPageCopy = {
  heroLabel: 'EVENTS',
  heroLine1: 'Where ideas, people',
  heroLine2: 'and opportunities meet',
  intro: [
    { text: 'Explore selected Digital Den events that bring' },
    { text: 'founders, companies, institutions, experts and partners', emphasis: true },
    { text: 'together around' },
    { text: 'ideas, challenges and opportunities', emphasis: true },
    { text: 'that matter.' },
  ],
  archiveTitleLine1: 'Events that brought',
  archiveTitleLine2: 'people together',
  closingTitle: 'See what’s next',
  closingCtaLabel: 'Explore Matchmaking',
  closingCtaHref: '/matchmaking',
};

export async function getEventsPageCopy(): Promise<EventsPageCopy> {
  const fallback = defaultEventsPageCopy;
  const record = await query<Partial<EventsPageCopy> | null>(
    '*[_type == "eventsPage" && _id == "eventsPage"][0]{heroLabel,heroLine1,heroLine2,intro[]{text,emphasis},archiveTitleLine1,archiveTitleLine2,closingTitle,closingCtaLabel,closingCtaHref}',
    null,
  );
  const text = (key: Exclude<keyof EventsPageCopy, 'intro'>) => record?.[key]?.trim() || fallback[key];
  const intro = (record?.intro ?? []).filter((part) => part?.text?.trim());
  const href = record?.closingCtaHref?.trim();
  return {
    heroLabel: text('heroLabel'), heroLine1: text('heroLine1'), heroLine2: text('heroLine2'),
    intro: intro.length ? intro.map(({ text: part, emphasis }) => ({ text: part.trim(), emphasis: Boolean(emphasis) })) : fallback.intro,
    archiveTitleLine1: text('archiveTitleLine1'), archiveTitleLine2: text('archiveTitleLine2'),
    closingTitle: text('closingTitle'), closingCtaLabel: text('closingCtaLabel'),
    // Only on-site paths or https links.
    closingCtaHref: href && (href.startsWith('/') || href.startsWith('https://')) ? href : fallback.closingCtaHref,
  };
}
