import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import { z } from 'astro/zod';

const text = z.object({ name: z.string(), text: z.string() });

// Services we offer. Edit src/content/services.yaml.
const services = defineCollection({
  loader: file('src/content/services.yaml'),
  schema: z.object({
    group: z.enum(['household', 'cleanouts', 'outdoor', 'business']),
    order: z.number(),
    featured: z.boolean().default(false),
    en: text,
    es: text.optional(),
  }),
});

// Counties and cities we serve. Edit src/content/areas.yaml.
// Set page: true on an area to give it its own page later.
const areas = defineCollection({
  loader: file('src/content/areas.yaml'),
  schema: z.object({
    region: z.enum(['nova', 'dc', 'md']),
    order: z.number(),
    name: z.string(),
    places: z.array(z.string()).default([]),
    page: z.boolean().default(false),
    en: z.object({ intro: z.string() }).optional(),
    es: z.object({ intro: z.string() }).optional(),
  }),
});

// Questions and answers. Edit src/content/faqs.yaml.
const qa = z.object({ q: z.string(), a: z.string() });
const faqs = defineCollection({
  loader: file('src/content/faqs.yaml'),
  schema: z.object({
    order: z.number(),
    home: z.boolean().default(false),
    en: qa,
    es: qa.optional(),
  }),
});

// Before and after photos. Edit src/content/gallery.yaml.
const shot = z.object({ title: z.string(), beforeAlt: z.string(), afterAlt: z.string() });
const gallery = defineCollection({
  loader: file('src/content/gallery.yaml'),
  schema: ({ image }) =>
    z.object({
      category: z.enum(['junk', 'cleanouts', 'staging']),
      order: z.number(),
      featured: z.boolean().default(false),
      before: image(),
      after: image(),
      en: shot,
      es: shot.optional(),
    }),
});

export const collections = { services, areas, faqs, gallery };
