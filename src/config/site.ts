// Business details used across the whole site.
// Change a value here and it updates on every page.

export const site = {
  name: 'JunkASAP',
  // Placeholder domain. Replace when the real domain is ready.
  domain: 'junkasap.com',
  url: 'https://junkasap.com',
  // Placeholder phone. Keep both formats in sync.
  phoneDisplay: '(XXX) XXX-XXXX',
  phoneHref: '+10000000000',
  email: 'hello@junkasap.com',
  // How long until we reply to a quote request, in hours.
  replyHours: 2,
};

export type Site = typeof site;
