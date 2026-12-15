// Business details used across the whole site.
// Change a value here and it updates on every page, in both languages.

export const site = {
  name: 'JunkASAP',

  // Placeholder domain. Replace when the real domain is ready.
  domain: 'junkasap.com',
  url: 'https://junkasap.com',

  // Placeholder phone. Keep both values in sync.
  // phoneHref is the number in international format, used by "Call" and "Text" buttons.
  phoneDisplay: '(XXX) XXX-XXXX',
  phoneHref: '+10000000000',

  // Placeholder email.
  email: 'hello@junkasap.com',

  // How many hours until we reply to a quote request. Shown in the form success message.
  replyHours: 2,

  // Business hours (placeholder). Shown in the footer, contact page and search results.
  // days uses schema.org day names. opens/closes use 24-hour time.
  hours: [
    {
      days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      opens: '07:00',
      closes: '19:00',
      label: { en: 'Monday to Saturday', es: 'De lunes a sábado' },
      time: { en: '7 am to 7 pm', es: '7 a. m. a 7 p. m.' },
    },
    {
      days: ['Sunday'],
      opens: null,
      closes: null,
      label: { en: 'Sunday', es: 'Domingo' },
      time: { en: 'Closed', es: 'Cerrado' },
    },
  ],

  // Regions served, used in search results. Cities and counties live in src/content/areas.yaml.
  regions: ['Northern Virginia', 'Washington, DC', 'Maryland'],

  // Turn on later when they are real. See src/components/TrustSlot.astro.
  showTrustSlot: false,
} as const;

export type Site = typeof site;
