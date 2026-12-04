/**
 * Static lane catalogs for the capture surface: the English lanes its manifest
 * (`./capture-lanes`, `COMPONENT_CAPTURE_LANES`) names, imported here so they are in this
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
import { en as en_a16_capture_accessibility } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-accessibility'
import { en as en_a16_capture_quick } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-quick'
import { en as en_a16_capture_scan } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-scan'
import { en as en_a16_capture_settings } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-settings'
import { en as en_a16_capture_storage } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-storage'
import { en as en_a16_capture_templates } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-templates'
import { en as en_a16_conversion_fidelity } from '@learning-hub/core/i18n/catalogs/lanes/a16-conversion-fidelity'
import { en as en_c1_capture_intake } from '@learning-hub/core/i18n/catalogs/lanes/c1-capture-intake'
import { en as en_l6c_capture_surfaces } from '@learning-hub/core/i18n/catalogs/lanes/l6c-capture-surfaces'

registerLaneCatalogs({
  'a16-capture-accessibility': en_a16_capture_accessibility,
  'a16-capture-quick': en_a16_capture_quick,
  'a16-capture-scan': en_a16_capture_scan,
  'a16-capture-settings': en_a16_capture_settings,
  'a16-capture-storage': en_a16_capture_storage,
  'a16-capture-templates': en_a16_capture_templates,
  'a16-conversion-fidelity': en_a16_conversion_fidelity,
  'c1-capture-intake': en_c1_capture_intake,
  'l6c-capture-surfaces': en_l6c_capture_surfaces,
})
