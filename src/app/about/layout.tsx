import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'À Propos & Gouvernance',
  description:
    "Découvrez l'histoire, la mission, les statuts (décret-loi n° 2011-88), l'équipe exécutive et la gouvernance de l'Alliance pour le Développement Local — ADL Tunisie.",
  path: '/about',
  keywords: [
    'à propos ADL Tunisie',
    'gouvernance associative',
    'statuts association Tunisie',
    'décret-loi 2011-88',
    'équipe ADL Tunisie',
  ],
});

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
