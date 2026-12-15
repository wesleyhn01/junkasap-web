// URL for each page in each language.
// To add a page: add a key here, then create the page files in src/pages and src/pages/es.
export const routes = {
  home: { en: '/', es: '/es' },
  junk: { en: '/junk-removal', es: '/es/recogida-de-basura' },
  staging: { en: '/staging', es: '/es/staging' },
  partners: { en: '/partners', es: '/es/socios' },
  gallery: { en: '/gallery', es: '/es/galeria' },
  areas: { en: '/service-areas', es: '/es/zonas' },
  donate: { en: '/donate-recycle', es: '/es/donar-y-reciclar' },
  faq: { en: '/faq', es: '/es/preguntas' },
  contact: { en: '/contact', es: '/es/contacto' },
  quote: { en: '/quote', es: '/es/cotizacion' },
  privacy: { en: '/privacy', es: '/es/privacidad' },
} as const;

export type PageKey = keyof typeof routes;
