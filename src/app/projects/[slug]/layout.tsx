import { cache } from 'react';
import type { Metadata } from 'next';
import type { Project } from '@/types';
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  createPageMetadata,
  fetchPublicResource,
  resolveAbsoluteImageUrl,
  serializeJsonLd,
} from '@/lib/seo';

const getProject = cache(async (slug: string): Promise<Project | null> => {
  return fetchPublicResource<Project>(`/projects/slug/${encodeURIComponent(slug)}`);
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProject(slug);

  if (!project) {
    return createPageMetadata({
      title: 'Projet',
      description: DEFAULT_DESCRIPTION,
      path: `/projects/${slug}`,
    });
  }

  const title = project.seoTitle?.trim() || project.title;
  const description =
    project.seoDescription?.trim() ||
    project.excerpt?.trim() ||
    project.mainObjective?.trim() ||
    DEFAULT_DESCRIPTION;
  const canonicalPath = `/projects/${project.slug || slug}`;
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  const imageUrl = resolveAbsoluteImageUrl(project.ogImage || project.coverImage);
  const keywords = project.seoKeywords?.length ? project.seoKeywords : project.tags;

  return {
    title,
    description,
    ...(keywords?.length ? { keywords } : {}),
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: 'article',
      locale: 'fr_TN',
      url: canonicalUrl,
      siteName: SITE_NAME,
      title,
      description,
      publishedTime: project.publishedAt || project.createdAt,
      modifiedTime: project.updatedAt,
      images: [
        {
          url: imageUrl,
          alt: project.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function ProjectDetailLayout({
  params,
  children,
}: {
  params: Promise<{ slug: string }>;
  children: React.ReactNode;
}) {
  const { slug } = await params;
  const project = await getProject(slug);

  if (!project) {
    return <>{children}</>;
  }

  const canonicalUrl = `${SITE_URL}/projects/${project.slug || slug}`;
  const imageUrl = resolveAbsoluteImageUrl(project.ogImage || project.coverImage);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.seoTitle?.trim() || project.title,
    description:
      project.seoDescription?.trim() ||
      project.excerpt?.trim() ||
      project.mainObjective?.trim() ||
      DEFAULT_DESCRIPTION,
    image: imageUrl,
    datePublished: project.publishedAt || project.createdAt,
    dateModified: project.updatedAt,
    creator: {
      '@type': 'NGO',
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}${DEFAULT_OG_IMAGE}`,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      {children}
    </>
  );
}
