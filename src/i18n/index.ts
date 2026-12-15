import en from './en.json';
import { site } from '@/config/site';
import { routes, type PageKey } from './routes';

export type Lang = 'en' | 'es';
export type Dict = typeof en;

// Languages that are live on the site. Spanish is added when its text is ready.
export const languages: Lang[] = ['en'];

const dicts: Partial<Record<Lang, Dict>> = { en };

export function useT(lang: Lang): Dict {
  return dicts[lang] ?? en;
}

// Fills {phone}, {email}, {hours} and any extra {tokens} in a string.
export function fmt(text: string, vars: Record<string, string | number> = {}): string {
  const all: Record<string, string | number> = {
    // Keep the phone number on one line inside sentences.
    phone: site.phoneDisplay.replace(/ /g, '\u00a0').replace(/-/g, '\u2011'),
    email: site.email,
    hours: site.replyHours,
    name: site.name,
    ...vars,
  };
  return text.replace(/\{(\w+)\}/g, (m, key) => (key in all ? String(all[key]) : m));
}

export function pathFor(key: PageKey, lang: Lang): string {
  return routes[key][lang];
}

export function otherLang(lang: Lang): Lang {
  return lang === 'en' ? 'es' : 'en';
}

// Picks the right language from a content entry like { en: {...}, es: {...} }.
// Falls back to English when a Spanish version is missing.
export function pick<T>(entry: { en: T; es?: T | undefined }, lang: Lang): T {
  return (lang === 'es' && entry.es) || entry.en;
}

export { routes, type PageKey };
