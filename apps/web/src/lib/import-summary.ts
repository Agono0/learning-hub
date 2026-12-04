/**
 * Plain-language summary of an /api/import result, built only from the fields the API returns.
 *
 * The builder is held once, in `@learning-hub/core/platform-import-summary` (spec 25, PLAT-971):
 * the app copy moved there because it was the newer one (IRS-001 refusal reasons and repeats,
 * IRS-003 preview tense), and this file re-exports it so every caller keeps its import path.
 */
export {
  summarizeImport,
  summarizePreview,
  type ImportResultFields,
  type ImportSummary,
} from '@learning-hub/core/platform-import-summary/index'
