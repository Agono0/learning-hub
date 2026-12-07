/**
 * Static English catalog for the `bil-integrity` lane, registered before this surface renders.
 * The Arabic half is a separate module (`bil-integrity.ar`) that only the on-demand Arabic catalog
 * reaches, so the first-paint chunk does not carry it.
 *
 * BillingSettings paints the seller-identity block from this lane. Importing the shared barrel
 * instead carried all ninety-one lanes onto the route.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_bil_integrity } from '@learning-hub/core/i18n/catalogs/lanes/bil-integrity'

registerLaneCatalogs({ 'bil-integrity': en_bil_integrity })
