/**
 * The zod schemas for block text runs, kept out of `text.ts`.
 *
 * `text.ts` holds the pure run helpers - `toPlainText`, `normalizeRuns`, `splitAt` and the rest - and
 * the editor, the printed sheet, the public reader and the link graph all import it. The schemas are a
 * validation concern for the storage and API edges only, so a module that reads text should not have
 * a validator in scope to call a pure helper.
 *
 * Measured at c30dee8a9: 154 KB of zod v4 was reachable from the /pages/canvas route graph through
 * this edge (`blocks/index` and `blocks/designer-page` -> `blocks/text`), and 103 KB on /p/<token>.
 * Cutting it alone moved neither route's total, because zod stays reachable from other modules in
 * both graphs; the route bytes came down when `apps/web/src/lib/settings-store.ts` stopped importing
 * the `@learning-hub/core` barrel. The split is kept for the dependency it removes, not for a number
 * it moved.
 */



