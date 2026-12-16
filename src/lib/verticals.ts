import { verticals as fallbackVerticals, type Vertical } from '@/components/verticals/data';
import { SANITY_BUILD_TAG } from '@/lib/sanityBuildTag';

// Sector pages (Sanity `verticalPage`, one per slug). The three slugs are fixed; Sanity
// replaces their copy, figures, cards and image. Form input fields stay as built.

const API_VERSION = '2025-02-19';
const query = `*[_type == "verticalPage" && slug in ["fintech", "healthtech", "hospitality"]]{
  slug, name, eyebrow, title, titleAccent, intro, "image": image.asset->url, stats[]{label, value}, highlights,
  needsTitle, needsSubtitle, needCta, needs[]{org, meta, label, text, tags},
  solutionsTitle, solutionsSubtitle, solutionCta, solutions[]{name, meta, badge, label, text, seeking, tags},
  formTitle, formBody
}`;

type Raw = Partial<Omit<Vertical, 'form'>> & { slug?: string; formTitle?: string; formBody?: string };

const str = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const list = (value: unknown) => (Array.isArray(value) ? value.map(str).filter(Boolean) : []);

let cached: Promise<Vertical[]> | undefined;

export function getVerticals(): Promise<Vertical[]> {
  cached ??= load();
  return cached;
}

async function load(): Promise<Vertical[]> {
  let records: Raw[] = [];
  try {
    const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'inise1vg';
    const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production';
    const params = new URLSearchParams({ query });
    const res = await fetch(`https://${projectId}.api.sanity.io/v${API_VERSION}/data/query/${dataset}?${params}&tag=${SANITY_BUILD_TAG}`, { cache: 'force-cache' });
    if (!res.ok) throw new Error(`Sanity query failed (${res.status})`);
    records = ((await res.json()) as { result?: Raw[] }).result ?? [];
  } catch {
    return fallbackVerticals;
  }

  return fallbackVerticals.map((base) => {
    const cms = records.find((record) => record.slug === base.slug);
    if (!cms) return base;
    const text = (key: 'name' | 'eyebrow' | 'title' | 'titleAccent' | 'intro' | 'needsTitle' | 'solutionsTitle' | 'needCta' | 'solutionCta') => str(cms[key]) || base[key];
    const optional = (key: 'needsSubtitle' | 'solutionsSubtitle') => (key in cms ? str(cms[key]) || undefined : base[key]);
    const needs = (cms.needs ?? []).flatMap((need) => {
      const org = str(need?.org), body = str(need?.text);
      return org && body ? [{ org, meta: str(need.meta), label: str(need.label), text: body, ...(list(need.tags).length ? { tags: list(need.tags) } : {}) }] : [];
    });
    const solutions = (cms.solutions ?? []).flatMap((item) => {
      const name = str(item?.name), body = str(item?.text);
      if (!name || !body) return [];
      return [{
        name, meta: str(item.meta), text: body,
        ...(str(item.badge) ? { badge: str(item.badge) } : {}),
        ...(str(item.label) ? { label: str(item.label) } : {}),
        ...(str(item.seeking) ? { seeking: str(item.seeking) } : {}),
        ...(list(item.tags).length ? { tags: list(item.tags) } : {}),
      }];
    });
    const stats = (cms.stats ?? []).flatMap((stat) => (str(stat?.value) ? [{ label: str(stat.label), value: str(stat.value) }] : []));
    return {
      ...base,
      name: text('name'), eyebrow: text('eyebrow'), title: text('title'), titleAccent: text('titleAccent'), intro: text('intro'),
      image: str(cms.image) || base.image,
      stats: cms.stats ? (stats.length ? stats : undefined) : base.stats,
      highlights: cms.highlights ? (list(cms.highlights).length ? list(cms.highlights) : undefined) : base.highlights,
      needsTitle: text('needsTitle'), needsSubtitle: optional('needsSubtitle'), needCta: text('needCta'),
      needs: needs.length ? needs : base.needs,
      solutionsTitle: text('solutionsTitle'), solutionsSubtitle: optional('solutionsSubtitle'), solutionCta: text('solutionCta'),
      solutions: solutions.length ? solutions : base.solutions,
      form: { ...base.form, title: str(cms.formTitle) || base.form.title, body: str(cms.formBody) || base.form.body },
    };
  });
}
