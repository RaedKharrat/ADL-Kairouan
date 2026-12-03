import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Actualités & Journal',
  description:
    "Suivez les actualités, analyses de terrain, tribunes et récits d'impact publiés par l'équipe de l'ADL Tunisie.",
  path: '/blog',
  keywords: [
    'actualités ADL Tunisie',
    'blog développement local',
    'société civile Tunisie',
    'journal associatif',
  ],
});

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
