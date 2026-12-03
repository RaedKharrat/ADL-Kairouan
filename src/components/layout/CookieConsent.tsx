'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cookie, X, ShieldCheck, SlidersHorizontal, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';
import { OPEN_CONSENT_EVENT } from '@/lib/consent';
import { useCookieConsent } from '@/hooks/useCookieConsent';

export function CookieConsent() {
  const { consent, isLoaded, updateConsent } = useCookieConsent();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [prefEnabled, setPrefEnabled] = useState(true);
  const [mediaEnabled, setMediaEnabled] = useState(true);

  useEffect(() => {
    if (consent) {
      setPrefEnabled(consent.preferences);
      setMediaEnabled(consent.media);
    }
  }, [consent]);

  useEffect(() => {
    const handleOpen = () => {
      setPrefEnabled(consent?.preferences ?? true);
      setMediaEnabled(consent?.media ?? true);
      setIsModalOpen(true);
    };
    window.addEventListener(OPEN_CONSENT_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, handleOpen);
  }, [consent]);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen]);

  const handleAcceptAll = () => {
    updateConsent({ preferences: true, media: true });
    setIsModalOpen(false);
  };

  const handleRejectAll = () => {
    updateConsent({ preferences: false, media: false });
    setIsModalOpen(false);
  };

  const handleSaveCustom = () => {
    updateConsent({ preferences: prefEnabled, media: mediaEnabled });
    setIsModalOpen(false);
  };

  const showBanner = isLoaded && !consent && !isModalOpen;

  return (
    <>
      {/* ─── FLOATING CONSENT BANNER ────────────────────────────────── */}
      {showBanner && (
        <aside
          aria-label="Gestion des cookies"
          className="fixed bottom-[84px] left-4 right-4 sm:bottom-6 sm:left-6 sm:right-auto sm:w-[400px] z-[95] rounded-2xl bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border border-slate-200/80 dark:border-white/15 p-5 shadow-2xl shadow-slate-950/15 dark:shadow-black/40 animate-in fade-in slide-in-from-bottom-4 duration-300"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-white/10 flex items-center justify-center text-royal-600 dark:text-royal-400 shrink-0 mt-0.5">
              <Cookie className="w-4 h-4" />
            </div>
            <div className="min-w-0 space-y-1.5">
              <h2 className="text-sm font-display font-bold tracking-tight text-slate-950 dark:text-white">
                Cookies &amp; confidentialité
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Nous n&apos;utilisons aucun traceur publicitaire. Choisissez si vous autorisez la mémorisation locale de vos préférences et les médias externes (Google Maps, vidéos).{' '}
                <Link
                  href="/privacy#cookies"
                  className="text-royal-600 dark:text-royal-400 underline hover:opacity-80 font-medium"
                >
                  En savoir plus
                </Link>
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAcceptAll}
              className="flex-1 min-w-[110px] h-9 px-3.5 rounded-xl bg-slate-950 text-white dark:bg-white dark:text-slate-950 text-xs font-semibold hover:bg-royal-600 dark:hover:bg-royal-600 dark:hover:text-white transition-colors"
            >
              Tout accepter
            </button>
            <button
              type="button"
              onClick={handleRejectAll}
              className="flex-1 min-w-[90px] h-9 px-3.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
            >
              Refuser
            </button>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="w-full sm:w-auto h-9 px-3 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Personnaliser</span>
            </button>
          </div>
        </aside>
      )}

      {/* ─── PREFERENCES MODAL ──────────────────────────────────────── */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-settings-title"
          className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
        >
          <div
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setIsModalOpen(false)}
          />

          <div className="relative z-10 w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-white/15 shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <Cookie className="w-5 h-5 text-royal-600 dark:text-royal-400" />
                <h2
                  id="cookie-settings-title"
                  className="text-base sm:text-lg font-display font-bold tracking-tight text-slate-950 dark:text-white"
                >
                  Gérer les cookies
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Fermer"
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-500 hover:text-slate-950 dark:hover:text-white flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                ADL Tunisie respecte votre vie privée : aucun cookie publicitaire ou de suivi commercial n&apos;est déposé sur ce site.
              </p>

              {/* 1. Essential */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="text-sm font-semibold text-slate-950 dark:text-white">
                      Cookies essentiels
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Indispensables au fonctionnement du site : sécurité, thème d&apos;affichage et mémorisation de ce choix.
                  </p>
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold">
                  Toujours actifs
                </span>
              </div>

              {/* 2. Preferences */}
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/30 border border-slate-200/70 dark:border-white/10 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-slate-950 dark:text-white block">
                    Préférences locales
                  </span>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Permet de sauvegarder vos articles et projets favoris et de mémoriser vos mentions « J&apos;aime ».
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={prefEnabled}
                  aria-label="Activer les préférences locales"
                  onClick={() => setPrefEnabled((v) => !v)}
                  className={cn(
                    'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-royal-600',
                    prefEnabled ? 'bg-royal-600' : 'bg-slate-200 dark:bg-slate-700',
                  )}
                >
                  <span
                    className={cn(
                      'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-200',
                      prefEnabled ? 'translate-x-5' : 'translate-x-0',
                    )}
                  />
                </button>
              </div>

              {/* 3. External Media */}
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/30 border border-slate-200/70 dark:border-white/10 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-royal-600 dark:text-royal-400 shrink-0" />
                    <span className="text-sm font-semibold text-slate-950 dark:text-white">
                      Médias externes
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Autorise l&apos;affichage de la carte interactive Google Maps et des lecteurs vidéo intégrés (YouTube / Vimeo).
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={mediaEnabled}
                  aria-label="Activer les médias externes"
                  onClick={() => setMediaEnabled((v) => !v)}
                  className={cn(
                    'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-royal-600',
                    mediaEnabled ? 'bg-royal-600' : 'bg-slate-200 dark:bg-slate-700',
                  )}
                >
                  <span
                    className={cn(
                      'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-200',
                      mediaEnabled ? 'translate-x-5' : 'translate-x-0',
                    )}
                  />
                </button>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-slate-50/80 dark:bg-slate-900/50 border-t border-slate-100 dark:border-white/10 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={handleRejectAll}
                className="h-10 px-4 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              >
                Refuser tout
              </button>
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={handleSaveCustom}
                  className="h-10 px-4 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white hover:border-royal-600 hover:text-royal-600 transition-colors"
                >
                  Enregistrer mes choix
                </button>
                <button
                  type="button"
                  onClick={handleAcceptAll}
                  className="h-10 px-5 rounded-xl bg-slate-950 text-white dark:bg-white dark:text-slate-950 text-xs font-semibold hover:bg-royal-600 dark:hover:bg-royal-600 dark:hover:text-white transition-colors"
                >
                  Tout accepter
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
