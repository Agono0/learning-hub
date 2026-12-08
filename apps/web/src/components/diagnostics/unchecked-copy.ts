/**
 * The interface copy this app carries outside the lane catalogs: the sources
 * `/diagnostics/translations` cannot lint (#2587).
 *
 * The page lints `en` from the lane catalogs and counts Arabic parity from `LANE_FILES`. That is one
 * of three mechanisms this tree uses to hold copy. The other two are an `{ en, ar }` map declared
 * inside the component that paints it, and a sibling module exporting the same pair, read through a
 * hand-rolled accessor. Neither is in a lane, so neither is linted, and neither is counted as
 * missing - which is why the page could report full coverage for a surface that carries untracked
 * English on several screens.
 *
 * The list is not a guess and it is not maintained by hand: `apps/web/tests/unchecked-copy-inventory.test.ts`
 * scans `apps/web/src` and `apps/web/app` with the two shapes below and fails when the tree and this
 * file disagree in either direction. A file that moves, gains a copy map or loses one fails there,
 * so the page cannot drift back into claiming coverage it does not have.
 *
 * What the scan can see, it states. The fourth case the issue named - a screen with no translator at
 * all - is not one this file can list any more: `app/metrics/page.tsx` was localized in #5503, and a
 * route that prints English literals is `check:i18n`'s business rather than an inventory's.
 */

/** The two shapes the scan recognises. Keep in step with the test's `SHAPES`. */
export type UncheckedCopyShape = 'en-ar-properties' | 'en-ar-consts'

export interface UncheckedCopySource {
  /** Relative to `apps/web`. */
  path: string
  shape: UncheckedCopyShape
}

/**
 * Every source under `apps/web/src` or `apps/web/app` that declares both halves of a copy map
 * outside a catalog: `en: {` and `ar: {` as object properties, or a module-level `const en` beside a
 * `const ar`. Sorted by path.
 */
export const UNCHECKED_COPY_SOURCES: readonly UncheckedCopySource[] = [
  { path: 'app/settings/sections/pause-precheck-copy.ts', shape: 'en-ar-properties' },
  { path: 'src/components/backup/legacy-scan-strings.ts', shape: 'en-ar-properties' },
  { path: 'src/components/backup/safety-strings.ts', shape: 'en-ar-properties' },
  {
    path: 'src/components/course-authoring/ChangelogFeedbackStudio.tsx',
    shape: 'en-ar-properties',
  },
  { path: 'src/components/course-authoring/PublishCheckPanel.tsx', shape: 'en-ar-properties' },
  { path: 'src/components/course-authoring/ReportWrongAnswer.tsx', shape: 'en-ar-properties' },
  { path: 'src/components/databases/DatabaseLockControl.tsx', shape: 'en-ar-properties' },
  { path: 'src/components/databases/DatabasePropertyConvert.tsx', shape: 'en-ar-properties' },
  { path: 'src/components/diagnostics/DirectionAuditPanel.tsx', shape: 'en-ar-properties' },
  { path: 'src/components/diagnostics/FeatureFlagsPanel.tsx', shape: 'en-ar-properties' },
  { path: 'src/components/diagnostics/TranslationLintReport.tsx', shape: 'en-ar-properties' },
  { path: 'src/components/pages/EmbedTreePanel.tsx', shape: 'en-ar-properties' },
  { path: 'src/components/pages/SnapshotScopeNote.tsx', shape: 'en-ar-properties' },
  { path: 'src/components/pages/aliases-strings.ts', shape: 'en-ar-properties' },
  { path: 'src/components/pages/blocks/CardEmbedBlock.tsx', shape: 'en-ar-properties' },
  { path: 'src/components/planner/ReminderReconcileCard.tsx', shape: 'en-ar-properties' },
  { path: 'src/components/quality-checks-copy.ts', shape: 'en-ar-consts' },
  { path: 'src/components/reading/reading-direction-copy.ts', shape: 'en-ar-properties' },
  { path: 'src/components/settings/BrowserLanguageHint.tsx', shape: 'en-ar-properties' },
  { path: 'src/components/settings/EmbedHostsPanel.tsx', shape: 'en-ar-properties' },
  { path: 'src/components/settings/StorageSizePanel.tsx', shape: 'en-ar-properties' },
  { path: 'src/lib/form-strings.ts', shape: 'en-ar-consts' },
  { path: 'src/lib/marketplace-offline-copy.ts', shape: 'en-ar-consts' },
  { path: 'src/lib/skill-graph-copy.ts', shape: 'en-ar-consts' },
] as const
