import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Projets & Programmes',
  description:
    "Explorez les projets, programmes de terrain et initiatives d'impact social, économique et territorial portés par l'ADL Tunisie avec ses partenaires.",
  path: '/projects',
  keywords: [
    'projets ADL Tunisie',
    'programmes développement local',
    'impact social Tunisie',
    'initiatives locales',
  ],
});

export default function ProjectsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
