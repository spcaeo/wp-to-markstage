// TEMPLATE. Tracking (tag manager, analytics) is OFF in every build unless the build says it is the real live site.
// Nothing to ADAPT: copy it and import it at the top of astro.config.mjs (the first import, before the integrations):
//
//   import './tools/tracking-switch.mjs';
//
// Why this way round. Markstage's head kit writes the tracking loader into every page whenever the IDs are set in
// Site settings > Tracking, unless MARKSTAGE_NO_TRACKING=1 is set (the Markstage server sets it itself for previews).
// An opt-out ("build without tracking") does not work: the tools and tests run the plain build, and on the real move
// one browser test opened such a local build and sent about 4 real visits into the live analytics. So the plain build
// must be the safe one:
//   - SITE_ENV is not "production"  -> this file sets MARKSTAGE_NO_TRACKING=1. No tracking, nobody has to remember.
//   - SITE_ENV=production           -> this file does nothing. The head kit puts tracking in, unless the Markstage
//                                      server itself said no (a preview build keeps its own MARKSTAGE_NO_TRACKING=1).
// Only the real deploy sets SITE_ENV=production: in the Markstage server's `commands.env` (step 10 of the guide).
// `npm run test:tracking` builds with the plain command and fails when the built site has any tracking.

/** Applies the rule to an environment (process.env by default). Returns true when tracking may be switched on. */
export function applyTrackingSwitch(env = process.env) {
  if (env.SITE_ENV === 'production') return env.MARKSTAGE_NO_TRACKING !== '1';
  env.MARKSTAGE_NO_TRACKING = '1';
  return false;
}

applyTrackingSwitch();
