**Area 2 of 8 — billing and automations (part 1 of 2).** Ids here match the index in the issue body; the full text of each task is below, and this is where a PR body copies from.

### Part 1 of 2: automations, and billing and the money paths

Scope: automations and their quota, billing and the money paths, the exam surfaces, and the three
security-shaped pieces that touch them (the vault content epoch, capability scoping, and the
workspace scope on exam sittings).

Everything below was read on `main` at `8a3e1184` (the `#2066` merge), plus the unopened branch
`feat/plan-automation-quota` at `41393703`, which is 20 commits behind main and diverged. File paths
and function names are the ones in the tree; nothing here is guessed from a spec alone. Where a claim
depends on a tool run, the command is named so anyone can repeat it.

Three kinds of task are mixed below on purpose, as asked: things broken or not wired, things missing
entirely, and screens that exist but are wrong, incomplete or never looked at in a browser.

**Counts at a glance**

| Cluster | What is there | What is missing |
| --- | --- | --- |
| Automations | engine, rules, runs, dry run, backfill, templates, webhooks, keys, four panels on `/automations` | the quota (built, unopened, 20 commits behind), the count limit (never called), the usage surface, per-rule usage, the drop record's reader |
| Billing | records, settlements, tax claims, seller block read, plan and seat counts on `/billing` | no payment provider, no invoice document, no mail sender, no seller-block form, no step-up on money marks, 15 rule modules with no reader |
| Exam | profiles, dates, packs, prep, sitting, review, history heatmap, a11y wiring | statistics, notifications, disputes/appeals, oral exams, import/export/exchange, templates, integrity/proctoring, teacher board, certificates: about 30 spec files with no code at all |
| Security | capability catalog, key scopes, step-up, vault epoch tables | scope enforcement (0 of 852 guarded routes name a capability), a wrap that is ever written, content that carries an epoch |

The largest single finding is not a feature: 19 non-test source files on `main` cannot compile
because they import the same name twice (33 duplicate imports counting the tests), and one of them is
an exam screen (`C1`). Two of the three
"security-shaped" pieces are bookkeeping with no enforcement behind them (`D1`, `D3`).

---

### A. Automations

#### A1. The monthly run quota is built and never lands, and its one hole makes the cap fail open

**Why it exists.** AUE-009 rules 5 to 8 (`spec:05-automation-engine.md@97ddee95b^`,
lines 261 to 292) say a workspace's plan meters automation runs, runs are dropped at the limit with a
stated reason, and the rule stays enabled. None of that is on `main`. A workspace on the free plan can
run unlimited automations today, which is both a cost leak and the reason the plan screen cannot tell
the truth about usage.

**What to change.**

- The work exists on branch `feat/plan-automation-quota` (`41393703`). It adds `RunQuota`,
  `RunQuotaResolver`, `noRunQuota` and `refuseOverQuota` in `packages/db/src/automation-engine.ts`;
  `workspaceRunQuota` and `AUTOMATION_RUNS_LIMIT_KEY = 'automation_runs_monthly'` in
  `packages/db/src/repos/automation-quota.ts`; `recordRunDrop` and `dropsInPeriod` in
  `packages/db/src/repos/automations.ts`; the `automation_run_drops` table in `schema.ts` and
  migration `621-automation-run-drops.ts`; a required `runQuota` on `DispatchOptions`; a `dropped`
  count in `DispatchSummary` and `BackfillSummary`; and the resolver wired at all five production
  call sites (`packages/db/src/automation-runtime.ts`, which was `apps/server/src/automation-runtime.ts`
  when this branch was written, plus the four web routes: form submit, inbound hook, webhook test,
  backfill).
- Rebase first. The branch is 20 commits behind and touches the automation runtime, which now lives
  at `packages/db/src/automation-runtime.ts` (`apps/server/src/automation-runtime.ts` re-exports it),
  and four handler files that main has moved. Migration `621` also collides with `#1987`'s
  plan-shares migration `621`; whichever lands second renumbers to `622` (main's highest is `620`,
  `packages/db/src/migrations/index.ts`).
- Close the fail-open hole in `workspaceRunQuota`. Its own comment says "a cap that cannot be read is
  never silently unlimited", but the code is
  `const limit = raw === undefined || !Number.isFinite(raw) ? null : raw`, and `null` means unlimited
  in `refuseOverQuota`. A plan whose limit table loses `automation_runs_monthly` therefore reads as
  no cap. Make an unreadable key refuse the run (record a drop with reason `plan_quota` and a
  distinct code) or fall back to a stated default that is not "unlimited"; either way the branch's
  comment and its code must agree, because the comment is what a reviewer will trust.
- Resolve the quota once per dispatch, not once per run. `refuseOverQuota` calls `o.runQuota(...)`
  inside `runOne`, so a 30-rule workspace does 30 entitlement resolutions (each a DB read through
  `resolveWorkspaceEntitlements`) per event. Hoist it to `dispatchEvent` /
  `dispatchFormSubmission` / `tickSchedules` / `tickDateWatchers` and pass the resolved value down.

**Done when.** `main` has the drop table and the resolver; a run over the cap writes one
`automation_run_drops` row and no `automation_runs` row; the rule stays `enabled` with no
`pausedReason`; a missing limit key does not read as unlimited; `DispatchSummary.dropped` is
non-zero in the engine tests and the five call sites compile with a required `runQuota`.

**Verify.** `packages/db/tests/automation-run-drop.test.ts` (on the branch) already asserts the drop
is recorded and the run is not. Add: a workspace whose entitlements have no
`automation_runs_monthly` key is refused, not allowed; and a 3-rule workspace resolves the quota
once per dispatch (spy on the resolver, assert one call). Run `node scripts/module-callers.mjs --dir
packages/core/src/automations` and confirm it still reports 0 unread.

**Depends on.** Nothing. Land it before A2 and A3, which read the same table.

**Size.** One PR, mostly rebase plus the two fixes. Half a day of review, not because it is large but
because it changes money-adjacent behaviour in five routes.

**Risk.** A quota that silently reads as unlimited is worse than no quota: the plan screen, the
usage screen and the invoice all assume the cap is real. A wrong drop path can also drop runs a paid
plan is entitled to, so the drop reason and the resolved window must be visible in the run log.

#### A2. The run count does not count what the spec says it counts

**Why it exists.** AUE-009 rule 1: "A counted run is one that starts, whether it succeeds, skips or
parks. A dropped duplicate is not counted." Rule 8: usage is derived from the run table. The engine
does the opposite for skips: `runOne` in `packages/db/src/automation-engine.ts` returns `'skipped'`
at line 106 (conditions did not match) before `repo.claimRun` at line 112, so a skipped run writes no
row and `countRunsSince` (`packages/db/src/repos/automations.ts:486`, a `count(*)` over
`automation_runs` in the window) never sees it. A rule that fires on every event and matches nothing
therefore consumes no quota, while the spec says it does.

**What to change.**

- Split the two meanings the code currently collapses into `'skipped'`. A duplicate is
  `claimRun` returning null (already handled at line 122) and must not count. A condition miss is a
  run that started and must count. Either write the run row with status `skipped` before returning,
  or add a second counting source and make `countRunsSince` read both; pick one, and make the
  comment at `countRunsSince` ("started (not skipped)") match the code.
- Decide the same question for `'refused'` (line 107 to 111, the depth and rate guards). Rule 1 says
  "parks" count; a rule paused by `RunGuard` is a park. Whatever you decide, state it in the module
  header, because the next reader will assume the opposite.
- Keep the duplicate rule intact: `claimRun`'s unique `run_key` is what makes two workers on one
  event safe, and a counting change must not write a second row for it.

**Done when.** A skipped (condition-miss) run moves the usage number by one; a duplicate does not; a
retry does not (it already reuses the row through `finishRun` in `retryDueRuns`); a dry run does not
(`apps/web/src/server/handlers/automations/dry-run/route.ts` stores nothing, which satisfies rule 2
today).

**Verify.** Extend `packages/db/tests/automation-run-drop.test.ts` and
`packages/db/tests/l7-engine.test.ts` with a fixed clock: one event, one rule whose condition fails,
usage before and after; then the same event twice for the duplicate case. Add a parity test that
`countRunsSince` equals the number of rows the engine wrote for that window.

**Depends on.** A1 (the quota reads this number).

**Size.** One PR, small and testable.

#### A3. Nobody can see automation usage, the drops, or the reset date

**Why it exists.** AUE-009 rules 4, 5, 6 and 9: usage is shown as used over limit with the reset
date; at the limit the owner is told once per period; a rule that is dropping shows a banner naming
the quota, not a generic failure; and the rules list shows per-rule usage. The spec even names the
API (`GET /api/automations/usage`) and the event (`automation.quota.reached`). None of it exists:
`apps/web/src/server/handlers/automations/` has no `usage` directory, `dropsInPeriod` has no caller,
and the banner keys the branch adds (`packages/core/src/i18n/catalogs/lanes/aue-automation-quota.ts`,
`automation.quota.banner` and `automation.quota.bannerReset`, en and ar) are rendered by nothing. So
even after A1 lands, a dropped run is invisible: the person sees a rule that quietly stops doing
anything.

**What to change.**

- New route `apps/web/src/server/handlers/automations/usage/route.ts` (`GET
  /api/automations/usage?workspaceId=`), registered in `apps/web/src/hub/handlers-registry.ts` and
  mirrored under `apps/web/app/api/automations/usage/route.ts` the way the other automation routes
  are. It returns `{ limit, used, periodStart, resetAt, drops: [{ ruleId, runKey, at }], perRule:
  [{ ruleId, runs }] }` from `workspaceRunQuota`, `countRunsSince`, `dropsInPeriod` and a grouped
  count over `automation_runs`.
- `apps/web/src/components/automations/OverviewPanel.tsx` is where the banner belongs (it already
  reads `l7.automationIndex`, notices and messages). Render `automation.quota.banner` with the limit
  and `automation.quota.bannerReset` with the reset date when `used >= limit` and drops exist. Do not
  reuse a failure tone: the spec says a quota banner, not a failure (rule 6).
- Per-rule usage on the rules tab: `RulesPanel.tsx` rows get "runs this month" from the same
  response, not a second request per rule.
- "Told once per period" (rule 5): count the period's drops and emit `automation.quota.reached`
  once per workspace per period, with the drop table as the record of what was dropped. There is no
  notification pipeline for automations today, so the cheapest honest version is a notice row the
  Overview panel already knows how to read; say in the PR which one you chose.
- Arabic: the two keys exist. Use `{limit, plural, ...}` as the branch's copy does, and check the
  Arabic string renders the number with the reader's digits (the branch copy uses `#` inside the
  plural, which is right).

**Done when.** `/automations` shows a usage line with used, limit and reset date; when the workspace
is at the cap the banner names the quota and the reset date; the rules list shows a per-rule count;
a drop appears in the response with its rule and time.

**Verify.** A repo test for the grouped count and the drops list (fixed clock, two rules, one over the
cap). A DOM test in `apps/web/tests/dom/` that renders `OverviewPanel` with `used === limit` and
asserts both keys are present with the date. A shot: `/automations` has no UI spec at all today (the
only automation shot spec, `apps/web/tests/ui/l6-capture-automation-shots.spec.ts`, drives
`/inbox/automation`), so write one that covers the four tabs and the at-limit banner (see E1 for the
phone width).

**Depends on.** A1 (table and resolver), A2 (the number it prints).

**Size.** One PR for the route plus the panel, one for the notification if you keep it separate.

#### A4. The plan's automation count limit is never checked, so a plan limit is decorative

**Why it exists.** ACL-001 and ACL-002 (spec 15.105) live in
`packages/core/src/plans/automation-limit.ts`: `enabledCount`, `decideEnable`, `downgradeOver`. The
module has no reader anywhere in `apps` or `packages` (verified by grep and by
`node scripts/module-callers.mjs --dir packages/core/src/plans`, which lists it as unread). The
enable route `apps/web/src/server/handlers/automations/[id]/enable/route.ts` does
`automationsRepo.setEnabled(id, body.enabled)` with no count and no cap, and `setEnabled` clears
`pausedReason` on the way on. A workspace on a plan that caps live automations can enable all 200
that `AUTOMATION_LIMITS.rulesPerWorkspace` allows.

**What to change.**

- In the enable route, when `enabled === true`: read the workspace's rules
  (`automationsRepo.listRules(workspaceId)`), read the cap from the resolved entitlements (the same
  `resolveWorkspaceEntitlements(now, { workspaceId }).set.limits` the quota resolver uses; pick a
  limit key and put it in the limit table, do not invent a second table), and call `decideEnable`.
  On refusal return 409 with `decideEnable`'s message and `filter: 'enabled'` so the UI can say "turn
  one off".
- Create stays ungated on purpose (the module says so, and `createRule` already refuses past
  `rulesPerWorkspace` with code `rule_limit`). Do not add a create-time cap.
- Downgrade: `downgradeOver` must reach the downgrade preview route
  (`apps/web/src/server/handlers/plans/downgrade-preview/route.ts`), which today has no consumer in
  the UI at all (see B6).
- Keep the existing 200-rule hard limit in `createRule`; it is a storage guard, not the plan cap, and
  both should be named in the refusal so a person can tell which one they hit.

**Done when.** Enabling the (cap+1)th rule is refused with a stated reason and the count; existing
enabled rules keep running after a downgrade puts the workspace over; a workspace with no cap key
behaves as the plan says (see A1's fail-open decision, applied the same way).

**Verify.** Route test: cap 2, two rules enabled, third enable is 409 and the rule stays disabled.
Repo test: `setEnabled` is not called on refusal. Core test for `decideEnable` already exists
(`automation-limit.test.ts`); extend it with the downgrade case rather than duplicating it.

**Depends on.** Nothing, but land it with A1 so one entitlements read serves both.

**Size.** One small PR.

#### A5. The bus runtime attributes every automation event to one workspace called `local`

**Why it exists.** `packages/db/src/automation-runtime.ts` (then `apps/server/src/automation-runtime.ts`)
subscribes every catalog event and calls
`publishEvent` and `dispatchEvent` with `workspaceId: LOCAL_WORKSPACE`, a module constant `'local'`.
`dispatchEvent` then skips every rule whose `workspaceId` differs (`if (row.workspaceId !==
event.workspaceId) continue`). On a single-user install that is correct. On any install with more than
one workspace, event-triggered rules outside `local` never fire, and webhooks are published into
`local` regardless of which workspace the event came from. The request-path dispatches (form submit,
inbound hooks) do carry the real workspace, so the two paths disagree about the same event.

**What to change.**

- Carry the workspace on the event. `HubEventMap` payloads either have a workspace or can be made to:
  pick the field (most learning events already know their deck, page or workspace) and read it in the
  subscriber; fall back to `LOCAL_WORKSPACE` only for events that genuinely have no workspace, and
  say which those are in the file header.
- If the answer is "this server is single-workspace by design", then say that in the header and make
  the constant a documented precondition, and make `dispatchEvent`'s cross-workspace filter an
  assertion instead of a silent `continue`, so a mis-attributed event fails loudly in a test rather
  than doing nothing.

**Done when.** Either every event carries its workspace and a rule in workspace B fires on a B event,
or the single-workspace constraint is stated in the header, tested, and cannot be violated silently.

**Verify.** A test that dispatches an event with `workspaceId: 'w2'` against a rule in `w2` and
asserts one run; the same rule in `local` and asserts zero. `packages/db/tests/l7-engine.test.ts`
already builds multi-workspace fixtures.

**Depends on.** A1 if you touch the same dispatch signatures in the same week; otherwise independent.

**Size.** One PR. Small if the answer is "single workspace, assert it"; medium if events need
plumbing.

---

### B. Billing and the money paths

Read this first: **this tree cannot charge anyone.** There is no payment provider anywhere in
`packages` or `apps` (no Stripe, Paddle or equivalent import), so every invoice is a record, every
settlement is a person saying the money arrived, and every "refund", "promo code" and "payment link"
module is a rule waiting for a provider. That makes the billing tasks below about *recording money
correctly*, not about moving it, and it is why the risk notes are about false records rather than
double charges.

#### B1. The seller block has no form, so no invoice can be numbered

**Why it exists.** SEL-001 (`packages/core/src/billing/seller-identity.ts`) refuses to number an
invoice while any of four workspace settings is empty: `billingSellerLegalName`,
`billingSellerAddress`, `billingSellerRegistration`, `billingSellerContact`. They are declared in the
workspace settings catalog (`packages/core/src/workspace/settings.ts:162` and following), and they are
read in `apps/web/src/server/handlers/billing/records/route.ts:189` to render the seller block. Nothing
in `apps/web/src` writes them: `BillingSettings.tsx` posts only `billingCurrency` and
`billingTimezone` through `/api/billing/settings`, and no component renders the settings catalog
(grep for the catalog's export in any `.tsx` returns nothing). So a fresh workspace opens `/billing`,
sees `billing.records.seller.missing`, and has no way to fix it from the app: the invoice screen is
dead on arrival for anyone who is not holding an HTTP client.

**What to change.**

- Add a seller-block section to `apps/web/src/components/BillingSettings.tsx` (it is already the
  "billing settings" page, `/settings/billing`, and it already has the save/notice/error shape to
  copy). Four `TextField`s, one save per field or one form with four, writing the four keys through
  the existing settings write path, not a new endpoint.
- Validate on the client the way the core does: an empty field is allowed to be saved (a workspace
  may fill it in over two sittings) but the section must show, in words, that numbering is refused
  until all four are present. `seller-identity.ts` already returns which field is missing; surface
  that string rather than inventing copy.
- Keep `billingCurrency` read-only after the first invoice as it is (BIL-003 rule 1). The seller
  block is different: it may be corrected, and a correction must not silently renumber past invoices.
  Say in the section that it applies to invoices issued from now on.

**Done when.** A workspace with no seller block can fill all four fields on `/settings/billing`, the
`billing.records.seller.missing` callout on `/billing` turns into `seller.ok`, and issuing an invoice
succeeds without an API call.

**Verify.** A DOM test in `apps/web/tests/dom/` for the new section (empty state, saved state,
missing-field message). Reuse `apps/web/tests/billing-records-api.test.ts`, which already has a
`setSeller()` helper, for the route side. Shot: the settings page in light, dark and Arabic (see E1
for the phone width).

**Depends on.** Nothing.

**Size.** One small PR.

**Risk.** An invoice is a document with legal weight. A seller block that can be edited after
invoices exist must not change what an issued invoice says, and the screen must not imply that it
does. Do not add a "regenerate past invoices" action here.

#### B2. Invoices have a document now, and there is still no mail path at all

**Why it exists, and what has already been built.** The document half is done: `packages/core/src/billing/invoice-document.ts`
renders it (`decideDocument` at `:136`, `renderDocumentHtml` at `:216`, `documentFileName` at `:295`)
and `apps/web/src/server/handlers/billing/invoices/[id]/document/route.ts` serves it, with the archive
route beside it. Do not re-derive that; the row below is about the message, not the file. What is still
missing is the mail path: `invoice-delivery.ts`, `invoice-archive.ts` and `replies.ts` are wired into
`core/billing/records.ts` and shown on `/billing` (`BillingRecordsPanel.tsx` shows a delivery line and
archive presets), but `records.ts:693` words delivery from a `MAIL_TRANSPORT_CONNECTED` flag and there
is no sender anywhere in the tree (`grep -rln "sendMail|nodemailer|smtp"` over `packages apps` returns
two files, both about limit warnings, neither a transport). So "delivered" and "resent" are still
labels on rows with no message behind them.

**What to change.**

- The document question is settled and shipped: an HTML document rendered from the stored record. Do
  not build a second renderer, and do not add a PDF writer to replace one that works; if a PDF is
  needed on top of it, say why in the PR description rather than starting a second model.
- Numbering, language (`invoice-language.ts`), tax lines (`sales-tax.ts`) and the buyer reference
  (`buyer-reference.ts`) are already in that view. The document adds a layout and a page size, not
  rules.
- Delivery: if there is still no mail transport, the honest version is a download plus a "mark as
  sent by hand" record through `invoice-delivery.ts`, and the delivery line on the screen must say
  "sent by hand" rather than "delivered". Do not write a delivery state the app cannot observe.
- The archive (`invoice-archive.ts`) then becomes a real zip of those documents with the presets the
  panel already lists.

**Done when.** One issued invoice can be downloaded as a document that shows the seller block, the
buyer block, the lines, the tax and the number; the archive returns the same documents for a range;
and no screen claims a delivery that did not happen.

**Verify.** A core test that the document view for a fixture invoice contains the number, both blocks
and the tax line, and that an incomplete seller block refuses before rendering. A DOM test for the
download button's states. Shot: an invoice document rendered to an image, inspected for layout (see
the visual rule at the end).

**Depends on.** B1 (an invoice with no seller block cannot be issued, so you cannot test a document
without it).

**Size.** Two PRs: document rendering, then archive and delivery honesty.

**Risk.** An invoice document that prints a wrong total, a wrong tax line or a wrong buyer is worse
than no document. The document must be generated from the stored record only, never recomputed from
inputs at render time, and the test must pin a total.

#### B3. Money marks accept a session cookie as proof of identity

**Why it exists.** `apps/web/src/server/handlers/billing/settlements/route.ts` marks an invoice paid
(`action: 'mark'`) and reverses a mark (`action: 'reverse'`), and its own header says it: "the
step-up gate (PRM-351) is not wired to any billing action yet". `records/route.ts` has the same note
for `void` and `correct`. A step-up system exists (`packages/core/src/auth/step-up.ts`,
`apps/web/src/server/handlers/auth/step-up/route.ts`, `apps/web/src/components/StepUpStudio.tsx`) and
nothing in billing calls it. So a stolen session cookie can mark every invoice paid, which stops
overdue counting (`markInvoiceSettled` "ends overdue counting at the day given") and changes what the
billing screen and the year summary say.

**What to change.**

- Wire `stepUp` (or the controller the studio uses) into the three write paths that change money
  state: settlement `mark`, settlement `reverse`, and invoice `void`/`correct`. Ask for the proof in
  the panel before the request, the way `StepUpStudio` does, and refuse server-side when the proof is
  missing or stale: a client-only check is not a gate.
- Name the action in the step-up request (`billing.settle`, `billing.void`) so a proof for one action
  cannot authorize another; `step-up.ts` already keys proofs by action.
- Leave reads alone. The gate is on writes.

**Done when.** A settlement mark without a fresh proof is refused with a code the panel turns into
"prove it is you"; with a proof it succeeds and the audit row names the action; reversing works the
same way.

**Verify.** Route tests: mark without proof is 403 with a distinct code; mark with a proof succeeds;
a proof for `billing.void` does not authorize `billing.settle`. `apps/web/tests/billing-settlements.test.ts`
is the file.

**Depends on.** Nothing. `step-up.ts` is already wired for its own route.

**Size.** One PR.

**Risk.** This is the highest-consequence write in the tree. A wrong settlement mark makes a
workspace look paid when it is not, and the year summary and overdue notices follow it. Do not
soften the gate for convenience, and do not let the panel "remember" a proof across actions.

#### B4. Two modules answer "how long do we keep this invoice", with different answers

**Why it exists.** `packages/core/src/billing/record-retention.ts` exports `keepUntil({ issuedAt,
jurisdiction })` and is wired: `records.ts:53` imports it and `records.ts:567` uses it for the
retention column. `packages/core/src/billing/billing-retention.ts` exports a second `keepUntil({
issuedOn, period })` and has no production reader. Both claim the same rule id family (RET), and they
take different inputs, so they can disagree about the same invoice. A retention rule that deletes too
early is a legal problem; one that keeps too long is a privacy problem.

**What to change.**

- Read both files and the rule ids they cite, then pick one. If the jurisdiction-driven one is the
  product's answer (it is the one the screen uses), delete `billing-retention.ts` and move any case
  it covers into `record-retention.ts` with its test, the way the audio volume-safety consolidation
  was done (`docs/wiring-backlog.md`, "Audio, volume safety merged into one").
- If the period-driven one is the intended model, the change is the other way and `records.ts`
  changes with it, plus the screen's retention column.
- Either way, one file, one test file, and a line in the PR that says which rule id survived.

**Done when.** One `keepUntil` exists, the billing records screen still shows a retention date, and
`node scripts/module-callers.mjs --dir packages/core/src/billing` no longer lists a retention module
as unread.

**Verify.** The surviving test file covers: an invoice inside its period, one at the boundary, one
past it, and a jurisdiction with no stated period.

**Depends on.** Nothing.

**Size.** One small PR.

**Risk.** Deleting the wrong one silently changes how long invoices are kept. Prove parity case by
case before deleting, and say in the PR which cases moved.

#### B5. The other half of the billing spec has no prerequisite in this tree: decide it once, in writing

**Why it exists.** Fifteen billing modules have no reader, and each is blocked on something that does
not exist (`docs/wiring-backlog.md`, "Billing, left unwired (15), with the prerequisite that is
missing"): cancellation and pause need a subscription row with a period end; billing-period,
price-change and quotes need a price book; promo-code and standing-discount need a discount store;
spending-cap needs a spend meter; trial-reminders and renewal-reminder need a trial end and a renewal
date; refund-request and payment-links need a provider; dispute needs a provider event. Plans here are
entitlements with no renewal date, and prices are deliberately absent (PLN-005). Today the product
therefore promises screens it cannot build, and a reader of the spec cannot tell which of these are
"later" and which are "never".

**What to change.**

- Write the decision into the repo, not into an issue comment: one section in
  `docs/wiring-backlog.md` (in the dated-section order the file's header now requires) that lists the
  fifteen modules in three buckets: (a) buildable once a schema row exists, naming that row; (b)
  blocked on a provider, naming the provider event; (c) not planned, with the reason.
- For bucket (a), the smallest real unblock is one migration adding what four of them need: a
  `workspace_subscriptions` row with `period_start`, `period_end`, `state`, `cancelled_at`,
  `pause_until`, plus a renewal date on the workspace. That single row makes `cancellation.ts`,
  `cancellation-reason.ts`, `pause.ts`, `pause-subscription.ts`, `trial-reminders.ts` and
  `renewal-reminder.ts` wireable. It does **not** need a price book, and it must not invent one.
- Delete one of `pause.ts` / `pause-subscription.ts` in the same change; they duplicate
  `decidePause` and `decideResume`, and the backlog says to pick one when the row lands.
- Do not build a price book to move these (the backlog says so explicitly). If a price is needed,
  it is a decision for the owner, not a task for a lane.

**Done when.** The backlog names every one of the fifteen with its bucket and its prerequisite, the
subscription row exists (if bucket (a) is approved), and no module in the list claims to be blocked
on something that is actually present.

**Verify.** `node scripts/module-callers.mjs --dir packages/core/src/billing --json` before and after;
the unread count should drop by exactly the modules the row unblocks, and the PR should quote both
numbers.

**Depends on.** The owner's decision on the subscription row. This is the one task in this section
that must not be started on a lane's own judgement, because it changes what the product promises to
charge for.

**Size.** One doc PR plus, if approved, one migration PR and one wiring PR per module group.

**Risk.** A subscription row is the first place this product stores "we will charge you again". It
must not be created by a background job, must not send mail (there is no sender), and must not make
the billing screen claim a next charge it cannot take.

#### B6. Usage and limits have routes and no screen, and the over-limit refusal has no state

**Why it exists.** `GET /api/usage` (`apps/web/src/server/handlers/usage/route.ts`) returns every
meter with value, limit, state and reset, and says "a meter with no data says not measured rather
than showing a confident zero". `GET /api/usage/warnings` and its dismiss route exist. No component
calls any of them (grep for `/api/usage` in `apps/web/src` finds only the routes themselves). So the
owner cannot see how many AI requests or automation runs the month has used, and the approaching-limit
warnings have nowhere to appear. Two more orphan routes in the same area:
`/api/plans/downgrade-preview` (no consumer) and `/api/plans/limits/history` (no consumer).
`PlanLimitsPanel.tsx` in `/workspace-admin` shows the limit table and the over-limit areas, but not
the meters, and it is an admin panel, not the place a person looks for "how much have I used".

**What to change.**

- Build the usage section on `/billing` (it is the money screen and it already shows plan and seats
  from `/api/billing/summary`): one row per meter with used, limit, state and reset date, sorted the
  way the route sorts (near and over first), with "not measured" as its own state.
- Wire the warnings into the same section and the dismiss route to a real button, so a dismissed
  warning stays dismissed for its window.
- Wire `downgrade-preview` into `PlanLimitsPanel` as the sheet an owner sees before choosing a lower
  plan, and `limits/history` as the history the panel already has a place for.
- Handle `plan.limit.exceeded` (403) as a first-class state in the screens that can hit it. Today the
  refusal from `assertAIRequestAllowed` (`apps/web/src/server/ai-metering.ts`) reaches the client as a
  generic failure. The screen should say the month's AI requests are used up, name the reset date,
  and offer the usage section.

**Done when.** `/billing` shows every meter with its limit and reset; an over-limit AI request shows
a named state with the reset date rather than a generic error; the downgrade sheet and the limits
history are reachable from the admin panel.

**Verify.** Route test for the usage section's data shape (the route already has
`apps/web/tests/plans-usage-api.test.ts`); DOM tests for the three states (measured, not measured,
over); a shot of `/billing` with a meter near its limit, light and dark.

**Depends on.** A1 and A3 for the automation meter to have anything true to show.

**Size.** One PR for the usage section, one for the orphan plan routes.

**Risk.** A usage number that disagrees with what the limit actually enforces is worse than no
number. Read the meter and the enforcement from the same source (`readMeter` and the resolved
entitlements), never from a cached panel value.

**One correction to the wiring backlog.** Its line 16 says `plans/enforce.ts` is still unreachable and
`checkHostedWrite` "has no caller outside `packages/core/tests/plans-usage.test.ts`". That is no
longer true: `apps/web/src/server/ai-metering.ts` imports `checkHostedWrite` and calls it on every
metered AI request. Whoever owns that file should correct the line rather than have the next reader
"fix" a working call.

---


