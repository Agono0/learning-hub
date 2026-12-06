/**
 * Static lane catalogs for the decks surface: the English lanes its manifest
 * (`./decks-lanes`, `COMPONENT_DECKS_LANES`) names, imported here so they are in this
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
import { en as en_l11b_daily_goal } from '@learning-hub/core/i18n/catalogs/lanes/l11b-daily-goal'
import { en as en_l11b_deck_history } from '@learning-hub/core/i18n/catalogs/lanes/l11b-deck-history'
import { en as en_l11b_deck_pause } from '@learning-hub/core/i18n/catalogs/lanes/l11b-deck-pause'
import { en as en_l11b_deck_presets } from '@learning-hub/core/i18n/catalogs/lanes/l11b-deck-presets'
import { en as en_l11b_deck_reset } from '@learning-hub/core/i18n/catalogs/lanes/l11b-deck-reset'
import { en as en_l11b_print } from '@learning-hub/core/i18n/catalogs/lanes/l11b-print'
import { en as en_l11b_weekly_pattern } from '@learning-hub/core/i18n/catalogs/lanes/l11b-weekly-pattern'
import { en as en_l4c_collab } from '@learning-hub/core/i18n/catalogs/lanes/l4c-collab'
import { en as en_l11b_deck_color } from '@learning-hub/core/i18n/catalogs/lanes/l11b-deck-color'
import { en as en_l6_learning_capture } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture'

registerLaneCatalogs({
  'l11b-daily-goal': en_l11b_daily_goal,
  'l11b-deck-color': en_l11b_deck_color,
  'l11b-deck-history': en_l11b_deck_history,
  'l11b-deck-pause': en_l11b_deck_pause,
  'l11b-deck-presets': en_l11b_deck_presets,
  'l11b-deck-reset': en_l11b_deck_reset,
  'l11b-print': en_l11b_print,
  'l11b-weekly-pattern': en_l11b_weekly_pattern,
  'l4c-collab': en_l4c_collab,
  'l6-learning-capture': en_l6_learning_capture,
})
