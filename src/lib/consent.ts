export const CONSENT_COOKIE_NAME = 'adl_consent';
export const CONSENT_VERSION = 1;
export const CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 180; // 180 days
export const CONSENT_CHANGE_EVENT = 'adl:consent-change';
export const OPEN_CONSENT_EVENT = 'adl:open-cookie-settings';

export type ConsentCategory = 'essential' | 'preferences' | 'media';

export interface CookieConsent {
  version: number;
  essential: true;
  preferences: boolean;
  media: boolean;
  updatedAt: string;
}

export function parseConsentCookie(raw?: string | null): CookieConsent | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const decoded = decodeURIComponent(raw.trim());
    const parsed = JSON.parse(decoded) as Partial<CookieConsent> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.version !== CONSENT_VERSION) return null;
    if (typeof parsed.preferences !== 'boolean') return null;
    if (typeof parsed.media !== 'boolean') return null;
    if (typeof parsed.updatedAt !== 'string' || !parsed.updatedAt) return null;

    return {
      version: CONSENT_VERSION,
      essential: true,
      preferences: parsed.preferences,
      media: parsed.media,
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

export function serializeConsentCookie(consent: CookieConsent): string {
  return encodeURIComponent(
    JSON.stringify({
      version: CONSENT_VERSION,
      essential: true,
      preferences: Boolean(consent.preferences),
      media: Boolean(consent.media),
      updatedAt: consent.updatedAt,
    }),
  );
}

export function getStoredConsent(): CookieConsent | null {
  if (typeof document === 'undefined') return null;
  const cookies = document.cookie ? document.cookie.split(';') : [];
  const prefix = `${CONSENT_COOKIE_NAME}=`;

  for (const part of cookies) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return parseConsentCookie(trimmed.slice(prefix.length));
    }
  }
  return null;
}

export function clearOptionalStorage(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const staticKeys = ['adl_bookmarks_blog', 'adl_bookmarks_project', 'adl_commenter_name'];
    for (const key of staticKeys) {
      window.localStorage.removeItem(key);
    }

    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith('liked_blog_')) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors in restricted browsing modes
  }
}

export function saveConsent(prefs: { preferences: boolean; media: boolean }): CookieConsent {
  const consent: CookieConsent = {
    version: CONSENT_VERSION,
    essential: true,
    preferences: Boolean(prefs.preferences),
    media: Boolean(prefs.media),
    updatedAt: new Date().toISOString(),
  };

  if (typeof document !== 'undefined') {
    const isSecure = typeof window !== 'undefined' && window.location?.protocol === 'https:';
    const serialized = serializeConsentCookie(consent);
    document.cookie = `${CONSENT_COOKIE_NAME}=${serialized}; Path=/; Max-Age=${CONSENT_MAX_AGE_SECONDS}; SameSite=Lax${isSecure ? '; Secure' : ''}`;
  }

  if (!consent.preferences) {
    clearOptionalStorage();
  }

  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(CONSENT_CHANGE_EVENT, { detail: consent }));
  }

  return consent;
}

export function hasConsent(category: ConsentCategory): boolean {
  if (category === 'essential') return true;
  return getStoredConsent()?.[category] === true;
}

export function openCookieSettings(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
}
