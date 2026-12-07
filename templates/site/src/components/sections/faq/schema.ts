// FAQ: a heading and questions that open and close (native <details>). The page's FAQPage structured data (JSON-LD) is
// built by Markstage's <Head> from these same questions (the section kind `faq`, `items` with `question` and `answer`),
// so it can never drift from what is on the page. Nothing to store, and no switch to set.
import { z } from 'astro/zod';
import { rich } from '../../../lib/cms/fields';

export default z.object({
  id: z.string().optional(),
  heading: z.string(),
  headingLevel: z.number().int().min(1).max(4).default(2),
  /** open the first question when the page loads */
  openFirst: z.boolean().default(true),
  items: z.array(z.object({ question: z.string(), answer: rich })).min(1),
});
