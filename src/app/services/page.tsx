import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/siteSettings';
import ServicesPage from '@/components/services/ServicesPage';
import { getServicesPageContent } from '@/lib/sitePagesSanity';

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata('/services', {
  title: 'Services | Digital Den',
  description: 'Tailored support for startup setup, growth and investment readiness, corporate innovation, and international market entry.',
});
}

export default async function Page() {
  const content = await getServicesPageContent();
  return <ServicesPage content={content} />;
}
