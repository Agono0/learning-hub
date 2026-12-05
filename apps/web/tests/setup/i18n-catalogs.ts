/**
 * Every catalog registered for the suite, the way the server has them.
 *
 * The browser loads a non-English catalog on demand (see packages/core/src/i18n/catalogs/registry.ts),
 * so a test that reads `CATALOGS.ar` would otherwise see the empty placeholder. The API layer
 * registers the same way, once, in apps/web/src/lib/api.ts.
 */
import { ar } from '@learning-hub/core/i18n/catalogs/ar'
import { en } from '@learning-hub/core/i18n/catalogs/en'
// new-locale:import
import { registerCatalog, registerWholeEnglish } from '@learning-hub/core/i18n/catalogs/registry'

registerCatalog('ar', ar)
// new-locale:register
// The registry starts from the eager core; the suite reads every English key, like the server.
registerWholeEnglish(en)
