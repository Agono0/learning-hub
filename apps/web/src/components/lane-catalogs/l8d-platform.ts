/**
 * Static English catalog for the `l8d-platform` lane, registered before this surface renders.
 * The Arabic half is a separate module (`l8d-platform.ar`) that only the on-demand Arabic catalog
 * reaches, so the first-paint chunk does not carry it.
 *
 * PlatformIntakePanel paints intake, storage and private-banner words from this lane. Importing
 * the shared barrel instead carried all ninety-one lanes onto the route.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_l8d_platform } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'

registerLaneCatalogs({ 'l8d-platform': en_l8d_platform })
