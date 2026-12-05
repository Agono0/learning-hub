/**
 * The page-target normaliser on its own.
 *
 * It is a pure string function - NFKC, a diacritic strip, an alef fold, trim, whitespace collapse, lowercase -
 * and it has no imports. It lived in `./links`, which also carries `documentOrderBlocks` and `resolveFragment`, and
 * those need `../blocks/tree`, and `blocks/tree.ts` imports `runsSchema` from `./text-schema`, and
 * `blocks/text-schema.ts` imports zod. So every module that wanted this normaliser also carried the block tree and
 * zod: the hub worker's boot closure through `migrations/711-page-aliases.ts`, and the page editor's client bundle
 * through `pages/anchors.ts` and `blocks/refs.ts`.
 *
 * `./links` re-exports it, so the callers that still import it from there keep working; pointing one caller at this
 * module is one line and removes the tail for that caller only.
 */
export function normalizePageTarget(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('en')
}
