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
import { registerCatalog, registerWholeEnglish } from '@learning-hub/core/i18n/catalogs/registry'

registerCatalog('ar', arabicCatalog)
// The registry starts English at the eager core and a browser fills the rest in after mount
// (`useAppTranslator` -> `ensureAllLanes`). The server has no mount, so a screen whose lane no
// module in its graph imports rendered its keys into the HTML and kept them until hydration.
// Registering the whole English catalog here, in place, is what the client ends up holding, so the
// first paint has words. It costs the server bundle only: this module is never in a browser graph.
registerWholeEnglish(englishCatalog)
