/**
 * Static lane catalogs for the ink surface: the English lanes its manifest
 * (`./ink-lanes`, `COMPONENT_INK_LANES`) names, imported here so they are in this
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
import { en as en_s5ink_layers } from '@learning-hub/core/i18n/catalogs/lanes/s5ink-layers'
import { en as en_l6_ink_S6_H } from '@learning-hub/core/i18n/catalogs/lanes/l6-ink-S6-H'
import { en as en_l6_ink_pen_S6_W } from '@learning-hub/core/i18n/catalogs/lanes/l6-ink-pen-S6-W'
import { en as en_l6_ink_zones_S6_Q } from '@learning-hub/core/i18n/catalogs/lanes/l6-ink-zones-S6-Q'
import { en as en_l6_ink_zones_S6_T } from '@learning-hub/core/i18n/catalogs/lanes/l6-ink-zones-S6-T'

registerLaneCatalogs({
  'l6-ink-S6-H': en_l6_ink_S6_H,
  'l6-ink-pen-S6-W': en_l6_ink_pen_S6_W,
  'l6-ink-zones-S6-Q': en_l6_ink_zones_S6_Q,
  'l6-ink-zones-S6-T': en_l6_ink_zones_S6_T,
  's5ink-layers': en_s5ink_layers,
})
