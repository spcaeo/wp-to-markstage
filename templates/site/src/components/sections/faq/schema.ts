// FAQ: a heading and questions that open and close (native <details>). The page also gets FAQ structured data
// (FAQPage JSON-LD) built from these same questions, so it can never drift from what is on the page.
import { z } from 'astro/zod';
import { rich } from '../../../lib/cms/fields';

export default z.object({
  id: z.string().optional(),
  heading: z.string(),
  headingLevel: z.number().int().min(1).max(4).default(2),
  /** open the first question when the page loads */
  openFirst: z.boolean().default(true),
  /** add FAQPage structured data built from the questions below */
  structuredData: z.boolean().default(true),
  items: z.array(z.object({ question: z.string(), answer: rich })).min(1),
});
