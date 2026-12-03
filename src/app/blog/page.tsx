'use client';

import React from 'react';
import { BookOpen, LayoutGrid, List, Loader2, Plus, RotateCcw } from 'lucide-react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import api, { endpoints } from '@/lib/api';
import { BlogPost, PaginatedData, BlogCategory } from '@/types';
import { BlogCard, BlogSkeleton } from '@/components/layout/BlogCard';
import { PageHeader } from '@/components/layout/PageHeader';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';

export default function BlogPage() {
  const [search, setSearch] = React.useState('');
  const [layout, setLayout] = React.useState<'grid' | 'row'>('grid');
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);
  const limit = 9;

  // 1. Fetch Categories
  const { data: categories } = useQuery<BlogCategory[]>({
    queryKey: ['blog-categories'],
    queryFn: async () => {
      const response = await api.get(endpoints.categories.blog);
      return response.data.data;
    },
  });

  // 2. Fetch Featured Post
  const { data: featuredPosts } = useQuery<BlogPost[]>({
    queryKey: ['blog-featured'],
    queryFn: async () => {
      const response = await api.get(`${endpoints.blog}/featured?limit=1`);
      return response.data.data;
    },
  });

  // 3. Fetch Blog Posts (Infinite)
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteQuery<PaginatedData<BlogPost>>({
    queryKey: ['blog-public-infinite', search, selectedCategory, limit],
    initialPageParam: 1,
    queryFn: async ({ pageParam = 1 }) => {
      const response = await api.get(`${endpoints.blog}/public`, {
        params: {
          page: pageParam,
          limit,
          search: search.trim() || undefined,
          categoryId:
            !selectedCategory || selectedCategory === 'all' ? undefined : selectedCategory,
        },
      });
      return response.data.data;
    },
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.page + 1 : undefined),
  });

  const isFiltered = Boolean(search.trim() || (selectedCategory && selectedCategory !== 'all'));
  const featuredPost = featuredPosts?.[0];
  const showFeatured = !isFiltered && Boolean(featuredPost);

  const allPosts = data?.pages.flatMap((page) => page.items) || [];
  const gridPosts = showFeatured
    ? allPosts.filter((p) => p.id !== featuredPost?.id)
    : allPosts;

  const totalCount = data?.pages?.[0]?.total ?? allPosts.length;

  const handleResetFilters = () => {
    setSearch('');
    setSelectedCategory(null);
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground overflow-hidden">
      {/* ─── HEADER ─────────────────────────────────────────────────────── */}
      <PageHeader
        title="Actualités"
        highlight="& Journal"
        description="Suivez les actualités, événements et publications de l'ADL Tunisie."
        search={{
          value: search,
          onChange: setSearch,
          placeholder: 'Rechercher un article, une thématique...',
          ariaLabel: 'Rechercher un article',
        }}
        meta={[
          ...(totalCount > 0
            ? [{ value: String(totalCount), label: totalCount > 1 ? 'Publications' : 'Publication' }]
            : []),
          ...(categories?.length
            ? [{ value: String(categories.length), label: categories.length > 1 ? 'Catégories' : 'Catégorie' }]
            : []),
        ]}
      />

      {/* ─── EDITORIAL FILTER & LAYOUT STRIP ───────────────────────────── */}
      <section className="py-5 sm:py-6 bg-background border-y border-slate-100 dark:border-white/5">
        <div className="max-w-[1400px] px-4 sm:px-6 lg:px-8 mx-auto flex flex-col lg:flex-row gap-4 lg:gap-6 items-stretch lg:items-center justify-between">
          {/* Category Pills (horizontally scrollable on mobile) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap sm:overflow-visible scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={cn(
                'h-9 sm:h-10 px-4 rounded-full text-xs font-medium border transition-all duration-200 flex items-center gap-2 shrink-0',
                selectedCategory === 'all' || !selectedCategory
                  ? 'bg-slate-950 text-white border-slate-950 dark:bg-white dark:text-slate-950 dark:border-white shadow-sm'
                  : 'bg-white dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 border-slate-200/80 dark:border-white/10 hover:border-royal-600 hover:text-royal-600'
              )}
            >
              <span>Tous</span>
            </button>

            {categories?.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={cn(
                    'h-9 sm:h-10 px-4 rounded-full text-xs font-medium border transition-all duration-200 flex items-center gap-2 shrink-0',
                    isSelected
                      ? 'bg-slate-950 text-white border-slate-950 dark:bg-white dark:text-slate-950 dark:border-white shadow-sm'
                      : 'bg-white dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 border-slate-200/80 dark:border-white/10 hover:border-royal-600 hover:text-royal-600'
                  )}
                >
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>

          {/* Right Controls: Reset & View Switcher */}
          <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
            {isFiltered ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="h-9 px-4 rounded-full border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-500 hover:text-royal-600 hover:border-royal-600 transition-colors inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Réinitialiser</span>
              </button>
            ) : (
              <span className="lg:hidden text-xs text-slate-400">
                {totalCount} {totalCount > 1 ? 'articles' : 'article'}
              </span>
            )}

            <div className="flex items-center gap-1 p-1 bg-slate-100/80 dark:bg-slate-900/60 rounded-full border border-slate-200/60 dark:border-white/10">
              <button
                type="button"
                onClick={() => setLayout('grid')}
                aria-label="Affichage en grille"
                className={cn(
                  'w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all duration-200',
                  layout === 'grid'
                    ? 'bg-white dark:bg-slate-800 text-royal-600 shadow-sm'
                    : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'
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
                  layout === 'row'
                    ? 'bg-white dark:bg-slate-800 text-royal-600 shadow-sm'
                    : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'
                )}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ─── FEATURED STORY SECTION (WHEN UNFILTERED) ──────────────────── */}
      <AnimatePresence mode="wait">
        {showFeatured && featuredPost && (
          <motion.section
            key="featured-section"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="py-20 bg-background"
          >
            <div className="max-w-[1400px] px-6 lg:px-12 mx-auto">
              <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
                <div className="max-w-3xl">
                  <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-royal-600 mb-3">
                    Publication Majeure
                  </p>
                  <h2 className="text-4xl md:text-6xl font-display font-bold uppercase tracking-tighter text-slate-950 dark:text-white leading-[0.88]">
                    À la Une
                  </h2>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-[1px] bg-royal-600" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-950 dark:text-white">
                    Édition Principale
                  </span>
                </div>
              </div>

              <BlogCard post={featuredPost} variant="featured" />
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ─── MAIN PUBLICATIONS FEED (MATCHED TO ACCUEIL TEXTURE) ───────── */}
      <section className="py-20 md:py-28 relative bg-slate-50 dark:bg-slate-900/50 overflow-hidden flex-1">
        {/* Signature Code-Generated Texture: Tiger + Dots (From Accueil) */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.03] dark:opacity-[0.08] text-slate-950 dark:text-white">
          <svg width="100%" height="100%" className="absolute inset-0">
            <filter id="tigerFilterBlog">
              <feTurbulence type="fractalNoise" baseFrequency="0.015 0.08" numOctaves="2" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="30" />
            </filter>
            <pattern id="tigerPatternBlog" x="0" y="0" width="300" height="200" patternUnits="userSpaceOnUse">
              <rect width="300" height="200" fill="transparent" />
              <path
                d="M-50 40 L350 40 M-50 100 L350 100 M-50 160 L350 160"
                stroke="currentColor"
                strokeWidth="12"
                strokeLinecap="round"
                filter="url(#tigerFilterBlog)"
              />
            </pattern>
            <rect width="100%" height="100%" fill="url(#tigerPatternBlog)" />
          </svg>
          <div className="absolute inset-0 bg-[radial-gradient(currentColor_1.5px,transparent_1.5px)] [background-size:40px_40px] opacity-30" />
        </div>

        <div className="max-w-[1400px] px-6 lg:px-12 mx-auto relative z-10">
          {/* Asymmetric Editorial Header (Matched to Accueil) */}
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-8">
            <div className="max-w-3xl">
              <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-royal-600 mb-3">
                {isFiltered ? 'Résultats filtrés' : 'Archives & Récits'}
              </p>
              <h2 className="text-5xl md:text-7xl font-display font-bold uppercase tracking-tighter text-slate-950 dark:text-white leading-[0.85]">
                Toutes les <br /> Publications
              </h2>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-sm text-slate-500 dark:text-slate-400 font-light max-w-[280px]">
                Découvrez les analyses, comptes-rendus et témoignages qui documentent nos actions sur le terrain.
              </p>
              <div className="flex items-center gap-4 pt-3">
                <div className="w-12 h-[1px] bg-royal-600" />
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-950 dark:text-white">
                  {!isLoading ? `${totalCount} Publication${totalCount > 1 ? 's' : ''}` : 'Chargement...'}
                </span>
              </div>
            </div>
          </div>

          {/* Posts Grid / List */}
          <div
            className={cn(
              layout === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-16'
                : 'flex flex-col gap-8'
            )}
          >
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => <BlogSkeleton key={i} />)
            ) : gridPosts.length === 0 ? (
              <div className="col-span-full py-28 px-6 text-center bg-white/70 dark:bg-slate-900/50 backdrop-blur-sm border border-dashed border-slate-200 dark:border-white/10 rounded-[3rem]">
                <BookOpen className="w-14 h-14 mx-auto mb-6 text-slate-300 dark:text-slate-700" />
                <h3 className="text-2xl md:text-3xl font-display font-bold uppercase tracking-tight text-slate-950 dark:text-white mb-3">
                  Aucune publication trouvée
                </h3>
                <p className="text-slate-500 dark:text-slate-400 font-light text-sm md:text-base max-w-md mx-auto mb-8">
                  Aucun article ne correspond à votre recherche actuelle. Essayez d&apos;autres mots-clés ou réinitialisez les filtres.
                </p>
                {isFiltered && (
                  <Button
                    type="button"
                    onClick={handleResetFilters}
                    className="h-12 px-8 rounded-full bg-slate-950 dark:bg-white text-white dark:text-black text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-royal-600 dark:hover:bg-royal-600 dark:hover:text-white transition-all"
                  >
                    Voir toutes les publications
                  </Button>
                )}
              </div>
            ) : (
              gridPosts.map((post) => <BlogCard key={post.id} post={post} layout={layout} />)
            )}

            {isFetchingNextPage &&
              Array.from({ length: 3 }).map((_, i) => <BlogSkeleton key={`next-${i}`} />)}
          </div>

          {/* Load More Action */}
          {hasNextPage && (
            <div className="mt-20 flex flex-col items-center gap-8">
              <Button
                type="button"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="h-14 px-12 rounded-full bg-slate-950 dark:bg-white text-white dark:text-black hover:bg-royal-600 dark:hover:bg-royal-600 dark:hover:text-white transition-all duration-500 shadow-xl group"
              >
                <span className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.3em]">
                  {isFetchingNextPage ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Chargement...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform duration-500" />
                      Charger plus d&apos;articles
                    </>
                  )}
                </span>
              </Button>
            </div>
          )}

          {!hasNextPage && gridPosts.length > 0 && (
            <div className="mt-20 flex flex-col items-center">
              <div className="h-px w-24 bg-slate-200 dark:bg-white/10 mb-6" />
              <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-slate-400">
                Fin des publications
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
