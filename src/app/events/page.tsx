import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/siteSettings';
import EventsPage from '@/components/events/EventsPage';
import { getEventArchive, getEventsPageCopy, getEventStripNames, getFeaturedEvent } from '@/lib/sitePagesSanity';

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata('/events', {
  title: 'Events | Digital Den',
  description:
    'Explore Digital Den roundtables, workshops, Demo Days, matchmaking sessions and international gatherings.',
});
}

export default async function Page() {
  const [featured, archive, stripNames, copy] = await Promise.all([getFeaturedEvent(), getEventArchive(), getEventStripNames(), getEventsPageCopy()]);
  return <EventsPage featured={featured} archive={archive} stripNames={stripNames} copy={copy} />;
}
