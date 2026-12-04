/**
 * Static lane catalogs for the collab surface: the English lanes its manifest
 * (`./collab-lanes`, `COMPONENT_COLLAB_LANES`) names, imported here so they are in this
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
import { en as en_l4c_collab } from '@learning-hub/core/i18n/catalogs/lanes/l4c-collab'
import { en as en_l4c_collab_editing } from '@learning-hub/core/i18n/catalogs/lanes/l4c-collab-editing'
import { en as en_l4c_collab_status } from '@learning-hub/core/i18n/catalogs/lanes/l4c-collab-status'
import { en as en_l6_ink_S6_H } from '@learning-hub/core/i18n/catalogs/lanes/l6-ink-S6-H'

registerLaneCatalogs({
  'l4c-collab': en_l4c_collab,
  'l4c-collab-editing': en_l4c_collab_editing,
  'l4c-collab-status': en_l4c_collab_status,
  'l6-ink-S6-H': en_l6_ink_S6_H,
})
