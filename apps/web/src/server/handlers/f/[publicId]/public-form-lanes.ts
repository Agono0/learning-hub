/**
 * Lane manifest for the public form handlers (embed, plain, question, submit): the English catalog lanes its routes render.
 *
 * A route carries the lanes it paints (`ensureLanes`, `packages/core/src/i18n/catalogs/registry.ts`)
 * instead of the whole English catalog. These handlers answer without a script, so a key outside
 * these lanes, the eager core and the legacy catalog renders as the key itself. The list is derived
 * from the files under this directory by `scripts/gen-surface-manifests.mjs`.
 */
export const PUBLIC_FORM_LANES = ['l7-forms-export'] as const
