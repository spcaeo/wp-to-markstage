// What every section component receives from SectionRenderer.
import type { Binder } from '@markstage/astro/bind';

export interface SectionProps<V = Record<string, any>> {
  /** the section's fields (its JSON `value`) */
  value: V;
  /** position on the page (0 = first) */
  index: number;
  /** Markstage field bindings under sections.<index>.value; empty outside the editor */
  b: Binder;
  /** Markstage outline marker for the section's outer element; spread it on the <section> */
  mark: Record<string, string | undefined>;
  /** true for the page's first section (load its images eagerly, it holds the H1) */
  first: boolean;
}
