'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  MapPin,
  CheckCircle2,
  Download,
  BookOpen,
  Target,
  ChevronLeft,
  Globe,
  Users,
  Zap,
  Shield,
  ArrowRight,
  Eye,
  Play,
  FileText,
  Bookmark,
  Link2,
  Check,
  Tag,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import api, { endpoints } from '@/lib/api';
import { Project, PaginatedData } from '@/types';
import { getImageUrl, formatDate, cn, getYoutubeId, getVimeoId } from '@/lib/utils';
import { motion, useScroll, useSpring } from 'framer-motion';
import { ProjectCard } from '@/components/layout/ProjectCard';
import { ShareActions } from '@/components/details/ShareActions';
import { DetailGalleryLightbox } from '@/components/details/DetailGalleryLightbox';
import { DetailSkeleton } from '@/components/details/DetailSkeleton';
import { TableOfContentsCard } from '@/components/details/TableOfContentsCard';
import {
  prepareHtmlWithToc,
  getPdfDisplayName,
  useBookmark,
} from '@/components/details/article-utils';

export default function ProjectDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = React.use(params);
  const [copiedLink, setCopiedLink] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  const { data: project, isLoading } = useQuery<Project>({
    queryKey: ['project-public', slug],
    queryFn: async () => {
      const response = await api.get(`${endpoints.projects}/slug/${slug}`);
      return response.data.data;
    },
  });

  const { data: relatedData } = useQuery<PaginatedData<Project>>({
    queryKey: ['projects-related', project?.id],
    queryFn: async () => {
      const response = await api.get(`${endpoints.projects}/public`, {
        params: { limit: 4 },
      });
      return response.data.data;
    },
    enabled: !!project?.id,
  });

  const relatedProjects = useMemo(() => {
    if (!relatedData?.items || !project?.id) return [];
    return relatedData.items.filter((p) => p.id !== project.id).slice(0, 3);
  }, [relatedData?.items, project?.id]);

  const { html: preparedContent, headings } = useMemo(
    () => prepareHtmlWithToc(project?.content),
    [project?.content],
  );

  const { isSaved, toggleSave } = useBookmark('project', project?.id);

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

  if (isLoading) {
    return <DetailSkeleton />;
  }

  if (!project) {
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
            Projet introuvable
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed mb-7">
            Ce projet est en cours de préparation ou a été déplacé.
          </p>
          <Button
            asChild
            className="rounded-full px-7 h-11 bg-slate-950 dark:bg-white text-white dark:text-black font-semibold text-xs"
          >
            <Link href="/projects">
              <ChevronLeft className="w-4 h-4 mr-1.5" />
              Voir nos réalisations
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const youtubeId = getYoutubeId(project.videoUrl);
  const vimeoId = getVimeoId(project.videoUrl);
  const displayDate = project.publishedAt || project.createdAt;

  const specs = [
    { icon: Zap, label: 'Phase actuelle', value: project.phase },
    { icon: Target, label: 'Objectif principal', value: project.mainObjective },
    { icon: Users, label: 'Partenaires', value: project.partners },
    { icon: Globe, label: 'Zone / Portée', value: project.scope },
  ].filter((spec) => Boolean(spec.value));

  const hasVideo = Boolean(project.videoUrl);
  const hasGallery = Boolean(project.gallery && project.gallery.length > 0);
  const hasPdfs = Boolean(project.pdfFiles && project.pdfFiles.length > 0);

  return (
    <div className="relative min-h-screen bg-background">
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
              href="/projects"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 dark:bg-slate-100 border border-white/15 dark:border-slate-200 text-xs font-medium text-white dark:text-slate-800 hover:bg-white/15 dark:hover:bg-slate-200/80 transition-colors shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Projets</span>
            </Link>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyLink}
                aria-label="Copier le lien"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs font-medium border bg-white/10 dark:bg-slate-100 border-white/15 dark:border-slate-200 text-slate-200 dark:text-slate-700 hover:border-royal-400 dark:hover:border-royal-600 hover:text-white dark:hover:text-royal-600 transition-all"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" />
                    <span className="hidden sm:inline">Copié</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Lien</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={toggleSave}
                aria-label={isSaved ? 'Retirer des favoris' : 'Sauvegarder'}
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
              {project.category?.name && (
                <span className="px-3 py-1 rounded-full bg-royal-600 text-white text-[11px] font-semibold uppercase tracking-wider">
                  {project.category.name}
                </span>
              )}
              {project.phase && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 dark:bg-emerald-50 text-emerald-300 dark:text-emerald-700 border border-emerald-400/25 dark:border-emerald-200 text-[11px] font-semibold uppercase tracking-wider">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {project.phase}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-300 dark:text-slate-600">
                <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                {formatDate(displayDate, 'dd MMM yyyy')}
              </span>
              <span aria-hidden="true" className="text-white/25 dark:text-slate-300">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-300 dark:text-slate-600">
                <Eye className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                {project.views || 0} vues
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
                {project.title}
              </h1>

              {project.excerpt && (
                <p className="text-base sm:text-lg text-slate-300 dark:text-slate-600 leading-relaxed max-w-2xl mx-auto mb-6">
                  {project.excerpt}
                </p>
              )}
            </motion.div>
          </div>

          {/* Dynamic Facts & Share Strip */}
          <div className="flex flex-col items-center justify-center gap-4 pt-6 border-t border-white/10 dark:border-slate-200">
            {(project.scope || project.partners) && (
              <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5">
                {project.scope && (
                  <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-200 dark:text-slate-700 font-medium">
                    <MapPin className="w-4 h-4 text-royal-400 dark:text-royal-600 shrink-0" />
                    <span>{project.scope}</span>
                  </div>
                )}

                {project.partners && (
                  <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-200 dark:text-slate-700 font-medium">
                    <Users className="w-4 h-4 text-royal-400 dark:text-royal-600 shrink-0" />
                    <span className="line-clamp-1 max-w-[260px]">{project.partners}</span>
                  </div>
                )}
              </div>
            )}

            <ShareActions title={project.title} variant="hero" labelText="Partager" className="justify-center" />
          </div>
          </div>
        </div>
      </header>

      {/* ─── 2. MAIN WORKSPACE ─────────────────────────────────────────── */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT: PROJECT CONTENT (8 COLUMNS) */}
          <div className="lg:col-span-8 min-w-0 space-y-8">
            {/* Cover Image */}
            {project.coverImage && (
              <div className="w-full rounded-2xl sm:rounded-3xl overflow-hidden shadow-md bg-slate-100 dark:bg-slate-900 ring-1 ring-slate-200/70 dark:ring-white/10 aspect-[16/9] max-h-[520px]">
                <img
                  src={getImageUrl(project.coverImage)}
                  alt={project.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* Quick Section Jump Pills (horizontally scrollable on mobile) */}
            {(hasVideo || hasGallery || hasPdfs) && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap scrollbar-none">
                <span className="text-xs font-semibold text-slate-400 mr-1 shrink-0">
                  Accès rapide :
                </span>
                <a
                  href="#project-overview"
                  className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-white/10 hover:border-royal-600 hover:text-royal-600 transition-colors shrink-0"
                >
                  Présentation
                </a>
                {hasVideo && (
                  <a
                    href="#video-showcase"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-white/10 hover:border-royal-600 hover:text-royal-600 transition-colors shrink-0"
                  >
                    <Play className="w-3 h-3" /> Vidéo
                  </a>
                )}
                {hasGallery && (
                  <a
                    href="#gallery-section"
                    className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-white/10 hover:border-royal-600 hover:text-royal-600 transition-colors shrink-0"
                  >
                    Galerie ({project.gallery.length})
                  </a>
                )}
                {hasPdfs && (
                  <a
                    href="#project-resources"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-white/10 hover:border-royal-600 hover:text-royal-600 transition-colors shrink-0"
                  >
                    <FileText className="w-3 h-3" /> Dossiers ({project.pdfFiles.length})
                  </a>
                )}
              </div>
            )}

            {/* Rich Content Body */}
            {preparedContent && (
              <article
                id="project-overview"
                className="bg-white dark:bg-slate-900/50 rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-10 border border-slate-200/70 dark:border-white/10 shadow-sm scroll-mt-28"
              >
                <div
                  className="tiptap-content prose prose-base sm:prose-lg dark:prose-invert max-w-none
                    prose-headings:font-display prose-headings:font-bold prose-headings:tracking-tight prose-headings:text-slate-950 dark:prose-headings:text-white prose-headings:scroll-mt-28
                    prose-h2:text-xl sm:prose-h2:text-2xl prose-h2:mt-8 prose-h2:mb-3 prose-h2:pb-2.5 prose-h2:border-b prose-h2:border-slate-200/70 dark:prose-h2:border-white/10
                    prose-h3:text-lg sm:prose-h3:text-xl prose-h3:mt-6 prose-h3:mb-2.5
                    prose-p:text-slate-700 dark:prose-p:text-slate-300 prose-p:leading-[1.8] prose-p:my-4
                    prose-a:text-royal-600 dark:prose-a:text-royal-400 prose-a:font-semibold prose-a:no-underline hover:prose-a:underline
                    prose-img:rounded-2xl prose-img:shadow-md"
                  dangerouslySetInnerHTML={{ __html: preparedContent }}
                />

                {project.tags && project.tags.length > 0 && (
                  <div className="mt-10 pt-6 border-t border-slate-200/70 dark:border-white/10 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 mr-1">
                      <Tag className="w-3.5 h-3.5 text-royal-600" /> Thématiques :
                    </span>
                    {project.tags.map((tag, idx) => (
                      <span
                        key={`${tag}-${idx}`}
                        className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200/60 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            )}

            {/* Video Showcase */}
            {project.videoUrl && (
              <section
                id="video-showcase"
                className="pt-4 scroll-mt-28"
              >
                <div className="mb-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-royal-600 dark:text-royal-400 mb-1.5">
                    Médiathèque
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-950 dark:text-white">
                    L&apos;impact en mouvement
                  </h2>
                </div>
                <div className="aspect-video rounded-2xl sm:rounded-3xl overflow-hidden shadow-md border border-slate-200/80 dark:border-white/10 bg-slate-950 relative">
                  {youtubeId ? (
                    <iframe
                      src={`https://www.youtube.com/embed/${youtubeId}?autoplay=0&rel=0`}
                      title={`Vidéo — ${project.title}`}
                      className="absolute inset-0 w-full h-full"
                      allowFullScreen
                    />
                  ) : vimeoId ? (
                    <iframe
                      src={`https://player.vimeo.com/video/${vimeoId}`}
                      title={`Vidéo — ${project.title}`}
                      className="absolute inset-0 w-full h-full"
                      allowFullScreen
                    />
                  ) : (
                    <video
                      src={getImageUrl(project.videoUrl)}
                      controls
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              </section>
            )}

            {/* Interactive Photo Gallery */}
            {hasGallery && (
              <DetailGalleryLightbox
                images={project.gallery}
                title={project.title}
                eyebrow="Sur le Terrain"
                heading="Galerie du Projet"
                subtitle="Cliquez sur une image pour l'explorer en plein écran."
              />
            )}
          </div>

          {/* RIGHT: STICKY SIDEBAR (4 COLUMNS) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
            {/* Table of Contents */}
            <TableOfContentsCard headings={headings} />

            {/* Technical Specs Card */}
            {specs.length > 0 && (
              <div className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-white/10 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 dark:border-white/5 bg-slate-50/70 dark:bg-slate-950/40 flex items-center gap-2.5">
                  <Shield className="w-4 h-4 text-royal-600 dark:text-royal-400" />
                  <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-slate-900 dark:text-white">
                    Fiche Technique
                  </h3>
                </div>

                <div className="p-5 divide-y divide-slate-100 dark:divide-white/5">
                  {specs.map((spec, i) => (
                    <div
                      key={spec.label}
                      className={cn('flex items-start gap-3.5', i > 0 ? 'pt-4' : '', i < specs.length - 1 ? 'pb-4' : '')}
                    >
                      <div className="w-9 h-9 rounded-xl bg-royal-600/10 border border-royal-600/15 flex items-center justify-center shrink-0">
                        <spec.icon className="w-4 h-4 text-royal-600 dark:text-royal-400" />
                      </div>
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-[11px] font-medium text-slate-400">
                          {spec.label}
                        </p>
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug break-words">
                          {spec.value}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PDF Documents */}
            {hasPdfs && (
              <div
                id="project-resources"
                className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-white/10 shadow-sm overflow-hidden scroll-mt-28"
              >
                <div className="px-5 py-4 border-b border-slate-100 dark:border-white/5 bg-slate-50/70 dark:bg-slate-950/40 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <FileText className="w-4 h-4 text-royal-600 dark:text-royal-400" />
                    <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-slate-900 dark:text-white">
                      Dossiers Techniques
                    </h3>
                  </div>
                  <span className="text-xs font-semibold text-royal-600 dark:text-royal-400">
                    {project.pdfFiles.length} PDF
                  </span>
                </div>
                <div className="p-4 space-y-2">
                  {project.pdfFiles.map((file, i) => (
                    <a
                      key={i}
                      href={`/api/download?url=${encodeURIComponent(getImageUrl(file))}&filename=${encodeURIComponent(`${project.title}-doc-${i + 1}.pdf`)}`}
                      className="group flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/60 dark:border-white/10 hover:border-royal-600/50 hover:bg-royal-50/40 dark:hover:bg-royal-500/10 transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-royal-600/10 text-royal-600 dark:text-royal-400 flex items-center justify-center shrink-0 text-[10px] font-bold">
                          PDF
                        </div>
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {getPdfDisplayName(file, 'Dossier Technique', i)}
                        </span>
                      </div>
                      <Download className="w-4 h-4 text-slate-400 group-hover:text-royal-600 dark:group-hover:text-royal-400 shrink-0 transition-transform group-hover:translate-y-0.5" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Support CTA Card */}
            <div className="relative overflow-hidden p-6 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-royal-600 to-royal-800 text-white shadow-lg shadow-royal-600/15">
              <div className="absolute -right-10 -top-10 w-32 h-32 bg-white/15 rounded-full blur-2xl pointer-events-none" />
              <div className="relative z-10">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/80 mb-1.5">
                  Participer à l&apos;action
                </p>
                <h4 className="text-lg font-display font-bold tracking-tight mb-2 leading-snug">
                  Soutenir nos initiatives — ADL Tunisie
                </h4>
                <p className="text-xs text-white/80 mb-5 leading-relaxed">
                  Vous souhaitez devenir partenaire ou contribuer à nos actions de développement local ? Échangeons ensemble.
                </p>
                <Button
                  asChild
                  className="w-full h-10 rounded-xl bg-white text-royal-700 font-semibold text-xs hover:bg-slate-100 border-none shadow-sm transition-all"
                >
                  <Link href="/contact" className="inline-flex items-center justify-center gap-2">
                    <span>Nous Contacter</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* ─── 3. RELATED PROJECTS ───────────────────────────────────────── */}
      {relatedProjects.length > 0 && (
        <section className="py-14 sm:py-20 bg-slate-50/70 dark:bg-slate-900/30 border-t border-slate-200/60 dark:border-white/5">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-royal-600 dark:text-royal-400 mb-2">
                  Poursuivre l&apos;exploration
                </p>
                <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-950 dark:text-white">
                  Autres Réalisations
                </h2>
              </div>
              <Link
                href="/projects"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-royal-600 dark:hover:text-royal-400 transition-colors group"
              >
                <span>Tous les projets</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {relatedProjects.map((item) => (
                <ProjectCard key={item.id} project={item} className="mb-0" />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
