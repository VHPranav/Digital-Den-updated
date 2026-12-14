import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/siteSettings';
import PortfolioPage from '@/components/portfolio/PortfolioPage';
import { getPortfolioPageContent, getPortfolioStartups } from '@/lib/portfolio';

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata('/portfolio', {
  title: 'Startup Portfolio | Digital Den',
  description: 'Meet the startups that make up the Digital Den portfolio.',
});
}

export default async function Page() {
  const [startups, content] = await Promise.all([getPortfolioStartups(), getPortfolioPageContent()]);
  return <PortfolioPage startups={startups} content={content} />;
}
