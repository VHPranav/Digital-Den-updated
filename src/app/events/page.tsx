import type { Metadata } from 'next';
import EventsPage from '@/components/events/EventsPage';
import { getEventArchive, getFeaturedEvent } from '@/lib/sitePagesSanity';

export const metadata: Metadata = {
  title: 'Events | Digital Den',
  description:
    'Explore Digital Den roundtables, workshops, Demo Days, matchmaking sessions and international gatherings.',
};

export default async function Page() {
  const [featured, archive] = await Promise.all([getFeaturedEvent(), getEventArchive()]);
  return <EventsPage featured={featured} archive={archive} />;
}
