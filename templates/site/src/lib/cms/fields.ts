// Shared field shapes for every content file. Markstage reads these shapes from the data itself (an object with
// {src, alt} is an image, {text, href} is a link), so keep them exactly like this everywhere.
import { z } from 'astro/zod';

/** HTML from the editor's rich text (inline marks, links, paragraphs). Rendered with set:html. */
export const rich = z.string();

export const image = z.object({
  src: z.string(),
  alt: z.string().default(''),
  width: z.number().optional(),
  height: z.number().optional(),
});
export type Image = z.infer<typeof image>;

export const link = z.object({ text: z.string(), href: z.string() });
export type Link = z.infer<typeof link>;

/**
 * A button. `action: 'quote'` opens the site's contact popup instead of following href (WordPress buttons
 * with href "#" on the real move).
 */
export const button = z.object({
  text: z.string(),
  href: z.string().default('#'),
  style: z.enum(['primary', 'ghost', 'text']).default('primary'),
  action: z.enum(['link', 'quote']).default('link'),
});
export type Button = z.infer<typeof button>;

/** A section's background band. */
export const tone = z.enum(['white', 'tint', 'grey', 'dots', 'dark']).default('white');

/** Fields every section has: its anchor, band, and the optional head (eyebrow, heading, lead). */
export const sectionBase = {
  id: z.string().optional(),
  tone,
  eyebrow: z.string().optional(),
  heading: z.string().optional(),
  /** 1 to 4; the old page's level, kept for SEO (one H1 per page) */
  headingLevel: z.number().int().min(1).max(4).default(2),
  lead: rich.optional(),
  align: z.enum(['left', 'center']).default('left'),
};

/** Rank Math values kept from WordPress, edited in Markstage's SEO panel. */
export const seo = z.object({
  title: z.string().default(''),
  description: z.string().default(''),
  canonical: z.string().optional(),
  robots: z.array(z.string()).default([]),
  focusKeywords: z.array(z.string()).default([]),
  ogImage: image.optional(),
  breadcrumbTitle: z.string().optional(),
});
