import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Contact & Partenariats',
  description:
    "Contactez l'Alliance pour le Développement Local (ADL Tunisie) pour toute demande d'information, partenariat institutionnel ou collaboration de terrain.",
  path: '/contact',
  keywords: [
    'contact ADL Tunisie',
    'partenariat ONG Tunisie',
    'siège ADL Tunisie',
  ],
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
