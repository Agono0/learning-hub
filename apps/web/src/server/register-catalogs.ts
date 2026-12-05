/**
 * Server-only catalog registration.
 *
 * Every handler that formats a message, and every server render, reads the live `CATALOGS` map
 * synchronously, so on the Node server the Arabic catalog and the whole English catalog have to be
 * in memory before the first request: an Arabic response must
 * not come back English, and a request never waits for a locale.
 *
 * This is imported by `src/instrumentation.ts` (Node runtime only). It is deliberately NOT imported
 * by `src/lib/api.ts`, which the hub worker also uses: that would put 2.6 MB of Arabic catalog in
 * the worker's boot payload for every visitor, including the ones who read English.
 */
import { ar as arabicCatalog } from '@learning-hub/core/i18n/catalogs/ar'
import { en as englishCatalog } from '@learning-hub/core/i18n/catalogs/en'
// new-locale:import
import { registerCatalog, registerWholeEnglish } from '@learning-hub/core/i18n/catalogs/registry'

registerCatalog('ar', arabicCatalog)
// new-locale:register
// The registry starts English at the eager core and a browser fills the rest in after mount
// (`useAppTranslator` -> `ensureAllLanes`). The server has no mount, so a screen whose lane no
// module in its graph imports rendered its keys into the HTML and kept them until hydration.
// Registering the whole English catalog here, in place, is what the client ends up holding, so the
// first paint has words. It costs the server bundle only: this module is never in a browser graph.
registerWholeEnglish(englishCatalog)

/*
 * INVARIANT this file depends on (the Arabic registration above relied on it silently too): the
 * `CATALOGS` object filled here is the one a page's server render reads, whichever module instance
 * does the reading. That is why the registry keeps its state on `globalThis`
 * (`REGISTRY_KEY` in `@learning-hub/core/i18n/catalogs/registry`): a Next build runs this module in
 * the react-server graph and the page's client components in a second "ssr" graph, so before that
 * change this registration filled a copy nobody rendered with and every prerendered page shipped
 * raw keys (measured: 152 occurrences, 150 keys, 292 pages).
 *
 * Check, on a machine where Next runs (`next dev` here dies: Turbopack panics on node:dgram, webpack
 * on node:dns):
 *   cd apps/web && npx next build && npx next start -p 3000 &
 *   curl -s localhost:3000/diagnostics/platform-server | grep -oE 's4\.[a-z0-9]+\.[A-Za-z0-9_.]+' | sort -u | wc -l
 * Pass: prints 0, and the same HTML contains "Platform server". Also run the grep over
 * `.next/server/app/diagnostics/platform-server.html` if that file exists (the prerendered copy).
 * If either shows keys, import this module from the page's own graph instead of relying on boot.
 */
