/**
 * Static lane catalogs for the billing surface: the English lanes its manifest
 * (`./billing-lanes`, `COMPONENT_BILLING_LANES`) names, imported here so they are in this
 * surface's own module graph instead of arriving after paint.
 *
 * Every file under this surface that renders catalog words imports this module, so the
 * lanes are merged into `CATALOGS.en` (`registerLaneCatalogs`,
 * packages/core/src/i18n/catalogs/registry.ts) before the surface renders, on the server
 * and on the client: the served HTML and the first paint carry words, not keys. The
 * per-route cost stays this surface's own lanes - no shared module imports every lane -
 * and `registerLaneCatalogs` marks each lane loaded, so a later `ensureLanes` for the
 * same lane resolves without fetching a chunk this graph already carries. Arabic keeps
 * its own path: the `ar` chunk lands after mount (`LocaleBootstrap`) and the surface
 * re-resolves against it, exactly as it does for a lane that arrives late.
 *
 * The imports below mirror the manifest's list one for one; a manifest edit that is not
 * matched here leaves that lane's keys showing as keys on this surface, which is exactly the
 * defect this module exists to remove.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_bil_documents } from '@learning-hub/core/i18n/catalogs/lanes/bil-documents'
import { en as en_l20_billing } from '@learning-hub/core/i18n/catalogs/lanes/l20-billing'
import { en as en_l3_designer_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { en as en_l5_security_vault } from '@learning-hub/core/i18n/catalogs/lanes/l5-security-vault'
import { en as en_s6l_billing_snapshot } from '@learning-hub/core/i18n/catalogs/lanes/s6l-billing-snapshot'

import { en as en_s6al_pause_notes } from '@learning-hub/core/i18n/catalogs/lanes/s6al-pause-notes'
import { en as en_s4_english_leftovers } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

registerLaneCatalogs({
  'bil-documents': en_bil_documents,
  'failure-what': en_failure_what,
  'l20-billing': en_l20_billing,
  'l3-designer-settings': en_l3_designer_settings,
  'l5-security-vault': en_l5_security_vault,
  's6l-billing-snapshot': en_s6l_billing_snapshot,

  's6al-pause-notes': en_s6al_pause_notes,
  's4-english-leftovers': en_s4_english_leftovers,
})
