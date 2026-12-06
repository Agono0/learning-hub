/**
 * Lane manifest for the billing subscription handler (handlers/billing/subscription only): the English catalog lanes it renders.
 *
 * A route carries the lanes it paints (`ensureLanes`, `packages/core/src/i18n/catalogs/registry.ts`)
 * instead of the whole English catalog. This manifest owns every file under its directory, so a key
 * outside these lanes, the eager core and the legacy catalog renders as the key itself. The list is
 * derived from those files by `scripts/gen-surface-manifests.mjs`.
 */
export const BILLING_SUBSCRIPTION_LANES = ['s6l-billing-snapshot'] as const
