import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Foire aux Questions',
  description:
    "Réponses aux questions fréquentes sur l'ADL Tunisie, nos projets, l'adhésion, les partenariats institutionnels et notre gouvernance.",
  path: '/faq',
  keywords: [
    'FAQ ADL Tunisie',
    'questions fréquentes association',
    'adhésion partenariats Tunisie',
  ],
});

export default function FaqLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
