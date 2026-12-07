// The content contract. Every section type is a folder in src/components/sections/<type>/ with:
//   schema.ts      `export default z.object({...sectionBase, ...})`  (the section's fields)
//   Section.astro  the component (props: SectionProps from src/components/sections/_shared/types.ts)
// The folder name is the section's `discriminant` in page JSON. Folders register themselves here (no list to edit),
// so a new section type is one new folder.
import { z } from 'astro/zod';
import { seo } from './fields';

const modules = import.meta.glob<{ default: z.ZodObject<z.ZodRawShape> }>(
  '../../components/sections/*/schema.ts',
  { eager: true },
);

export const sectionSchemas: Record<string, z.ZodObject<z.ZodRawShape>> = Object.fromEntries(
  Object.entries(modules).map(([file, mod]) => [file.split('/').at(-2)!, mod.default]),
);

const variants = Object.entries(sectionSchemas).map(([kind, value]) =>
  z.object({ discriminant: z.literal(kind), value }),
);

if (variants.length < 2) throw new Error('schemas.ts: fewer than two section types found in src/components/sections/');

/** One page section in its stored shape: { discriminant: 'hero', value: {...} } (Markstage reads this shape). */
export const section = z.discriminatedUnion('discriminant', variants as unknown as [z.ZodDiscriminatedUnionOption<'discriminant'>, ...z.ZodDiscriminatedUnionOption<'discriminant'>[]]);

/** A page built from sections (home, hubs, landing pages). */
export const page = z.object({
  title: z.string(),
  /** the page's address on the site, with slashes: "/" or "/about-us/" */
  uri: z.string().regex(/^\/([a-z0-9-]+\/)*$/),
  draft: z.boolean().default(false),
  publishAt: z.coerce.date().optional(),
  /** the WordPress post id it came from (kept for the import's re-runs and for redirects) */
  wpId: z.number().optional(),
  modified: z.string().optional(),
  seo: seo.default({}),
  /** extra JSON-LD kept from WordPress, only the types Markstage's <Head> does not build (see BUILT_BY_MARKSTAGE in migration/convert/pages.mjs) */
  extraJsonLd: z.string().optional(),
  sections: z.array(section).default([]),
});
export type Page = z.infer<typeof page>;
