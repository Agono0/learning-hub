/**
 * Static English catalog for the `l5s-billing-settle` lane, registered before this surface renders.
 * The Arabic half is a separate module (`l5s-billing-settle.ar`) that only the on-demand Arabic catalog
 * reaches, so the first-paint chunk does not carry it.
 *
 * BillingSettlePanel paints every word it shows from this lane. Importing the shared barrel
 * instead carried all ninety-one lanes onto the route.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_l5s_billing_settle } from '@learning-hub/core/i18n/catalogs/lanes/l5s-billing-settle'

registerLaneCatalogs({ 'l5s-billing-settle': en_l5s_billing_settle })
