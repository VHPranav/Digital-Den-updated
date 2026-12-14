import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/siteSettings';
import PartnersPage from '@/components/partners/PartnersPage';
import { getPartners, getPartnersPageContent } from '@/lib/partners';

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata('/partners', {
  title: 'Partners | Digital Den',
  description:
    'A borderless infrastructure that connects local innovation with global capital through regulatory, financial and technical partners.',
});
}

export default async function Page() {
  const [partners, content] = await Promise.all([getPartners(), getPartnersPageContent()]);
  return <PartnersPage partners={partners} content={content} />;
}
