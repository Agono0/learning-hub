/**
 * Server-only catalog registration.
 *
 * Every handler that formats a message reads the live `CATALOGS` map synchronously, so on the Node
 * server the Arabic catalog has to be in memory before the first request: an Arabic response must
 * not come back English, and a request never waits for a locale.
 *
 * This is imported by `src/instrumentation.ts` (Node runtime only). It is deliberately NOT imported
 * by `src/lib/api.ts`, which the hub worker also uses: that would put 2.6 MB of Arabic catalog in
 * the worker's boot payload for every visitor, including the ones who read English.
 */
import { ar as arabicCatalog } from '@learning-hub/core/i18n/catalogs/ar'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'

registerCatalog('ar', arabicCatalog)
