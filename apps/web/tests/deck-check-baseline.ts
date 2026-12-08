/**
 * The deck-scope baseline: every handler that takes a deck or card id from the request body and
 * skips the workspace check, with the reason it stays. `deck-check-scope.test.ts` is the check that
 * keeps it honest.
 *
 * The reason on each row is one of:
 *
 * - `checked inline`: the handler reads the row and compares its workspace without the helper.
 * - `documented install-level`: the id is the community layer's own string id, or the copy is
 *   install-level by a comment that names #2421.
 * - `read only`: the id selects rows for a count or a plan and nothing is written through it.
 * - `gated`: the id is used behind a read that is already scoped and refuses.
 * - `open`: a real hole, counted here so the number is honest and cannot grow.
 * - `unverified`: not read yet, and it says so rather than guessing.
 *
 * The rows live in their own module rather than inside the test because
 * `scripts/check-baseline-quantity.mjs` imports the record it registers: a baseline written inside a
 * test file is a number nothing outside that test can read, which is how it was registered with the
 * wrong shape and never measured.
 */
export type Reason =
  | 'checked inline'
  | 'documented install-level'
  | 'read only'
  | 'gated'
  | 'open'
  | 'unverified'

export const DECK_CHECK_BASELINE: Record<string, Reason> = {
  'ai/feynman/grade/route.ts': 'open',
  'cards/bullet/route.ts': 'checked inline',
  'cards/route.ts': 'checked inline',
  'exam-attempts/[id]/oral/route.ts': 'gated',
  'exam-attempts/disputes/route.ts': 'gated',
  'exam-packs/route.ts': 'open',
  'exam-prep/plan/route.ts': 'open',
  'fsrs/optimize/route.ts': 'open',
  'interference/route.ts': 'open',
  'online/library/bundle/route.ts': 'documented install-level',
  'reading/exposure/route.ts': 'checked inline',
  'retention-planner/route.ts': 'open',
  'social/community-items/route.ts': 'documented install-level',
  'social/shared-decks/route.ts': 'documented install-level',
  'workload/route.ts': 'open',
  'world/verify/review/route.ts': 'gated',
}
