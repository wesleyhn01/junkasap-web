# JunkASAP

Marketing website for JunkASAP, a junk removal company serving Northern Virginia, Washington DC and Maryland. It also covers moving and cleanout work for home stagers and real estate agents.

[![CI](https://github.com/wesleyhn01/junkasap-web/actions/workflows/ci.yml/badge.svg)](https://github.com/wesleyhn01/junkasap-web/actions/workflows/ci.yml)

**Live site:** coming soon (junkasap.com)

| Desktop | Mobile | Mobile (Spanish) |
| --- | --- | --- |
| ![Home page on desktop](docs/screenshots/desktop-home.png) | ![Home page on a phone](docs/screenshots/mobile-home.png) | ![Spanish home page on a phone](docs/screenshots/mobile-home-es.png) |
| ![Before and after gallery on desktop](docs/screenshots/desktop-gallery.png) | ![Quote form on a phone](docs/screenshots/mobile-quote.png) | |

## What the site does

The site has two jobs:

1. **Get people to call or text.** Call and Text buttons stay at the bottom of the screen on phones. On desktop, the phone number is in the header.
2. **Collect quote requests.** People fill out a short form and can add up to 6 photos. We reply with a price. The site never shows prices.

## Features

- **English and Spanish.** Every page exists in both languages, with Spanish URLs under `/es`. A toggle in the header switches between them. The Spanish text was written to read naturally, not translated word for word.
- **Quote form with photo upload.** Photos are shrunk in the browser before upload, so the form works well on cell data. Each request is saved to a Google Sheet, its photos go to Google Drive, and you get an email. Text alerts through Twilio are ready but turned off.
- **Mobile-first.** Checked at 360, 390, 768 and 1280 pixels wide with no sideways scrolling. Tap targets are at least 48 pixels. Form fields open the right phone keyboard.
- **Accessible.** WCAG 2.1 AA color contrast, 18px body text, visible focus outlines, alt text on every image, and plain-language copy. All motion is short and turns off for people who set "reduce motion" on their device.
- **Before and after gallery.** Drag, swipe or use the arrow keys to compare photos. Jobs can be filtered by type.
- **Local SEO.** A unique title and description on every page, LocalBusiness and FAQ structured data, hreflang tags, a sitemap with language links, robots.txt and a share image.
- **Fast and light.** Static HTML, very little JavaScript, and images resized and converted to AVIF and WebP at build time.
- **Lighthouse scores:** 100 for performance, accessibility, best practices and SEO, on both mobile and desktop. CI checks this on every push.

## Tech stack

- [Astro](https://astro.build) 7 (static output)
- [Tailwind CSS](https://tailwindcss.com) 4
- [Lucide](https://lucide.dev) icons
- Space Grotesk and Source Sans 3 fonts, self-hosted
- Google Apps Script for form handling
- Lighthouse CI in GitHub Actions

## Project structure

```
src/
  config/site.ts         Phone, email, domain, hours, reply time
  content/               Editable content (YAML)
    services.yaml          What we take
    areas.yaml             Counties and cities
    faqs.yaml              Questions and answers
    gallery.yaml           Before and after jobs
  i18n/
    en.json, es.json       All page text in English and Spanish
    routes.ts              The URL of each page in each language
  assets/photos/         Job photos (placeholders for now)
  styles/global.css      Brand colors, fonts and type scale
  components/            Header, footer, buttons, form, slider and more
  views/                 One file per page, shared by both languages
  pages/                 URLs. English at the root, Spanish in pages/es/
integrations/apps-script/  Form backend code and setup guide
public/                  Favicon, share image, cache headers
```

## Run it locally

You need Node.js 22.23 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:4321.

To build the production site into `dist/` and preview it:

```bash
npm run build
```

```bash
npm run preview
```

To run Lighthouse against the build:

```bash
npm run lighthouse
```

## Editing content

You can change text and photos without touching layout code.

| To change | Edit |
| --- | --- |
| Phone, email, domain, hours, reply time | `src/config/site.ts` |
| Page text and button labels | `src/i18n/en.json` and `src/i18n/es.json` |
| Services list | `src/content/services.yaml` |
| Service areas | `src/content/areas.yaml` |
| FAQs | `src/content/faqs.yaml` |
| Gallery jobs | `src/content/gallery.yaml` |
| Brand colors | the `@theme` block at the top of `src/styles/global.css` |
| Logo | one line at the top of `src/components/Logo.astro` |

**Photos.** Put real photos in `src/assets/photos/` with the same file names as the placeholders, for example `hero.jpg`. Use landscape photos with a 4:3 shape. For the gallery, take each before and after photo from the same spot.

**Reviews, license and insurance.** `src/components/TrustSlot.astro` has a hidden spot for these. Add only real, checkable details, then set `showTrustSlot: true` in `src/config/site.ts`.

**City pages.** To give a county or city its own page, set `page: true` on it in `areas.yaml` and add an intro. It will appear at `/service-areas/<id>` and `/es/zonas/<id>`.

## Environment variables

Copy `.env.example` to `.env` and fill in what you need.

| Variable | What it does |
| --- | --- |
| `PUBLIC_QUOTE_ENDPOINT` | The Apps Script web app URL that receives the forms. See [integrations/apps-script/README.md](integrations/apps-script/README.md). |
| `PUBLIC_GA4_ID` | Optional. A Google Analytics 4 ID, like `G-XXXXXXX`. |
| `PUBLIC_PLAUSIBLE_DOMAIN` | Optional. Your domain in Plausible, if you use Plausible instead. |

If analytics are on, the site sends these events: `call_click`, `text_click`, `quote_click` and `quote_submit`.

## Deploying

The site is plain static files, so any static host works. Netlify or Cloudflare Pages are good choices.

### Netlify

1. In Netlify, choose **Add new site > Import an existing project** and pick this GitHub repo.
2. The build settings come from `netlify.toml`: build command `npm run build`, publish folder `dist`.
3. Under **Site configuration > Environment variables**, add `PUBLIC_QUOTE_ENDPOINT` and any analytics variables.
4. Click **Deploy**. Each push to `main` deploys again.

### Cloudflare Pages

1. In Cloudflare, go to **Workers & Pages > Create > Pages > Connect to Git** and pick this repo.
2. Set the framework preset to **Astro**, the build command to `npm run build` and the output folder to `dist`.
3. Add the environment variable `NODE_VERSION` = `22.23`, plus `PUBLIC_QUOTE_ENDPOINT` and any analytics variables.
4. Click **Save and Deploy**.

Both hosts read `public/_headers`, which sets long cache times for built files.

### Connecting the domain later

1. Change `domain` and `url` in `src/config/site.ts` to the real domain. This updates the canonical links, sitemap, share links and structured data. Push the change.
2. In Netlify (**Domain management > Add a domain**) or Cloudflare Pages (**Custom domains > Set up a domain**), add the domain and follow the DNS steps they show. If the domain already uses Cloudflare DNS, Cloudflare Pages sets this up for you.
3. HTTPS turns on by itself once DNS is working. This can take up to a day.
4. Submit `https://<your-domain>/sitemap-index.xml` in Google Search Console.

## Before launch

- Replace the placeholder phone number, email and hours in `src/config/site.ts`.
- Replace the placeholder photos.
- Set up the form backend and test a real request.
- Read through the privacy policy, the list of items we can't take, and the "how we work" points on the staging and partner pages. Make sure they match how the business really works.

## Repository settings

Suggested description:

> Bilingual (English/Spanish) marketing site for a junk removal company in Northern Virginia, DC and Maryland. Astro, Tailwind, photo-upload quote form.

Suggested topics: `astro`, `tailwindcss`, `static-site`, `local-business`, `i18n`, `accessibility`, `lighthouse`, `google-apps-script`, `small-business`, `website`

## License

© 2026 JunkASAP. All rights reserved. This is the website of a real business. The code and content are not licensed for reuse.
