/**
 * Static English catalog for the `l9-courses-social` lane, registered before this surface renders.
 * The Arabic half is a separate module (`l9-courses-social.ar`) that only the on-demand Arabic catalog
 * reaches, so the first-paint chunk does not carry it.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_l9_courses_social } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social'

registerLaneCatalogs({ 'l9-courses-social': en_l9_courses_social })
