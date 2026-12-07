// ADAPT: everything site-specific the converters need, in one place.
// The rest of migration/ should not mention your domain or your theme's class names.

/** Host names that mean "this site" (live front end, WordPress back end, bare domain). Links to them become paths. */
export const SITE_HOSTS = ['www.example.com', 'example.com', 'cms.example.com'];

/**
 * Hosts whose wp-content/uploads files are copied into public/uploads/ (same YYYY/MM/name path).
 * A second site's uploads (for example a sister site's logos) can get their own folder prefix.
 */
export const UPLOAD_HOSTS = [
  { host: 'cms.example.com', prefix: '' },
  // { host: 'cms.example.org', prefix: 'example-org/' },
];

/**
 * Classes that mark a top-level section in your WordPress content. Look at a page's block HTML (step 03, the
 * content model report) and list the outermost wrapper class of every section pattern. pages.mjs splits a page at
 * the outermost element carrying one of these.
 */
export const SECTION_ROOT_CLASSES = ['wp-block-group', 'my-theme-section'];

/**
 * Page furniture the converter may leave out ON PURPOSE, in one place. Every top-level block of a page is either a
 * section (SECTION_ROOT_CLASSES), a rule in this list, or an error: the run stops and lists every block it does not
 * recognise, with its classes and first words. Nothing is dropped quietly. Each rule needs a `reason` (why is it
 * safe to lose this?) and a `tag` or `classes`. Add a rule only after you have looked at what it matches.
 * ADAPT: these two are examples of what a WordPress site often has.
 */
export const SKIP_BLOCKS = [
  { classes: ['wp-block-spacer'], reason: 'empty spacer (the theme spaces its own sections)' },
  { classes: ['sharedaddy', 'addtoany_share_save_container'], reason: 'share buttons from a plugin (not part of the design)' },
];

/** Which export files hold section-based pages (migration/export/<type>.json from export_content.py). */
export const EXPORT_FILES = ['page.json'];

/** Where the converter writes pages, and where it keeps a copy of what it last wrote (edit protection). */
export const PAGES_DIR = 'src/content/pages';
export const STAMP_DIR = 'migration/.converted';
