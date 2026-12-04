# Shared edits for S6-AP (listed, not made)

Base: `origin/feat/section-6-product-areas` at `97b23303` (rebased onto it; the brief allowed
`fa1e1c35` or newer). Patch head: the commit this file travels in.

## Lane registry and catalogs

None. No new i18n lane and no new catalog key: the retake wait sentence, the exam-simulator response
and the forms notice feed keep the keys and shapes they already had.

## Baselines

- `scripts/module-callers-baseline.json`: no row added or removed. `npm run check:callers` reports
  290 modules with no reader surface, baseline 290, new 0, stale 0. `packages/core/src/admin/invite-mail.ts`
  was already reachable through the invite-mail events route and gains three exports, not a new
  module, so nothing new needs a reader.
- `scripts/copy-literal-baseline.json`: untouched. The three repaired test files keep the literals
  they had; the new test asserts no catalog text.
- `scripts/i18n-keys-baseline.json`, `scripts/i18n-keys-used-baseline.json`: untouched, no new key.
- Route baseline (`scripts/generate-undeclared-routes.ts --check`): untouched. No route was added,
  moved or renamed; the mail-status endpoint already existed and only its token handling changed.

## Status docs (edited, because the brief named them)

- `docs/wiring-backlog.md`: the `core/platform-three/index.ts` row's reader note now states what the
  app's `WORLD_MOODS` holds at the tip (seven palette ids, not "palette-keyed presets" in the
  abstract), and one paragraph under the table records the reconciliation: the file, the resolver,
  and the fact that no test ties `PALETTES` to `WORLD_MOODS`. The note column's width is unchanged,
  so the diff is that one row plus the paragraph rather than a realignment of all 104 rows.
- `docs/product-spec/07-design-marketplace/395-the-world-that-follows-the-app-palette.md`: MKT-39500's
  Baseline keeps its `37105ab` claim and adds the re-check at `97b23303` (both lists hold seven ids,
  atelier is the seventh, each palette still has its own mood, and rule 1's list of six palettes is
  one short). The rule text is left alone: whether rule 1 should say seven is a product decision, and
  a status line is not the place to make it.

## What a later slice should pick up

- **The free plan allows five hosted pages.** `published_pages` (LIMITS) is `free: 5`, and a form
  publish charges the workspace's hosted-page level (USE-001 rule 8). Any route test that publishes
  more than five forms, pages or live sites in one workspace needs the paid entitlement in
  `beforeAll` (`saveEntitlementInputs({ workspaceId, planId: 'paid' })`), as `forms-api.test.ts` does
  and `forms-storage-notices-api.test.ts` now does. A suite that fails only when run with its
  siblings is this, not a form bug.
- **`LEARNING_HUB_MAIL_WEBHOOK_TOKEN` now refuses the boot when it is set but unusable.** An env file
  carrying an empty `LEARNING_HUB_MAIL_WEBHOOK_TOKEN=` line will stop the app until the line is
  removed or given a value of at least 16 characters. That is the intended behaviour (the old one
  was a silent 503 on every delivery), but it is worth one line in the release notes.
- **Retake wait sentence composition.** `retakeWaitText` is interpolated into `exam.retake.blocked`,
  so its Arabic sentence carries isolate characters inside another message's value. Nested isolates
  are legal and invisible; if a later change wants a single isolate, the inner call is the one to
  move to `isolate: false`.
- **`core/platform-three`'s `WORLD_MOODS` (`dawn`, `day`, `dusk`, `night`) is dead and contradicts
  the app.** The wiring backlog row says to drop it rather than adopt it. Dropping it means deleting
  the export and the assertion in `packages/core/tests/platform-three.test.ts`; that is a code change
  in the platform lane, not a status edit, so this slice left it in place.
