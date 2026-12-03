import type { Metadata } from 'next';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://adltunisie.org').replace(
  /\/$/,
  '',
);
export const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
export const SITE_NAME = 'ADL Tunisie';
export const SITE_FULL_NAME = 'ADL Tunisie — Alliance pour le Développement Local';
export const DEFAULT_DESCRIPTION =
  "Alliance pour le Développement Local - Tunisie (ADL Tunisie), association soumise au décret-loi n° 2011-88, œuvrant pour une société locale inclusive et durable.";
export const DEFAULT_OG_IMAGE = '/logo.png';

export function resolveAbsoluteImageUrl(path?: string | null): string {
  if (!path) return `${SITE_URL}${DEFAULT_OG_IMAGE}`;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  if (path.startsWith('/uploads') && API_URL) {
    return `${API_URL.replace(/\/api\/v1$/, '')}${path}`;
  }
  if (path.startsWith('/')) return `${SITE_URL}${path}`;
  return `${SITE_URL}/${path}`;
}

export function createPageMetadata(options: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  image?: string | null;
}): Metadata {
  const imageUrl = resolveAbsoluteImageUrl(options.image);
  const fullTitle = `${options.title} | ${SITE_NAME}`;

  return {
    title: options.title,
    description: options.description,
    ...(options.keywords?.length ? { keywords: options.keywords } : {}),
    alternates: {
      canonical: options.path,
    },
    openGraph: {
      title: fullTitle,
      description: options.description,
      url: `${SITE_URL}${options.path}`,
      siteName: SITE_NAME,
      locale: 'fr_TN',
      type: 'website',
      images: [
        {
          url: imageUrl,
          alt: `${options.title} — ${SITE_NAME}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description: options.description,
      images: [imageUrl],
    },
  };
}

export async function fetchPublicResource<T>(endpoint: string): Promise<T | null> {
  if (!API_URL) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${API_URL}${endpoint}`, {
      signal: controller.signal,
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.data ?? null) as T | null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
