'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  CookieConsent,
  CONSENT_CHANGE_EVENT,
  getStoredConsent,
  saveConsent,
  openCookieSettings,
} from '@/lib/consent';

export function useCookieConsent() {
  const [consent, setConsent] = useState<CookieConsent | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setConsent(getStoredConsent());
    setIsLoaded(true);

    const handleChange = (event: Event) => {
      const detail = (event as CustomEvent<CookieConsent>).detail;
      setConsent(detail ?? getStoredConsent());
    };

    window.addEventListener(CONSENT_CHANGE_EVENT, handleChange);
    return () => window.removeEventListener(CONSENT_CHANGE_EVENT, handleChange);
  }, []);

  const updateConsent = useCallback((prefs: { preferences: boolean; media: boolean }) => {
    const updated = saveConsent(prefs);
    setConsent(updated);
    return updated;
  }, []);

  return {
    consent,
    isLoaded,
    hasMediaConsent: consent?.media === true,
    hasPreferencesConsent: consent?.preferences === true,
    updateConsent,
    openSettings: openCookieSettings,
  };
}
