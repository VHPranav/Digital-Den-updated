import type { Metadata } from 'next';
import EventsPage from '@/components/events/EventsPage';
import { getEventArchive, getFeaturedEvent } from '@/lib/sitePagesSanity';

export const metadata: Metadata = {
  title: 'Events | Digital Den',
  description:
    'Access exclusive venture workshops, networking mixers, and deep-dive technical loops within the Digital Den ecosystem.',
};

export default async function Page() {
  const [featured, archive] = await Promise.all([getFeaturedEvent(), getEventArchive()]);
  return <EventsPage featured={featured} archive={archive} />;
}
