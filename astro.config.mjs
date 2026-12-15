// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import { site } from './src/config/site.ts';
import { routes } from './src/i18n/routes.ts';

// English and Spanish pages use different slugs, so the sitemap's
// language links are built from the route map instead of the URL pattern.
const alternates = new Map();
for (const paths of Object.values(routes)) {
  const links = [
    { lang: 'en-US', url: new URL(paths.en, site.url).href },
    { lang: 'es-US', url: new URL(paths.es, site.url).href },
  ];
  for (const l of links) alternates.set(l.url.replace(/\/$/, ''), links);
}

export default defineConfig({
  site: site.url,
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'es'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap({
      serialize(item) {
        const links = alternates.get(item.url.replace(/\/$/, ''));
        if (links) item.links = links;
        return item;
      },
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
