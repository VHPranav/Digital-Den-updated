import type { Metadata } from 'next';
import OpportunitiesPage from '@/components/opportunities/OpportunitiesPage';
import { getOpportunitiesContent } from '@/lib/opportunities';

export const metadata: Metadata = {
  title: 'Opportunities | Digital Den',
  description:
    'Digital Den sector roundtables and ongoing matchmaking across FinTech, HealthTech and Hospitality Tech.',
};

export default async function Page() {
  return <OpportunitiesPage content={await getOpportunitiesContent()} />;
}
