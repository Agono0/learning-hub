/**
 * Static English catalog for the `l20-billing` lane, registered before this surface renders.
 * The Arabic half is a separate module (`l20-billing.ar`) that only the on-demand Arabic catalog
 * reaches, so the first-paint chunk does not carry it.
 *
 * BillingSettings paints its settings, currency and timezone words from this lane. Importing the
 * shared barrel instead carried all ninety-one lanes onto the route.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_l20_billing } from '@learning-hub/core/i18n/catalogs/lanes/l20-billing'

registerLaneCatalogs({ 'l20-billing': en_l20_billing })
