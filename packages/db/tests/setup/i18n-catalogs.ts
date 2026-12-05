/**
 * Every catalog registered for the suite, the way the server has them.
 *
 * Some db code renders words at write time — a deck's change log stores the line the reader will
 * see — so a test that expects English text needs the catalogs registered first, or the translator
 * hands back the key. packages/core does the same in its own tests/setup/i18n-catalogs.ts, and the
 * app registers once in apps/web/src/lib/api.ts.
 */
import { ar } from '@learning-hub/core/i18n/catalogs/ar'
import { en } from '@learning-hub/core/i18n/catalogs/en'
import { registerCatalog, registerWholeEnglish } from '@learning-hub/core/i18n/catalogs/registry'

registerCatalog('ar', ar)
registerWholeEnglish(en)
