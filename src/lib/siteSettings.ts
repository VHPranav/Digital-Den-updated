import type { Metadata } from 'next';
import { contact as defaultContact, legal as defaultLegal } from '@/lib/homeContent';
import { SANITY_BUILD_TAG } from '@/lib/sanityBuildTag';

// Site-wide settings (Sanity `siteSettings`): navigation, contact details, footer text and SEO.
// Every value falls back to the approved copy, so an empty or missing document changes nothing.

export type NavItem = { label: string; href: string };
export type SiteSettings = {
  nav: NavItem[];
  navCtaLabel: string;
  contact: { address: string; email: string; phone: string; socials: { linkedin: string; facebook: string; instagram: string } };
  legal: { privacy: string; terms: string };
  footer: { getInTouchTitle: string; newsletterTitle: string; copyrightName: string };
  seo: { siteTitle: string; siteDescription: string; pages: { path: string; title: string; description: string }[] };
};

export const defaultSiteSettings: SiteSettings = {
  nav: [
    { label: 'Discover', href: '/discover' },
    { label: 'Programs', href: '/programs' },
    { label: 'Services', href: '/services' },
    { label: 'Matchmaking', href: '/matchmaking' },
    { label: 'Portfolio', href: '/portfolio' },
    { label: 'Network', href: '/network' },
    { label: 'Events', href: '/events' },
  ],
  navCtaLabel: 'Apply as Startup',
  contact: defaultContact,
  legal: defaultLegal,
  footer: { getInTouchTitle: 'Get in Touch', newsletterTitle: 'Subscribe to our newsletter', copyrightName: 'Digital Den' },
  seo: { siteTitle: 'Digital Den', siteDescription: 'Digital Den', pages: [] },
};

const API_VERSION = '2025-02-19';
const settingsQuery = `*[_type == "siteSettings" && _id == "siteSettings"][0]{
  nav[]{label, href}, navCtaLabel, contact, legal, footer,
  "seo": {"siteTitle": seo.siteTitle, "siteDescription": seo.siteDescription, "pages": seo.pages[]{path, title, description}}
}`;

type Raw = {
  nav?: Partial<NavItem>[] | null;
  navCtaLabel?: string | null;
  contact?: { address?: string; email?: string; phone?: string; socials?: Partial<SiteSettings['contact']['socials']> } | null;
  legal?: Partial<SiteSettings['legal']> | null;
  footer?: Partial<SiteSettings['footer']> | null;
  seo?: { siteTitle?: string | null; siteDescription?: string | null; pages?: Partial<SiteSettings['seo']['pages'][number]>[] | null } | null;
};

const clean = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
// Links editors may enter: pages on this site, https, mail and phone.
const safeHref = (value: unknown) => {
  const href = clean(value);
  return /^(\/|https:\/\/|mailto:|tel:)/.test(href) ? href : '';
};

let cached: Promise<SiteSettings> | undefined;

export function getSiteSettings(): Promise<SiteSettings> {
  cached ??= load();
  return cached;
}

async function load(): Promise<SiteSettings> {
  const base = defaultSiteSettings;
  let raw: Raw | null = null;
  try {
    const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'inise1vg';
    const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production';
    const params = new URLSearchParams({ query: settingsQuery });
    const res = await fetch(`https://${projectId}.api.sanity.io/v${API_VERSION}/data/query/${dataset}?${params}&tag=${SANITY_BUILD_TAG}`, { cache: 'force-cache' });
    if (!res.ok) throw new Error(`Sanity query failed (${res.status})`);
    raw = ((await res.json()) as { result?: Raw | null }).result ?? null;
  } catch {
    return base;
  }
  if (!raw) return base;

  const nav = (raw.nav ?? []).flatMap((item) => {
    const label = clean(item?.label);
    const href = safeHref(item?.href);
    return label && href ? [{ label, href }] : [];
  });
  // Contact fields are shown only when filled, so an emptied field hides that item.
  const contact = raw.contact;
  const text = (value: unknown, fallback: string) => (contact ? clean(value) : fallback);
  const link = (value: unknown, fallback: string) => (contact ? safeHref(value) : fallback);
  const pages = (raw.seo?.pages ?? []).flatMap((page) => {
    const path = clean(page?.path);
    return path.startsWith('/') ? [{ path, title: clean(page?.title), description: clean(page?.description) }] : [];
  });

  return {
    nav: nav.length ? nav : base.nav,
    navCtaLabel: clean(raw.navCtaLabel) || base.navCtaLabel,
    contact: {
      address: text(contact?.address, base.contact.address),
      email: text(contact?.email, base.contact.email),
      phone: text(contact?.phone, base.contact.phone),
      socials: {
        linkedin: link(contact?.socials?.linkedin, base.contact.socials.linkedin),
        facebook: link(contact?.socials?.facebook, base.contact.socials.facebook),
        instagram: link(contact?.socials?.instagram, base.contact.socials.instagram),
      },
    },
    legal: {
      privacy: raw.legal ? safeHref(raw.legal.privacy) : base.legal.privacy,
      terms: raw.legal ? safeHref(raw.legal.terms) : base.legal.terms,
    },
    footer: {
      getInTouchTitle: clean(raw.footer?.getInTouchTitle) || base.footer.getInTouchTitle,
      newsletterTitle: clean(raw.footer?.newsletterTitle) || base.footer.newsletterTitle,
      copyrightName: clean(raw.footer?.copyrightName) || base.footer.copyrightName,
    },
    seo: {
      siteTitle: clean(raw.seo?.siteTitle) || base.seo.siteTitle,
      siteDescription: clean(raw.seo?.siteDescription) || base.seo.siteDescription,
      pages,
    },
  };
}

/** Page metadata from Site settings → SEO, falling back to the page's own approved title and description. */
export async function pageMetadata(path: string, fallback: { title: string; description: string }): Promise<Metadata> {
  const { seo } = await getSiteSettings();
  const page = seo.pages.find((entry) => entry.path === path);
  return { title: page?.title || fallback.title, description: page?.description || fallback.description };
}
