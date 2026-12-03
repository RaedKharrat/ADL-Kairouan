import { cache } from 'react';
import type { Metadata } from 'next';
import type { BlogPost } from '@/types';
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

const getBlogPost = cache(async (slug: string): Promise<BlogPost | null> => {
  return fetchPublicResource<BlogPost>(`/blog/slug/${encodeURIComponent(slug)}`);
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPost(slug);

  if (!post) {
    return createPageMetadata({
      title: 'Article',
      description: DEFAULT_DESCRIPTION,
      path: `/blog/${slug}`,
    });
  }

  const title = post.seoTitle?.trim() || post.title;
  const description = post.seoDescription?.trim() || post.excerpt?.trim() || DEFAULT_DESCRIPTION;
  const canonicalPath = `/blog/${post.slug || slug}`;
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  const imageUrl = resolveAbsoluteImageUrl(post.ogImage || post.coverImage);
  const keywords = post.seoKeywords?.length
    ? post.seoKeywords
    : post.tags?.map((tag) => tag.name).filter(Boolean);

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
      publishedTime: post.publishedAt || post.createdAt,
      modifiedTime: post.updatedAt,
      authors: [post.author?.name || SITE_NAME],
      images: [
        {
          url: imageUrl,
          alt: post.title,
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

export default async function BlogDetailLayout({
  params,
  children,
}: {
  params: Promise<{ slug: string }>;
  children: React.ReactNode;
}) {
  const { slug } = await params;
  const post = await getBlogPost(slug);

  if (!post) {
    return <>{children}</>;
  }

  const canonicalUrl = `${SITE_URL}/blog/${post.slug || slug}`;
  const imageUrl = resolveAbsoluteImageUrl(post.ogImage || post.coverImage);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.seoTitle?.trim() || post.title,
    description: post.seoDescription?.trim() || post.excerpt?.trim() || DEFAULT_DESCRIPTION,
    image: imageUrl,
    datePublished: post.publishedAt || post.createdAt,
    dateModified: post.updatedAt,
    author: {
      '@type': post.author?.name ? 'Person' : 'Organization',
      name: post.author?.name || SITE_NAME,
    },
    publisher: {
      '@type': 'NGO',
      name: SITE_NAME,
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
