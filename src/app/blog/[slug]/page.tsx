'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Calendar,
  Clock,
  Eye,
  FileText,
  Download,
  ChevronLeft,
  MessageCircle,
  Heart,
  Bookmark,
  Loader2,
  Send,
  Link2,
  Check,
  Tag,
  CornerDownRight,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import api, { endpoints } from '@/lib/api';
import { BlogPost, BlogComment, PaginatedData } from '@/types';
import { getImageUrl, formatDate, cn, getYoutubeId, getVimeoId } from '@/lib/utils';
import { motion, useScroll, useSpring, AnimatePresence } from 'framer-motion';
import { BlogCard } from '@/components/layout/BlogCard';
import { ShareActions } from '@/components/details/ShareActions';
import { DetailGalleryLightbox } from '@/components/details/DetailGalleryLightbox';
import { DetailSkeleton } from '@/components/details/DetailSkeleton';
import { TableOfContentsCard } from '@/components/details/TableOfContentsCard';
import {
  prepareHtmlWithToc,
  getPdfDisplayName,
  useBookmark,
} from '@/components/details/article-utils';

export default function BlogDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = React.use(params);
  const commentInputRef = useRef<HTMLTextAreaElement | null>(null);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  const {
    data: post,
    isLoading,
    refetch: refetchPost,
  } = useQuery<BlogPost>({
    queryKey: ['blog-public', slug],
    queryFn: async () => {
      const response = await api.get(`${endpoints.blog}/slug/${slug}`);
      return response.data.data;
    },
  });

  const { data: relatedData } = useQuery<PaginatedData<BlogPost>>({
    queryKey: ['blog-related', post?.id],
    queryFn: async () => {
      const response = await api.get(`${endpoints.blog}/public`, {
        params: { limit: 4 },
      });
      return response.data.data;
    },
    enabled: !!post?.id,
  });

  const relatedPosts = useMemo(() => {
    if (!relatedData?.items || !post?.id) return [];
    return relatedData.items.filter((item) => item.id !== post.id).slice(0, 3);
  }, [relatedData?.items, post?.id]);

  // ─── Engagement State ───────────────────────────────────────────
  const [hasLiked, setHasLiked] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [commentName, setCommentName] = useState('');
  const [commentText, setCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [commentFeedback, setCommentFeedback] = useState<'success' | 'error' | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (post?.id) {
      const liked = localStorage.getItem(`liked_blog_${post.id}`);
      setHasLiked(Boolean(liked));
    }
    const savedName = localStorage.getItem('adl_commenter_name');
    if (savedName) setCommentName(savedName);
  }, [post?.id]);

  const { isSaved, toggleSave } = useBookmark('blog', post?.id);

  const { data: comments, refetch: refetchComments } = useQuery<BlogComment[]>({
    queryKey: ['blog-comments', post?.id],
    queryFn: async () => {
      const response = await api.get(`${endpoints.blog}/${post?.id}/comments`);
      return response.data.data;
    },
    enabled: !!post?.id,
  });

  const handleLike = async () => {
    if (!post || hasLiked || isLiking) return;
    setIsLiking(true);
    try {
      await api.post(`${endpoints.blog}/${post.id}/like`);
      localStorage.setItem(`liked_blog_${post.id}`, 'true');
      setHasLiked(true);
      refetchPost();
    } catch (error) {
      console.error('Failed to like post', error);
    } finally {
      setIsLiking(false);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!post || !commentText.trim() || !commentName.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setCommentFeedback(null);
    try {
      await api.post(`${endpoints.blog}/${post.id}/comments`, {
        name: commentName.trim(),
        content: commentText.trim(),
      });
      localStorage.setItem('adl_commenter_name', commentName.trim());
      setCommentText('');
      setCommentFeedback('success');
      refetchComments();
      setTimeout(() => setCommentFeedback(null), 4000);
    } catch (error) {
      console.error('Failed to post comment', error);
      setCommentFeedback('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReplyTo = (authorName: string) => {
    const prefix = `@${authorName} `;
    if (!commentText.startsWith(prefix)) {
      setCommentText((prev) => `${prefix}${prev}`);
    }
    commentInputRef.current?.focus();
    commentInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const scrollToComments = () => {
    document.getElementById('comments-section')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const handleCopyLink = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Clipboard blocked
    }
  };

  const { html: preparedHtml, headings } = useMemo(
    () => prepareHtmlWithToc(post?.content),
    [post?.content],
  );

  if (isLoading) {
    return <DetailSkeleton />;
  }

  if (!post) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 sm:px-6 bg-background">
        <div className="max-w-md w-full text-center p-8 sm:p-12 rounded-3xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/70 dark:border-white/10 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-royal-600/10 text-royal-600 flex items-center justify-center mx-auto mb-5">
            <BookOpen className="w-7 h-7" />
          </div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-royal-600 mb-2">
            Erreur 404
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-950 dark:text-white mb-3">
            Article introuvable
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed mb-7">
            L&apos;article que vous recherchez semble avoir été déplacé ou n&apos;est plus disponible.
          </p>
          <Button
            asChild
            className="rounded-full px-7 h-11 bg-slate-950 dark:bg-white text-white dark:text-black font-semibold text-xs"
          >
            <Link href="/blog">
              <ChevronLeft className="mr-1.5 w-4 h-4" /> Retour aux actualités
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const youtubeId = getYoutubeId(post.videoUrl || '');
  const vimeoId = getVimeoId(post.videoUrl || '');
  const hasGallery = Boolean(post.gallery && post.gallery.length > 0);
  const hasPdfs = Boolean(post.pdfFiles && post.pdfFiles.length > 0);
  const hasTags = Boolean(post.tags && post.tags.length > 0);
  const displayDate = post.publishedAt || post.createdAt;
  const commentCount = comments?.length || 0;

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground overflow-x-hidden selection:bg-royal-600 selection:text-white">
      {/* Reading Progress Bar */}
      <motion.div
        className="fixed top-0 left-0 right-0 h-1 bg-gradient-to-r from-royal-600 via-blue-500 to-indigo-400 origin-left z-50"
        style={{ scaleX }}
      />

      {/* ─── 1. MINIMALIST CENTERED HEADER ─────────────────────────────── */}
      <header className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-8">
        <div className="relative overflow-hidden rounded-3xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 border border-white/10 dark:border-slate-200 p-5 sm:p-8 lg:p-12 shadow-xl shadow-slate-950/10 dark:shadow-black/20 transition-colors duration-300">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.22)_1.25px,transparent_1.25px)] dark:bg-[radial-gradient(rgba(15,23,42,0.18)_1.25px,transparent_1.25px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_at_center,black_55%,transparent_100%)] pointer-events-none"
          />
          <div className="relative z-10">
          {/* Top Utility Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-7 sm:mb-9">
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 dark:bg-slate-100 border border-white/15 dark:border-slate-200 text-xs font-medium text-white dark:text-slate-800 hover:bg-white/15 dark:hover:bg-slate-200/80 transition-colors shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Actualités</span>
            </Link>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleLike}
                disabled={hasLiked || isLiking}
                aria-label="Aimer cet article"
                className={cn(
                  'inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs font-medium border transition-all',
                  hasLiked
                    ? 'bg-rose-500/20 dark:bg-rose-50 border-rose-400/30 dark:border-rose-200 text-rose-300 dark:text-rose-600'
                    : 'bg-white/10 dark:bg-slate-100 border-white/15 dark:border-slate-200 text-slate-200 dark:text-slate-700 hover:border-rose-400 hover:text-rose-300 dark:hover:text-rose-600',
                )}
              >
                <Heart className={cn('w-3.5 h-3.5', hasLiked && 'fill-current')} />
                <span>{post.likes || 0}</span>
              </button>

              <button
                type="button"
                onClick={scrollToComments}
                aria-label="Voir la discussion"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs font-medium border bg-white/10 dark:bg-slate-100 border-white/15 dark:border-slate-200 text-slate-200 dark:text-slate-700 hover:border-royal-400 dark:hover:border-royal-600 hover:text-white dark:hover:text-royal-600 transition-all"
              >
                <MessageCircle className="w-3.5 h-3.5 text-royal-400 dark:text-royal-600" />
                <span>{commentCount}</span>
              </button>

              <button
                type="button"
                onClick={toggleSave}
                aria-label={isSaved ? 'Retirer des favoris' : 'Enregistrer'}
                className={cn(
                  'inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs font-medium border transition-all',
                  isSaved
                    ? 'bg-royal-600 text-white border-royal-600 shadow-sm'
                    : 'bg-white/10 dark:bg-slate-100 border-white/15 dark:border-slate-200 text-slate-200 dark:text-slate-700 hover:border-royal-400 dark:hover:border-royal-600 hover:text-white dark:hover:text-royal-600',
                )}
              >
                <Bookmark className={cn('w-3.5 h-3.5', isSaved && 'fill-current')} />
                <span className="hidden sm:inline">
                  {isSaved ? 'Enregistré' : 'Sauvegarder'}
                </span>
              </button>
            </div>
          </div>

          {/* Centered Editorial Content */}
          <div className="flex flex-col items-center text-center">
            {/* Dynamic Meta Line */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 mb-5">
              {post.category?.name && (
                <span className="px-3 py-1 rounded-full bg-royal-600 text-white text-[11px] font-semibold uppercase tracking-wider">
                  {post.category.name}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-300 dark:text-slate-600">
                <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                {formatDate(displayDate, 'dd MMMM yyyy')}
              </span>
              {post.readingTime && (
                <>
                  <span aria-hidden="true" className="text-white/25 dark:text-slate-300">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-300 dark:text-slate-600">
                    <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                    {post.readingTime} min de lecture
                  </span>
                </>
              )}
              <span aria-hidden="true" className="text-white/25 dark:text-slate-300">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-300 dark:text-slate-600">
                <Eye className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                {post.views || 0} vues
              </span>
            </div>

            {/* Title & Lead */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="w-full flex flex-col items-center"
            >
              <h1 className="text-2xl sm:text-4xl lg:text-[2.75rem] font-display font-bold tracking-tight text-white dark:text-slate-950 leading-[1.12] mb-4 max-w-4xl mx-auto">
                {post.title}
              </h1>

              {post.excerpt && (
                <p className="text-base sm:text-lg text-slate-300 dark:text-slate-600 leading-relaxed max-w-2xl mx-auto mb-6">
                  {post.excerpt}
                </p>
              )}
            </motion.div>
          </div>

          {/* Author & Share Strip */}
          <div className="flex flex-col items-center justify-center gap-4 pt-6 border-t border-white/10 dark:border-slate-200">
            {post.author?.name && (
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full overflow-hidden border border-white/15 dark:border-slate-200 shrink-0 bg-royal-600 flex items-center justify-center text-white font-display font-bold text-xs">
                  {post.author.avatar ? (
                    <img
                      src={getImageUrl(post.author.avatar)}
                      alt={post.author.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{post.author.name.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <p className="text-sm font-semibold text-white dark:text-slate-950">
                  {post.author.name}
                </p>
              </div>
            )}

            <ShareActions title={post.title} variant="hero" labelText="Partager" className="justify-center" />
          </div>
          </div>
        </div>
      </header>

      {/* ─── 2. MAIN WORKSPACE: ARTICLE LEFT + DISCUSSION RIGHT ────────── */}
      <section className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT COLUMN: ARTICLE CONTENT (8 COLUMNS) */}
          <div className="lg:col-span-8 min-w-0 space-y-8">
            {/* Cover Media */}
            {(youtubeId || vimeoId || post.coverImage) && (
              <div className="w-full rounded-2xl sm:rounded-3xl overflow-hidden bg-slate-900 ring-1 ring-slate-200/70 dark:ring-white/10 aspect-[16/9] max-h-[520px] shadow-md relative">
                {youtubeId || vimeoId ? (
                  <iframe
                    src={
                      youtubeId
                        ? `https://www.youtube.com/embed/${youtubeId}?autoplay=0&rel=0`
                        : `https://player.vimeo.com/video/${vimeoId}`
                    }
                    title={post.title}
                    className="absolute inset-0 w-full h-full"
                    allowFullScreen
                  />
                ) : post.coverImage ? (
                  <img
                    src={getImageUrl(post.coverImage)}
                    alt={post.title}
                    className="w-full h-full object-cover"
                  />
                ) : null}
              </div>
            )}

            {headings.length >= 2 && <TableOfContentsCard headings={headings} />}

            <article className="bg-white dark:bg-slate-900/50 rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-10 border border-slate-200/70 dark:border-white/10 shadow-sm">
              <div
                className="prose prose-base sm:prose-lg dark:prose-invert max-w-none
                  prose-headings:font-display prose-headings:font-bold prose-headings:tracking-tight prose-headings:text-slate-950 dark:prose-headings:text-white prose-headings:scroll-mt-28
                  prose-h2:text-xl sm:prose-h2:text-2xl prose-h2:mt-8 prose-h2:mb-3 prose-h2:pb-2.5 prose-h2:border-b prose-h2:border-slate-200/70 dark:prose-h2:border-white/10
                  prose-h3:text-lg sm:prose-h3:text-xl prose-h3:mt-6 prose-h3:mb-2.5
                  prose-p:text-slate-700 dark:prose-p:text-slate-300 prose-p:leading-[1.8] prose-p:my-4
                  prose-a:text-royal-600 dark:prose-a:text-royal-400 prose-a:font-semibold prose-a:no-underline hover:prose-a:underline
                  prose-blockquote:border-l-4 prose-blockquote:border-royal-600 prose-blockquote:bg-slate-50 dark:prose-blockquote:bg-slate-900 prose-blockquote:rounded-r-2xl prose-blockquote:py-3 prose-blockquote:px-5 prose-blockquote:not-italic
                  prose-img:rounded-2xl prose-img:shadow-md
                  prose-strong:text-slate-950 dark:prose-strong:text-white"
                dangerouslySetInnerHTML={{ __html: preparedHtml }}
              />

              {/* Tags Strip */}
              {hasTags && (
                <div className="mt-10 pt-6 border-t border-slate-200/70 dark:border-white/10 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 mr-1">
                    <Tag className="w-3.5 h-3.5 text-royal-600" /> Mots-clés :
                  </span>
                  {post.tags?.map((tag, idx) => (
                    <span
                      key={tag.id || idx}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-white/10"
                    >
                      #{typeof tag === 'string' ? tag : tag.name}
                    </span>
                  ))}
                </div>
              )}

              {/* Article Footer Actions */}
              <div className="mt-8 pt-6 border-t border-slate-200/70 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleLike}
                    disabled={hasLiked || isLiking}
                    className={cn(
                      'inline-flex items-center gap-2 h-10 px-4 rounded-full text-xs font-semibold transition-all border',
                      hasLiked
                        ? 'bg-rose-500 text-white border-rose-500 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-white/10 hover:border-rose-400 hover:text-rose-600',
                    )}
                  >
                    <Heart className={cn('w-4 h-4', hasLiked && 'fill-current')} />
                    <span>{hasLiked ? 'Merci !' : 'J’aime'}</span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] bg-black/10 dark:bg-white/10">
                      {post.likes || 0}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-2 h-10 px-4 rounded-full text-xs font-semibold border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-royal-600 hover:text-royal-600 transition-all"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Lien copié</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3.5 h-3.5" />
                        <span>Copier le lien</span>
                      </>
                    )}
                  </button>
                </div>

                <ShareActions title={post.title} labelText="Partager" />
              </div>
            </article>

            {/* PDF Documents Box */}
            {hasPdfs && (
              <div className="p-5 sm:p-8 rounded-2xl sm:rounded-3xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/70 dark:border-white/10">
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-royal-600 dark:text-royal-400 mb-1">
                      Documentation Officielle
                    </p>
                    <h3 className="text-lg sm:text-xl font-display font-bold tracking-tight text-slate-950 dark:text-white">
                      Fichiers &amp; Rapports Associés
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-royal-600/10 text-royal-600 dark:text-royal-400 text-xs font-semibold shrink-0">
                    {post.pdfFiles.length} PDF
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {post.pdfFiles.map((file, i) => (
                    <a
                      key={i}
                      href={`/api/download?url=${encodeURIComponent(getImageUrl(file))}&filename=${encodeURIComponent(`${post.title}-doc-${i + 1}.pdf`)}`}
                      className="group flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 hover:border-royal-600 transition-all shadow-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-royal-600/10 text-royal-600 flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {getPdfDisplayName(file, 'Document', i)}
                          </p>
                          <p className="text-[11px] text-slate-400">Télécharger PDF</p>
                        </div>
                      </div>
                      <Download className="w-4 h-4 text-slate-400 group-hover:text-royal-600 shrink-0 transition-transform group-hover:translate-y-0.5" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Photo Gallery */}
            {hasGallery && (
              <DetailGalleryLightbox
                images={post.gallery}
                title={post.title}
                eyebrow="Captures du Terrain"
                heading="Galerie Photo de l'Activité"
              />
            )}
          </div>

          {/* RIGHT COLUMN: STICKY DISCUSSION SIDEBAR (4 COLUMNS) */}
          <aside
            id="comments-section"
            className="lg:col-span-4 lg:sticky lg:top-24 scroll-mt-24"
          >
            <div className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-sm overflow-hidden flex flex-col lg:max-h-[720px]">
              {/* Header */}
              <div className="px-5 py-4 border-b border-slate-100 dark:border-white/5 bg-slate-50/70 dark:bg-slate-950/40 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-royal-600/10 text-royal-600 dark:text-royal-400 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-display font-bold text-slate-950 dark:text-white truncate">
                      Discussion
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      Contributions citoyennes
                    </p>
                  </div>
                </div>

                <span className="px-2.5 py-1 rounded-full bg-royal-600/10 text-royal-600 dark:text-royal-400 text-xs font-semibold shrink-0">
                  {commentCount}
                </span>
              </div>

              {/* Scrollable Comments Stream */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4 min-h-[220px] max-h-[380px] bg-slate-50/40 dark:bg-slate-950/20">
                {!comments || comments.length === 0 ? (
                  <div className="py-8 text-center px-3">
                    <div className="w-10 h-10 rounded-2xl bg-royal-600/10 text-royal-600 flex items-center justify-center mx-auto mb-2.5">
                      <MessageCircle className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white mb-1">
                      Aucune réaction pour le moment
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Partagez votre avis ci-dessous.
                    </p>
                  </div>
                ) : (
                  comments.map((comment) => {
                    const hasMention = comment.content.startsWith('@');
                    const firstSpaceIdx = comment.content.indexOf(' ');
                    const mentionToken =
                      hasMention && firstSpaceIdx > 1
                        ? comment.content.slice(0, firstSpaceIdx)
                        : null;
                    const restContent = mentionToken
                      ? comment.content.slice(firstSpaceIdx + 1)
                      : comment.content;

                    return (
                      <div key={comment.id} className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-royal-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                          {comment.name.charAt(0).toUpperCase()}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="rounded-2xl rounded-tl-sm bg-white dark:bg-slate-900 px-3.5 py-2.5 border border-slate-200/70 dark:border-white/10 shadow-sm">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-xs font-semibold text-slate-950 dark:text-white truncate">
                                  {comment.name}
                                </span>
                                {comment.isAdmin && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-royal-600/10 text-royal-600 text-[10px] font-semibold shrink-0">
                                    <ShieldCheck className="w-2.5 h-2.5" /> ADL
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-slate-400 shrink-0">
                                {formatDate(comment.createdAt, 'dd MMM')}
                              </span>
                            </div>

                            <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line break-words">
                              {mentionToken && (
                                <span className="font-semibold text-royal-600 dark:text-royal-400 mr-1">
                                  {mentionToken}
                                </span>
                              )}
                              {restContent}
                            </p>
                          </div>

                          <div className="flex items-center gap-3 mt-1 pl-1">
                            <button
                              type="button"
                              onClick={() => handleReplyTo(comment.name)}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-royal-600 transition-colors"
                            >
                              <CornerDownRight className="w-3 h-3" />
                              <span>Répondre</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSubmitComment}
                className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-white/10 space-y-2.5"
              >
                <input
                  id="comment-author-name"
                  type="text"
                  required
                  placeholder="Votre nom complet *"
                  value={commentName}
                  onChange={(e) => setCommentName(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-white/10 text-[16px] sm:text-xs font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-royal-600 transition-colors"
                />

                <div className="relative flex items-end gap-2">
                  <textarea
                    id="comment-form"
                    ref={commentInputRef}
                    required
                    rows={2}
                    placeholder="Ajouter un commentaire..."
                    value={commentText}
                    onChange={(e) => {
                      setCommentText(e.target.value);
                      e.target.style.height = 'auto';
                      e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-white/10 text-[16px] sm:text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-royal-600 transition-colors resize-none"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={isSubmitting || !commentText.trim() || !commentName.trim()}
                    aria-label="Publier le commentaire"
                    className="h-10 w-10 rounded-xl bg-royal-600 hover:bg-royal-500 text-white shrink-0 shadow-sm disabled:opacity-40"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </Button>
                </div>

                <AnimatePresence mode="wait">
                  {commentFeedback === 'success' && (
                    <motion.p
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-xs font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Commentaire publié !
                    </motion.p>
                  )}
                  {commentFeedback === 'error' && (
                    <motion.p
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-xs font-medium text-rose-600 dark:text-rose-400"
                    >
                      Impossible de publier le commentaire pour le moment.
                    </motion.p>
                  )}
                </AnimatePresence>
              </form>
            </div>
          </aside>
        </div>
      </section>

      {/* ─── 3. RELATED ARTICLES ───────────────────────────────────────── */}
      {relatedPosts.length > 0 && (
        <section className="py-14 sm:py-20 bg-slate-50/70 dark:bg-slate-900/30 border-t border-slate-200/60 dark:border-white/5">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-royal-600 dark:text-royal-400 mb-2">
                  Continuer l&apos;exploration
                </p>
                <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-950 dark:text-white">
                  À lire également
                </h2>
              </div>

              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-royal-600 dark:hover:text-royal-400 transition-colors group"
              >
                <span>Tout le journal</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {relatedPosts.map((item) => (
                <BlogCard key={item.id} post={item} className="mb-0" />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
