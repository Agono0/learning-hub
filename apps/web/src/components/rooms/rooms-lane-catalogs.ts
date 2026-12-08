/**
 * Static lane catalogs for the rooms surface: the English lanes its manifest
 * (`./rooms-lanes`, `COMPONENT_ROOMS_LANES`) names, imported here so they are in this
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
import { COMPONENT_ROOMS_LANES } from './rooms-lanes'
import { en as en_l3_designer_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { en as en_l9b_tutor_attendance } from '@learning-hub/core/i18n/catalogs/lanes/l9b-tutor-attendance'

registerLaneCatalogs({
  'l3-designer-settings': en_l3_designer_settings,
  'l9b-tutor-attendance': en_l9b_tutor_attendance,
} satisfies Record<(typeof COMPONENT_ROOMS_LANES)[number], Record<string, string>>)
