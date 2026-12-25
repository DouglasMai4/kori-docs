import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';

/** Release notes page: one per minor version, listing its patches from oldest to newest. A version without a date is not released yet. */
const release = z.object({
  module: z.enum(['kori', 'openapi']),
  versions: z
    .array(z.object({ version: z.string().regex(/^\d+\.\d+\.\d+$/), date: z.date().optional(), summary: z.string() }))
    .min(1),
});

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema({ extend: z.object({ release: release.optional() }) }) }),
  i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema() }),
};
