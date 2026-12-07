// Call-to-action band: a dark (or light) band with a title, a short text, one button and an optional picture on
// the right. EXAMPLE section type: copy this folder to start a new one.
import { z } from 'astro/zod';
import { button, image, rich } from '../../../lib/cms/fields';

export default z.object({
  id: z.string().optional(),
  look: z.enum(['dark', 'light']).default('dark'),
  heading: z.string(),
  headingLevel: z.number().int().min(1).max(4).default(2),
  text: rich.optional(),
  button: button.optional(),
  image: image.optional(),
});
