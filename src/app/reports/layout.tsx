import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Rapports & Transparence',
  description:
    "Consultez et téléchargez les rapports annuels, bilans financiers, études d'impact et documents officiels de transparence de l'ADL Tunisie.",
  path: '/reports',
  keywords: [
    'rapports annuels ADL Tunisie',
    'transparence financière ONG',
    'études d impact Tunisie',
    'publications associatives',
  ],
});

export default function ReportsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
