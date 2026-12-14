import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import VerticalPage from '@/components/verticals/VerticalPage';
import { verticals as fixedVerticals } from '@/components/verticals/data';
import { getVerticals } from '@/lib/verticals';

export const dynamicParams = false;

export function generateStaticParams() {
  return fixedVerticals.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<'/verticals/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const vertical = (await getVerticals()).find((item) => item.slug === slug);
  if (!vertical) return {};
  return {
    title: `${vertical.name} Vertical | Digital Den`,
    description: vertical.intro,
  };
}

export default async function Page({ params }: PageProps<'/verticals/[slug]'>) {
  const { slug } = await params;
  const all = await getVerticals();
  const vertical = all.find((item) => item.slug === slug);
  if (!vertical) notFound();
  return <VerticalPage vertical={vertical} others={all.filter((item) => item.slug !== slug)} />;
}
