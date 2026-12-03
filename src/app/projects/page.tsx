'use client';

import {
  BookOpen,
  LayoutGrid,
  List,
  PlayCircle,
  X,
  Loader2,
  Plus,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/layout/PageHeader';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import api, { endpoints } from '@/lib/api';
import { Project, ProjectCategory, PaginatedData, ProjectMediaItem, Video } from '@/types';
import { ProjectCard, ProjectSkeleton } from '@/components/layout/ProjectCard';
import { getImageUrl, cn } from '@/lib/utils';
import React from 'react';

function shuffleItems<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function ProjectsPage() {
  const [search, setSearch] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);
  const [layout, setLayout] = React.useState<'grid' | 'row'>('grid');
  const [selectedVideo, setSelectedVideo] = React.useState<Video | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = React.useState<number | null>(null);
  const limit = 8;

  // 1. Fetch Categories
  const { data: categories } = useQuery<ProjectCategory[]>({
    queryKey: ['categories-projects'],
    queryFn: async () => {
      const response = await api.get(endpoints.categories.projects);
      return response.data.data;
    }
  });

  const { 
    data, 
    fetchNextPage, 
    hasNextPage, 
    isFetchingNextPage, 
    isLoading 
  } = useInfiniteQuery<PaginatedData<Project>>({
    queryKey: ['projects-public-infinite', search, selectedCategory, limit],
    initialPageParam: 1,
    queryFn: async ({ pageParam = 1 }) => {
      const response = await api.get(`${endpoints.projects}/public`, {
        params: { 
          page: pageParam, 
          limit, 
          search, 
          categoryId: selectedCategory === 'all' ? undefined : selectedCategory 
        }
      });
      return response.data.data;
    },
    getNextPageParam: (lastPage) => lastPage.hasNext ? lastPage.page + 1 : undefined,
  });

  const allProjects = React.useMemo(
    () => data?.pages.flatMap((page) => page.items) ?? [],
    [data]
  );

  // 3. Fetch random images strictly from published projects (max 15)
  const { data: projectMediaResponse } = useQuery<{ items: ProjectMediaItem[]; total: number }>({
    queryKey: ['projects-public-media'],
    queryFn: async () => (await api.get(`${endpoints.projects}/public/media`, { params: { limit: 15 } })).data.data,
    refetchOnWindowFocus: false,
  });

  const projectMedia = React.useMemo<ProjectMediaItem[]>(() => {
    const remoteItems = projectMediaResponse?.items;
    if (remoteItems && remoteItems.length > 0) {
      return remoteItems.slice(0, 15);
    }

    // Fallback strictly from loaded projects (coverImage + gallery), never unrelated media
    const byUrl = new Map<string, ProjectMediaItem>();
    for (const project of allProjects) {
      const candidates = [project.coverImage, ...(project.gallery || [])];
      for (const rawUrl of candidates) {
        const url = typeof rawUrl === 'string' ? rawUrl.trim() : '';
        if (!url || byUrl.has(url)) continue;
        byUrl.set(url, {
          id: `${project.id}:${byUrl.size}`,
          url,
          alt: project.title,
          projectId: project.id,
          projectSlug: project.slug,
          projectTitle: project.title,
        });
      }
    }
    return shuffleItems(Array.from(byUrl.values())).slice(0, 15);
  }, [projectMediaResponse?.items, allProjects]);

  React.useEffect(() => {
    if (selectedImageIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedImageIndex(null);
      if (e.key === 'ArrowRight') {
        setSelectedImageIndex((prev) =>
          prev === null || projectMedia.length === 0 ? null : (prev + 1) % projectMedia.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setSelectedImageIndex((prev) =>
          prev === null || projectMedia.length === 0
            ? null
            : (prev - 1 + projectMedia.length) % projectMedia.length
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedImageIndex, projectMedia.length]);

  const activeGalleryImage =
    selectedImageIndex !== null && projectMedia[selectedImageIndex]
      ? projectMedia[selectedImageIndex]
      : null;

  const { data: videoItems } = useQuery<PaginatedData<Video>>({
    queryKey: ['videos-mediatheque'],
    queryFn: async () => (await api.get(`${endpoints.videos}/public?limit=12`)).data.data
  });

  const totalProjectsCount = data?.pages?.[0]?.total;

  return (
    <div className="pb-20 bg-background">
      {/* ─── HEADER ─────────────────────────────────────────────────────── */}
      <PageHeader
        title="Nos"
        highlight="Projets"
        description="Découvrez les projets et initiatives menés sur le terrain par l'ADL Tunisie."
        search={{
          value: search,
          onChange: setSearch,
          placeholder: 'Explorer nos projets...',
          ariaLabel: 'Rechercher un projet',
        }}
        meta={[
          ...(typeof totalProjectsCount === 'number' && totalProjectsCount > 0
            ? [{ value: String(totalProjectsCount), label: totalProjectsCount > 1 ? 'Projets' : 'Projet' }]
            : []),
          ...(categories?.length
            ? [{ value: String(categories.length), label: categories.length > 1 ? 'Catégories' : 'Catégorie' }]
            : []),
        ]}
      />

      <div className="max-w-[1400px] px-4 sm:px-6 lg:px-8 mx-auto mt-2">
        {/* Toolbar */}
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 items-stretch lg:items-center justify-between mb-8 pb-6 border-b border-slate-100 dark:border-white/5">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap sm:overflow-visible scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={cn(
                'h-9 sm:h-10 px-4 rounded-full text-xs font-medium border transition-all duration-200 shrink-0',
                selectedCategory === 'all' || !selectedCategory
                  ? 'bg-slate-950 text-white border-slate-950 dark:bg-white dark:text-slate-950 dark:border-white shadow-sm'
                  : 'bg-white dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 border-slate-200/80 dark:border-white/10 hover:border-royal-600 hover:text-royal-600'
              )}
            >
              Tous les Projets
            </button>
            {categories?.map((cat) => (
              <button
                type="button"
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={cn(
                  'h-9 sm:h-10 px-4 rounded-full text-xs font-medium border transition-all duration-200 shrink-0',
                  selectedCategory === cat.id
                    ? 'bg-slate-950 text-white border-slate-950 dark:bg-white dark:text-slate-950 dark:border-white shadow-sm'
                    : 'bg-white dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 border-slate-200/80 dark:border-white/10 hover:border-royal-600 hover:text-royal-600'
                )}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-end shrink-0">
            <div className="flex items-center gap-1 p-1 bg-slate-100/80 dark:bg-slate-900/60 rounded-full border border-slate-200/60 dark:border-white/10">
              <button
                type="button"
                onClick={() => setLayout('grid')}
                aria-label="Affichage en grille"
                className={cn(
                  'w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all duration-200',
                  layout === 'grid' ? 'bg-white dark:bg-slate-800 text-royal-600 shadow-sm' : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'
                )}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setLayout('row')}
                aria-label="Affichage en liste"
                className={cn(
                  'w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all duration-200',
                  layout === 'row' ? 'bg-white dark:bg-slate-800 text-royal-600 shadow-sm' : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'
                )}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Projects Content */}
        <div className={cn(
          layout === 'grid' 
            ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-12" 
            : "flex flex-col gap-6"
        )}>
          {isLoading ? (
            Array.from({ length: 6 }).map((_, i) => <ProjectSkeleton key={i} layout={layout} />)
          ) : allProjects.length === 0 ? (
            <div className="col-span-full py-32 text-center">
              <BookOpen className="w-16 h-16 mx-auto mb-8 text-slate-200 dark:text-slate-800" />
              <h3 className="text-2xl font-display font-bold uppercase tracking-tight text-slate-950 dark:text-white mb-4">Aucun résultat</h3>
              <p className="text-slate-500 dark:text-slate-400 font-light">Nous n'avons trouvé aucun projet correspondant à vos critères.</p>
            </div>
          ) : (
            allProjects.map((project) => (
              <ProjectCard key={project.id} project={project} layout={layout} />
            ))
          )}
          
          {/* Skeleton for next page */}
          {isFetchingNextPage && Array.from({ length: 3 }).map((_, i) => <ProjectSkeleton key={`next-${i}`} layout={layout} />)}
        </div>

        {/* See More Action */}
        {hasNextPage && (
          <div className="mt-16 flex flex-col items-center gap-8">
            <div className="h-px w-24 bg-slate-200 dark:bg-white/10" />
            <Button 
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              className="h-16 px-16 rounded-full bg-slate-950 dark:bg-white text-white dark:text-black hover:bg-royal-600 dark:hover:bg-royal-600 dark:hover:text-white transition-all duration-500 shadow-2xl shadow-royal-900/20 group"
            >
              {isFetchingNextPage ? (
                <>
                  <Loader2 className="w-4 h-4 mr-3 animate-spin" />
                  Chargement...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-3 group-hover:rotate-90 transition-transform" />
                  Voir plus de projets
                </>
              )}
            </Button>
          </div>
        )}

        {!hasNextPage && allProjects.length > 0 && (
          <div className="mt-16 flex flex-col items-center text-slate-400">
            <div className="h-px w-24 bg-slate-100 dark:bg-white/5 mb-8" />
            <p className="text-[10px] font-bold uppercase tracking-[0.4em]">Fin des réalisations</p>
          </div>
        )}
      </div>

      {/* ─── INVERTED THEME TICKER BANNER (WITH SMOOTH FADE) ───────── */}
      <section className="mt-16 w-full bg-slate-950 dark:bg-white py-8 lg:py-10 overflow-hidden relative border-y border-white/5 dark:border-slate-200 transition-colors duration-700">
        {/* Left Side Smooth Fade */}
        <div className="absolute left-0 top-0 bottom-0 w-32 md:w-64 z-10 bg-gradient-to-r from-slate-950 dark:from-white to-transparent pointer-events-none" />
        
        <div className="flex animate-marquee hover:[animation-play-state:paused] whitespace-nowrap items-center gap-16 cursor-default relative z-0">
          {[1, 2].map((i) => (
            <div key={i} className="flex items-center gap-16">
              <span className="text-3xl md:text-5xl font-display font-bold uppercase tracking-tighter text-white dark:text-slate-950 transition-colors duration-500 hover:text-royal-400 dark:hover:text-royal-600">
                Bâtir demain
              </span>
              <span className="text-slate-800 dark:text-slate-200 font-display text-4xl">•</span>
              <span className="text-3xl md:text-5xl font-display font-bold uppercase tracking-tighter text-white dark:text-slate-950 transition-colors duration-500 hover:text-royal-400 dark:hover:text-royal-600">
                Kairouan 2025
              </span>
              <span className="text-slate-800 dark:text-slate-200 font-display text-4xl">•</span>
              <span className="text-3xl md:text-5xl font-display font-bold uppercase tracking-tighter text-white dark:text-slate-950 transition-colors duration-500 hover:text-royal-400 dark:hover:text-royal-600">
                Innovation & Impact
              </span>
              <span className="text-slate-800 dark:text-slate-200 font-display text-4xl">•</span>
              <span className="text-3xl md:text-5xl font-display font-bold uppercase tracking-tighter text-white dark:text-slate-950 transition-colors duration-500 hover:text-royal-400 dark:hover:text-royal-600">
                Transparence Totale
              </span>
              <span className="text-slate-800 dark:text-slate-200 font-display text-4xl">•</span>
              <span className="text-3xl md:text-5xl font-display font-bold uppercase tracking-tighter text-white dark:text-slate-950 transition-colors duration-500 hover:text-royal-400 dark:hover:text-royal-600">
                Gouvernance Ouverte
              </span>
              <span className="text-slate-800 dark:text-slate-200 font-display text-4xl">•</span>
              <span className="text-3xl md:text-5xl font-display font-bold uppercase tracking-tighter text-white dark:text-slate-950 transition-colors duration-500 hover:text-royal-400 dark:hover:text-royal-600">
                Impact Durable
              </span>
              <span className="text-slate-800 dark:text-slate-200 font-display text-4xl">•</span>
              <span className="text-3xl md:text-5xl font-display font-bold uppercase tracking-tighter text-white dark:text-slate-950 transition-colors duration-500 hover:text-royal-400 dark:hover:text-royal-600">
                Futur Commun
              </span>
              <span className="text-slate-800 dark:text-slate-200 font-display text-4xl">•</span>
            </div>
          ))}
        </div>

        {/* Right Side Smooth Fade */}
        <div className="absolute right-0 top-0 bottom-0 w-32 md:w-64 z-10 bg-gradient-to-l from-slate-950 dark:from-white to-transparent pointer-events-none" />
      </section>

      {/* ─── PROJECT MEDIA & VIDEOS SECTION ────────────────────────── */}
      {(projectMedia.length > 0 || (videoItems?.items?.length ?? 0) > 0) && (
        <section className="mt-16 pt-12 border-t border-slate-100 dark:border-white/5">
          <div className="max-w-[1400px] px-4 sm:px-6 lg:px-8 mx-auto space-y-16">
            {/* Project-Only Random 15-Photo Gallery */}
            {projectMedia.length > 0 && (
              <div>
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-950 dark:text-white">
                      Galerie des Projets
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                      Aperçu visuel issu exclusivement de nos réalisations sur le terrain.
                    </p>
                  </div>
                  <span className="inline-flex items-center self-start sm:self-auto px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 text-xs font-medium text-slate-600 dark:text-slate-300">
                    {projectMedia.length} {projectMedia.length > 1 ? 'photos' : 'photo'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                  {projectMedia.map((item, idx) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => setSelectedImageIndex(idx)}
                      className="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-white/10 cursor-pointer shadow-sm hover:shadow-lg transition-all duration-300 text-left focus:outline-none focus:ring-2 focus:ring-royal-600"
                    >
                      <img
                        src={getImageUrl(item.url)}
                        alt={item.alt || item.projectTitle}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-3">
                        <span className="text-xs font-medium text-white line-clamp-2">
                          {item.projectTitle}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Video Carousel (if any) */}
            {(videoItems?.items?.length ?? 0) > 0 && (
              <div className="relative group/videos">
                <div className="mb-8">
                  <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-950 dark:text-white">
                    Reportages Vidéo
                  </h2>
                </div>

                {/* Navigation Arrows for Horizontal Scroll */}
                <div className="absolute top-[48%] -translate-y-1/2 -left-4 lg:-left-6 z-30 opacity-0 group-hover/videos:opacity-100 transition-all duration-300 hidden md:block">
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('videos-scroll-grid');
                      el?.scrollBy({ left: -450, behavior: 'smooth' });
                    }}
                    aria-label="Vidéos précédentes"
                    className="w-12 h-12 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-950 dark:text-white hover:bg-royal-600 hover:text-white transition-all shadow-lg"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                </div>

                <div className="absolute top-[48%] -translate-y-1/2 -right-4 lg:-right-6 z-30 opacity-0 group-hover/videos:opacity-100 transition-all duration-300 hidden md:block">
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('videos-scroll-grid');
                      el?.scrollBy({ left: 450, behavior: 'smooth' });
                    }}
                    aria-label="Vidéos suivantes"
                    className="w-12 h-12 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-950 dark:text-white hover:bg-royal-600 hover:text-white transition-all shadow-lg"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                <div
                  id="videos-scroll-grid"
                  className="flex overflow-x-auto gap-6 md:gap-8 pb-6 snap-x snap-mandatory hide-scrollbar scroll-smooth px-1"
                >
                  {videoItems?.items?.map((video) => (
                    <div
                      key={video.id}
                      className="group cursor-pointer shrink-0 w-[85vw] md:w-[420px] snap-center"
                      onClick={() => setSelectedVideo(video)}
                    >
                      <div className="relative aspect-video rounded-3xl overflow-hidden mb-4 bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-white/10 shadow-sm group-hover:shadow-xl transition-all duration-500">
                        <img
                          src={video.thumbnail || "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?q=80&w=2070&auto=format&fit=crop"}
                          alt={video.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                        <div className="absolute inset-0 bg-slate-950/20 group-hover:bg-slate-950/10 transition-colors flex items-center justify-center">
                          <div className="w-16 h-16 rounded-full bg-white/25 backdrop-blur-md border border-white/30 flex items-center justify-center group-hover:scale-110 group-hover:bg-royal-600 group-hover:border-royal-600 transition-all duration-300 shadow-lg">
                            <PlayCircle className="w-8 h-8 text-white fill-current" />
                          </div>
                        </div>
                      </div>
                      <div className="px-1">
                        <h3 className="text-lg font-display font-bold tracking-tight text-slate-950 dark:text-white group-hover:text-royal-600 transition-colors mb-1">
                          {video.title}
                        </h3>
                        {video.duration && video.duration !== '00:00' && (
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {video.duration}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ─── MODALS ─────────────────────────────────────────────────── */}
      {/* Video Modal */}
      {selectedVideo && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-10 animate-in fade-in duration-500">
          <div className="absolute inset-0 bg-slate-950/98 backdrop-blur-3xl" onClick={() => setSelectedVideo(null)} />
          
          <div className="relative w-full max-w-7xl h-auto md:max-h-[85vh] bg-slate-900/50 rounded-[2.5rem] lg:rounded-[3.5rem] overflow-hidden border border-white/10 shadow-[0_0_100px_rgba(30,58,138,0.3)] flex flex-col lg:flex-row">
            
            {/* Video Player Side */}
            <div className="relative flex-1 aspect-video lg:aspect-auto bg-black overflow-hidden group/video">
              <iframe 
                src={(() => {
                  if (!selectedVideo.url) return '';
                  const url = selectedVideo.url;
                  let videoId = '';
                  
                  if (url.includes('v=')) {
                    videoId = url.split('v=')[1].split('&')[0];
                  } else if (url.includes('youtu.be/')) {
                    videoId = url.split('youtu.be/')[1].split('?')[0];
                  } else if (url.includes('shorts/')) {
                    videoId = url.split('shorts/')[1].split('?')[0];
                  } else if (url.includes('embed/')) {
                    videoId = url.split('embed/')[1].split('?')[0];
                  }

                  return videoId ? `https://www.youtube.com/embed/${videoId}?autoplay=1&modestbranding=1&rel=0` : url;
                })()}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>

            {/* Content Side */}
            <div className="w-full lg:w-[400px] xl:w-[450px] bg-slate-900/40 backdrop-blur-2xl p-8 md:p-12 lg:p-14 flex flex-col border-t lg:border-t-0 lg:border-l border-white/5 overflow-y-auto">
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-10">
                  <span className="text-[10px] font-bold uppercase tracking-[0.4em] text-royal-500">Médiathèque</span>
                  <div className="w-12 h-[1px] bg-white/10" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.4em] text-slate-400">
                    {selectedVideo.duration && selectedVideo.duration !== '00:00' ? selectedVideo.duration : 'Vidéo'}
                  </span>
                </div>

                <h3 className="text-3xl md:text-4xl font-display font-bold text-white uppercase tracking-tighter leading-[0.9] mb-10">
                  {selectedVideo.title}
                </h3>

                <div className="space-y-6">
                  <p className="text-slate-400 text-sm md:text-base leading-relaxed font-light">
                    {selectedVideo.description || "Ce reportage illustre l'impact direct de nos initiatives locales à Kairouan, capturant les moments clés de notre engagement communautaire et les résultats concrets de nos projets de développement."}
                  </p>
                  
                  <div className="pt-8 space-y-4">
                    <div className="flex items-center gap-4 py-3 border-y border-white/5">
                      <div className="w-2 h-2 rounded-full bg-royal-600 shadow-[0_0_10px_rgba(30,58,138,0.8)]" />
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300">Contenu Officiel ADL</span>
                    </div>
                    <div className="flex items-center gap-4 py-3 border-b border-white/5">
                      <div className="w-2 h-2 rounded-full bg-slate-500" />
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300">Archive Institutionnelle</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-12 lg:mt-20">
                <button 
                  onClick={() => setSelectedVideo(null)}
                  className="w-full h-14 rounded-full bg-white text-slate-950 font-bold text-[10px] uppercase tracking-[0.3em] hover:bg-royal-500 hover:text-white transition-all duration-500"
                >
                  Fermer la vue
                </button>
              </div>
            </div>

            {/* Mobile Close Button */}
            <button 
              onClick={() => setSelectedVideo(null)}
              className="absolute top-6 right-6 z-50 w-12 h-12 rounded-full bg-black/40 backdrop-blur-xl border border-white/10 flex items-center justify-center text-white transition-all hover:bg-white hover:text-black lg:hidden"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}

      {/* Project Image Lightbox */}
      {activeGalleryImage && selectedImageIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeGalleryImage.projectTitle}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8 animate-in fade-in duration-300"
        >
          <div
            className="absolute inset-0 bg-slate-950/90 backdrop-blur-md"
            onClick={() => setSelectedImageIndex(null)}
          />
          <div className="relative z-10 w-full max-w-5xl rounded-3xl overflow-hidden shadow-2xl border border-white/10 bg-slate-950">
            <button
              type="button"
              onClick={() => setSelectedImageIndex(null)}
              aria-label="Fermer"
              className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-black/50 hover:bg-white hover:text-slate-950 text-white flex items-center justify-center transition-colors border border-white/15"
            >
              <X className="w-5 h-5" />
            </button>

            {projectMedia.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedImageIndex(
                      (selectedImageIndex - 1 + projectMedia.length) % projectMedia.length
                    )
                  }
                  aria-label="Image précédente"
                  className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/50 hover:bg-white hover:text-slate-950 text-white flex items-center justify-center transition-colors border border-white/15"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedImageIndex((selectedImageIndex + 1) % projectMedia.length)
                  }
                  aria-label="Image suivante"
                  className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/50 hover:bg-white hover:text-slate-950 text-white flex items-center justify-center transition-colors border border-white/15"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <div className="aspect-[16/10] max-h-[75vh] w-full bg-black flex items-center justify-center">
              <img
                src={getImageUrl(activeGalleryImage.url)}
                alt={activeGalleryImage.alt || activeGalleryImage.projectTitle}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="px-5 py-4 bg-slate-950 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {activeGalleryImage.projectTitle}
                </p>
                <p className="text-xs text-slate-400">
                  {selectedImageIndex + 1} / {projectMedia.length}
                </p>
              </div>
              <Link
                href={`/projects/${activeGalleryImage.projectSlug}`}
                onClick={() => setSelectedImageIndex(null)}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-white text-slate-950 hover:bg-royal-600 hover:text-white text-xs font-semibold transition-colors shrink-0"
              >
                <span>Voir le projet</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
