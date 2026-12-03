'use client';

import React from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface PageHeaderSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel?: string;
}

export interface PageHeaderMetaItem {
  label: string;
  value: string;
}

export interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  highlight?: string;
  description?: string;
  search?: PageHeaderSearchProps;
  meta?: PageHeaderMetaItem[];
  className?: string;
  children?: React.ReactNode;
}

export function PageHeader({
  title,
  highlight,
  description,
  search,
  meta,
  className,
  children,
}: PageHeaderProps) {
  return (
    <section className={cn('w-full px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-8 sm:pb-10', className)}>
      <div className="relative max-w-[1400px] mx-auto bg-slate-950 dark:bg-white text-white dark:text-slate-950 rounded-3xl lg:rounded-[2.5rem] border border-white/10 dark:border-slate-200 shadow-xl shadow-slate-950/10 dark:shadow-black/20 overflow-hidden transition-colors duration-300">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.22)_1.25px,transparent_1.25px)] dark:bg-[radial-gradient(rgba(15,23,42,0.18)_1.25px,transparent_1.25px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_at_center,black_55%,transparent_100%)] pointer-events-none"
        />
        <div className="relative z-10 px-5 py-10 sm:px-10 sm:py-14 lg:px-16 lg:py-16 flex flex-col items-center text-center">
          {/* Main Display Title */}
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold tracking-tight text-white dark:text-slate-950 leading-[1.1] max-w-3xl">
            {title}
            {highlight && (
              <>
                {' '}
                <span className="text-royal-400 dark:text-royal-600">{highlight}</span>
              </>
            )}
          </h1>

          {/* Subtitle / Description */}
          {description && (
            <p className="mt-4 text-sm sm:text-base text-slate-300 dark:text-slate-600 max-w-2xl leading-relaxed">
              {description}
            </p>
          )}

          {/* Integrated Search Input */}
          {search && (
            <div className="w-full max-w-xl mx-auto mt-7 relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500 group-focus-within:text-royal-400 dark:group-focus-within:text-royal-600 transition-colors pointer-events-none" />
              <Input
                type="search"
                placeholder={search.placeholder}
                aria-label={search.ariaLabel || search.placeholder}
                className="pl-11 pr-10 h-12 sm:h-[52px] rounded-2xl bg-white/10 dark:bg-slate-100 border-white/15 dark:border-slate-200 text-[16px] sm:text-sm text-white dark:text-slate-950 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:ring-royal-400 dark:focus-visible:ring-royal-600 [&::-webkit-search-cancel-button]:hidden"
                value={search.value}
                onChange={(e) => search.onChange(e.target.value)}
              />
              {search.value && (
                <button
                  type="button"
                  onClick={() => search.onChange('')}
                  aria-label="Effacer la recherche"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-xl bg-white/15 dark:bg-slate-200 flex items-center justify-center text-slate-300 dark:text-slate-600 hover:text-white dark:hover:text-slate-950 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Dynamic Meta Strip */}
          {meta && meta.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              {meta.map((item) => (
                <div
                  key={`${item.value}-${item.label}`}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 dark:bg-slate-100 border border-white/10 dark:border-slate-200 text-xs text-slate-300 dark:text-slate-600"
                >
                  <span className="font-semibold text-white dark:text-slate-950">
                    {item.value}
                  </span>
                  <span aria-hidden="true" className="text-white/30 dark:text-slate-300">
                    ·
                  </span>
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          )}

          {children}
        </div>
      </div>
    </section>
  );
}
