import { SANITY_BUILD_TAG } from '@/lib/sanityBuildTag';
export type OpportunitiesHero = {
  sector: 'FinTech' | 'HealthTech' | 'Hospitality Tech';
  title: string;
  supportingCopy?: string;
  image: string;
  status: string;
  date?: string;
  time?: string;
  location?: string;
  ctaLabel?: string;
  ctaLink?: string;
};

export const fallbackOpportunitiesHero: OpportunitiesHero = {
  sector: 'Hospitality Tech',
  title: 'Hospitality Tech Innovation Network',
  supportingCopy: 'Bringing hospitality challenges and innovation solutions to the same table',
  image: '/images/verticals/hospitality.jpg',
  status: 'More details soon',
};

const API_VERSION = '2025-02-19';
const query = `*[_type == "opportunitiesHero" && _id == "opportunitiesHero"][0] {
  sector, title, supportingCopy, "image": image.asset->url, status, date, time, location, ctaLabel, ctaLink
}`;

export async function getOpportunitiesHero(): Promise<OpportunitiesHero> {
  try {
    const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'inise1vg';
    const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production';
    const params = new URLSearchParams({ query });
    const res = await fetch(`https://${projectId}.api.sanity.io/v${API_VERSION}/data/query/${dataset}?${params}&tag=${SANITY_BUILD_TAG}`, { cache: 'force-cache' });
    if (!res.ok) throw new Error(`Sanity query failed (${res.status})`);

    const { result } = (await res.json()) as { result?: Partial<OpportunitiesHero> | null };
    if (!result) return fallbackOpportunitiesHero;

    const { sector, title, supportingCopy, image, status, date, time, location, ctaLabel, ctaLink } = result;
    const validSector = sector === 'FinTech' || sector === 'HealthTech' || sector === 'Hospitality Tech';
    const link = ctaLink?.trim();
    return {
      sector: validSector ? sector : fallbackOpportunitiesHero.sector,
      title: title?.trim() || fallbackOpportunitiesHero.title,
      supportingCopy: supportingCopy?.trim(),
      image: image || fallbackOpportunitiesHero.image,
      status: status?.trim() || fallbackOpportunitiesHero.status,
      date: date?.trim(),
      time: time?.trim(),
      location: location?.trim(),
      ctaLabel: ctaLabel?.trim(),
      ctaLink: link?.startsWith('https://') ? link : undefined,
    };
  } catch {
    return fallbackOpportunitiesHero;
  }
}

// ─── Rest of the page: verticals, testimonials, final CTA ───

export type VerticalKey = 'fintech' | 'healthtech' | 'hospitality';
export type OpportunityVertical = { key: VerticalKey; title: string; description: string; image: string };
export type OpportunityTestimonial = { quote: string; name: string; role: string };
export type OpportunitiesCta = { heading: string; label: string; link?: string };
export type OpportunitiesCopy = {
  heroEyebrow: string;
  verticalsTitle: string; verticalsLead: string;
  outcomesTitle: string; outcomes: string[];
  interestTitle: string; interestBody: string; interestButtonLabel: string;
};
export type OpportunitiesContent = {
  hero: OpportunitiesHero;
  copy: OpportunitiesCopy;
  verticals: OpportunityVertical[];
  testimonials: OpportunityTestimonial[];
  cta: OpportunitiesCta;
};

// FinTech, HealthTech and Hospitality Tech are permanent: the CMS may change copy and image, never the set.
export const fallbackVerticals: OpportunityVertical[] = [
  { key: 'fintech', title: 'FinTech', description: 'Connecting financial institutions, startups and technology providers around real market challenges, pilot opportunities and new models of collaboration.', image: '/images/opportunities/fintech-payments.webp' },
  { key: 'hospitality', title: 'Hospitality Tech', description: 'Connecting hospitality businesses with technology solutions that can improve operations, guest experience, efficiency and future growth.', image: '/images/opportunities/hospitality-check-in.webp' },
  { key: 'healthtech', title: 'HealthTech', description: 'Bringing healthcare stakeholders and innovators together to explore practical technology solutions, emerging needs and opportunities for collaboration.', image: '/images/opportunities/healthtech-vitals.webp' },
];

export const fallbackTestimonials: OpportunityTestimonial[] = [
  { quote: "Digital Den didn't just give us a platform; they opened doors to the ministries and banks we had been trying to reach for months. The matchmaking is incredibly precise.", name: 'Marko J.', role: 'Founder, PayGrid Balkans' },
  { quote: 'As institutional partners, we found the quality of startups vetted by Digital Den to be unparalleled. The HealthTech pilot we launched last autumn is now scaling nationally.', name: 'Elena R.', role: 'Director, Regional Health Board' },
];

export const fallbackCopy: OpportunitiesCopy = {
  heroEyebrow: 'UPCOMING',
  verticalsTitle: 'Priority Verticals',
  verticalsLead: 'Strategic sectors where we accelerate high-impact innovation.',
  outcomesTitle: 'What the roundtables create',
  outcomes: [
    'Structured dialogue around real market needs',
    'Direct exchange between industry stakeholders and relevant startups',
    'Opportunities to identify and test potential solutions',
    'Pathways for pilots, introductions and follow-up collaboration',
    'Ongoing matchmaking beyond the event itself',
  ],
  interestTitle: 'Register interest',
  interestBody: 'Tell us which market challenges or potential collaborations you’d like to explore at the roundtable.',
  interestButtonLabel: 'Email the team',
};

export const fallbackCta: OpportunitiesCta = { heading: 'Interested in joining the conversation?', label: 'Register Interest' };

const restQuery = `{
  "verticals": *[_type == "opportunityVertical"]{ key, title, description, "image": image.asset->url },
  "testimonials": *[_type == "opportunityTestimonial" && visible != false && defined(quote)] | order(order asc){ quote, name, role },
  "cta": *[_type == "opportunitiesHero" && _id == "opportunitiesHero"][0]{ "heading": finalCtaHeading, "label": finalCtaLabel, "link": finalCtaLink },
  "copy": *[_type == "opportunitiesHero" && _id == "opportunitiesHero"][0]{ heroEyebrow, verticalsTitle, verticalsLead, outcomesTitle, outcomes, interestTitle, interestBody, interestButtonLabel }
}`;

type RestResult = {
  verticals?: Partial<OpportunityVertical>[];
  testimonials?: Partial<OpportunityTestimonial>[];
  cta?: Partial<OpportunitiesCta> | null;
  copy?: Partial<OpportunitiesCopy> | null;
};

export async function getOpportunitiesContent(): Promise<OpportunitiesContent> {
  const hero = await getOpportunitiesHero();
  let rest: RestResult = {};
  try {
    const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'inise1vg';
    const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production';
    const params = new URLSearchParams({ query: restQuery });
    const res = await fetch(`https://${projectId}.api.sanity.io/v${API_VERSION}/data/query/${dataset}?${params}&tag=${SANITY_BUILD_TAG}`, { cache: 'force-cache' });
    if (res.ok) rest = ((await res.json()) as { result?: RestResult }).result || {};
  } catch { /* use fallbacks */ }

  const verticals = fallbackVerticals.map((base) => {
    const cms = rest.verticals?.find((v) => v.key === base.key);
    return { ...base, description: cms?.description?.trim() || base.description, image: cms?.image || base.image };
  });
  const testimonials = (rest.testimonials || [])
    .filter((t): t is OpportunityTestimonial => Boolean(t.quote?.trim() && t.name?.trim()))
    .map((t) => ({ quote: t.quote.trim(), name: t.name.trim(), role: t.role?.trim() || '' }));
  const link = rest.cta?.link?.trim();
  const text = (key: Exclude<keyof OpportunitiesCopy, 'outcomes'>) => rest.copy?.[key]?.trim() || fallbackCopy[key];
  const outcomes = (rest.copy?.outcomes ?? []).map((item) => item?.trim()).filter(Boolean);
  return {
    hero,
    copy: {
      heroEyebrow: text('heroEyebrow'),
      verticalsTitle: text('verticalsTitle'), verticalsLead: text('verticalsLead'),
      outcomesTitle: text('outcomesTitle'), outcomes: outcomes.length ? outcomes : fallbackCopy.outcomes,
      interestTitle: text('interestTitle'), interestBody: text('interestBody'), interestButtonLabel: text('interestButtonLabel'),
    },
    verticals,
    testimonials: testimonials.length ? testimonials : fallbackTestimonials,
    cta: {
      heading: rest.cta?.heading?.trim() || fallbackCta.heading,
      label: rest.cta?.label?.trim() || fallbackCta.label,
      link: link && (link.startsWith('https://') || link.startsWith('/') || link.startsWith('mailto:')) ? link : undefined,
    },
  };
}
