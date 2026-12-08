import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import EventRecapPage from '@/components/events/EventRecapPage';
import { getEventArchive } from '@/lib/sitePagesSanity';

export const dynamicParams = false;

export async function generateStaticParams() {
  const archive = await getEventArchive();
  // Static export requires at least one param. This reserved slug renders the 404 page.
  return archive.length ? archive.map(({ slug }) => ({ slug })) : [{ slug: '_empty' }];
}

export async function generateMetadata({ params }: PageProps<'/events/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const eventArchive = await getEventArchive();
  const event = eventArchive.find((item) => item.slug === slug);
  return event ? { title: `${event.title} | Digital Den Events`, description: event.description } : {};
}

export default async function Page({ params }: PageProps<'/events/[slug]'>) {
  const { slug } = await params;
  const eventArchive = await getEventArchive();
  const event = eventArchive.find((item) => item.slug === slug);
  if (!event) notFound();

  const related = eventArchive.filter((item) => item.slug !== slug).slice(0, 2);
  return <EventRecapPage event={event} related={related} />;
}
