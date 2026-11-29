# 14.124 When a rule meets history

Header: repo read at branch head `510ab6d8` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the activation seam: what a new or re-enabled automation does about responses that already exist. The engine is `05-automation-engine.md` (AUE-001's family); the missed-triggers-while-broken stance is `108-a-failing-automation-tells-its-owner.md` (AFN-001), whose "missed is missed" rule this file extends to before the rule existed.

Read in the tree before writing:

- AFN-001 (missed triggers are shown, never replayed automatically)

### ARH-001 A rule fires from the moment it is enabled, and the past is untouched unless the owner asks

- **Parent / sub-features:** AUE-001's family.
- **What it does:** Enabling a rule arms it for future triggers only; responses already in the form do not fire it, and the enable screen offers an explicit one-time backfill run for the ones that match.
- **Rules and edge cases:**
  - 1. The default is forward-only: a rule enabled at 3 PM does not mail a hundred respondents at 3:01 PM about answers from last month, because the respondent experience of a bulk surprise is the owner's to choose, not the engine's to inflict (Airtable's documented seam: existing records never trigger; adopted here as ours).
  - 2. The backfill is one deliberate act: the enable screen states how many existing responses match now, and the owner confirms, because a count-first confirm is the only honest way to send volume (CBR-003's discipline).
  - 3. The backfill run is one run per matching response under AUE-004's idempotency keys, so a retry or a re-click never doubles a send, and the run history names it as a backfill, because a hundred sends that read as live triggers falsify the log.
  - 4. The backfill respects the rule's own quotas (AUE-009): a backfill that would spend more than the period allows runs what it can and says what remains, never borrowing from next period silently.
  - 5. Time-triggered rules (AUE-002.2) have no backfill: their first fire is their first scheduled moment, stated so nobody waits for a retroactive schedule that cannot exist.
  - 6. A re-enabled rule after a pause follows AFN-001's rule (missed is missed); the backfill offer appears only at first enable and at re-enable after the owner changed the rule's condition, because an unchanged rule re-offering backfill on every toggle is a nag that trains clicking without reading.
  - 7. A test covers forward-only default, the counted backfill, idempotent retry and the quota cut.
- **Data:** none; the backfill is ordinary runs under a stated flag in the run record.
- **API and events:** `POST /api/automations/:id/backfill` (`new`); event `automation.backfilled` with the matched count.
- **UI:** the enable screen's match count and the backfill confirm.
- **Repo placement:** the enable flow (`apps/web`, `edit`), the backfill runner beside the engine's runner (`packages/core/src/`, `new`).
- **Dependencies:** AUE-002; AUE-004; AUE-009; AFN-001.
- **Acceptance:**
  - [ ] Enabling never fires on history by default; the backfill is counted, confirmed, idempotent and quota-bound.
- **Test plan:** the four cases.
- **Sources:** `../research/airtable-inventory-01-views-automations-interfaces.md` section 2 (existing records never trigger; re-entry re-triggers) and our design.
- **Baseline:** [ ] the seam is unstated; the engine has no backfill path.
- **Arabic and RTL:** the confirm and run-history labels localize.

### ARH-002 The backfill tells the owner what each send will say before it says it

- **Parent / sub-features:** ARH-001.
- **What it does:** For rules whose actions produce messages (email, webhook), the backfill confirm shows one rendered sample - the actual first message as it will arrive - because a count alone does not tell the owner what a hundred people are about to read.
- **Rules and edge cases:**
  - 1. The sample renders from the oldest matching response, named as such, because the sample is evidence, not decoration, and the oldest is where stale-template surprises live.
  - 2. The sample is the dry run's rendering (AUE-007) reused, never a second renderer, because two renderers that disagree are a lie generator.
  - 3. A test covers the sample matching the actual first send byte for byte.
- **Data:** none.
- **API and events:** none.
- **UI:** the sample panel in the backfill confirm.
- **Repo placement:** with ARH-001; the rendering call is AUE-007's.
- **Dependencies:** ARH-001; AUE-007.
- **Acceptance:**
  - [ ] The shown sample is what the first send delivers.
- **Test plan:** the byte-identical test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the sample renders in the message's own direction.
