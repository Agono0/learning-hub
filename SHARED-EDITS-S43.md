# Shared edits needed for S43 (not made here)

Run `node scripts/gen-lane-catalogs.mjs` after merge (221 lanes with this one). It adds, in
packages/core/src/i18n/catalogs/lanes/en-lanes.ts, ar-lanes.ts and files.ts:

- import for `s4-english-leftovers` (en from './s4-english-leftovers', ar from './s4-english-leftovers.ar') plus its entry in each map/list.

Until that is run, the `s4.el.*` keys do not resolve in the real app (check:i18n fails with "used in source but in no catalog").

docs/render-shots.json: no edit made. Add entries for /analytics, /backup, /diagnostics/platform-server, /forms (ar, light, 1280 and 360). The renders for this slice were shot with a throwaway harness (apps/web/render-preview s43 entry, fetch stubbed, real Tailwind build, google-chrome); it is not in this patch.
