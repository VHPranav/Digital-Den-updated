import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/siteSettings';
import ProjectsPage from '@/components/projects/ProjectsPage';

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata('/projects', {
  title: 'Projects | Digital Den',
  description:
    'Pilots, market bridges and sector initiatives Digital Den runs with institutions, corporates and founders.',
});
}

export default function Page() {
  return <ProjectsPage />;
}
