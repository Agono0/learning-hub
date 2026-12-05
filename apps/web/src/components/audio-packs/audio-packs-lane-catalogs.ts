/**
 * Static lane catalogs for the audio-packs component surface: the English lanes its manifest
 * (`./audio-packs-lanes`, `COMPONENT_AUDIO_PACKS_LANES`) names, imported here so they are in this
 * surface's own module graph instead of arriving after paint.
 *
 * Every file under this directory that renders catalog words imports this module, so the lane is
 * merged into `CATALOGS.en` (`registerLaneCatalogs`,
 * `packages/core/src/i18n/catalogs/registry.ts`) before the surface renders, on the server and on
 * the client: the served HTML and the first paint carry words, not keys. Arabic keeps its own path:
 * the `ar` chunk lands after mount (`LocaleBootstrap`) and the surface re-resolves against it.
 *
 * The imports below mirror the manifest's list one for one; a manifest edit that is not matched here
 * leaves that lane's keys showing as keys on this surface.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_audio_packs_S6_AC } from '@learning-hub/core/i18n/catalogs/lanes/audio-packs-S6-AC'

registerLaneCatalogs({
  'audio-packs-S6-AC': en_audio_packs_S6_AC,
})
