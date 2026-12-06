/**
 * Static English catalog for the `release-readiness` lane, registered before this surface renders.
 * The Arabic half is a separate module (`release-readiness.ar`) that only the on-demand Arabic catalog
 * reaches, so the first-paint chunk does not carry it.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_release_readiness } from '@learning-hub/core/i18n/catalogs/lanes/release-readiness'

registerLaneCatalogs({ 'release-readiness': en_release_readiness })
