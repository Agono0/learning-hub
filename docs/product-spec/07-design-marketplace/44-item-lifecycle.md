# 07.44 Design marketplace: an item's states from draft to withdrawn

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/plugin.ts`, `apps/web/src/lib/plugins.ts` and the publisher console code. Everything below is our design unless a Sources line says otherwise. The review queue itself is MKT-3100s; this covers the states an item passes through.

### MKT-4300 The six states of an item

- **Parent / sub-features:** child of MKT-2900, children MKT-4300.1 (states), MKT-4300.2 (transitions), MKT-4300.3 (limits)
- **What it does:** Names every state an item can be in and who can move it, so a publisher always knows where their item stands.
- **Rules and edge cases:**
  - 1. The states are: draft, in review, published, paused, withdrawn, and rejected.
  - 2. A publisher moves draft to in review, and published to withdrawn. Review moves in review to published or rejected. Moderation moves published to paused (MKT-3302).
  - 3. A rejected item returns to draft when the publisher fixes it, and the rejection record stays.
  - 4. A paused item returns to published when the fix is confirmed, or to withdrawn if the publisher gives up.
  - 5. Every state change is recorded with the time, the actor's role and the reason where there is one.
  - 6. No state is skipped, and no item can jump from draft to published.
  - 7. A test asserts every transition in the state machine is allowed or refused as listed.
- **Data:** item state and transition log.
- **API and events:** state change events.
- **UI:** a state label on the item in the console.
- **Repo placement:** publisher console, moderation.
- **Dependencies:** MKT-2900, MKT-3100.
- **Acceptance:**
  - [ ] Six states.
  - [ ] Named actors per transition.
  - [ ] No skipped states.
  - [ ] Every change recorded with role and reason.
- **Test plan:** unit (state machine), integration (each transition).
- **Sources:** our design.
- **Baseline:** `[ ]` no item states.
- **Arabic and RTL:** State labels are translated consistently in console and marketplace.

### MKT-4301 What a user sees in each state

- **Parent / sub-features:** child of MKT-4300, children MKT-4301.1 (visible), MKT-4301.2 (hidden), MKT-4301.3 (limits)
- **What it does:** Decides which states a reader can see, so a draft is never accidentally discoverable.
- **Rules and edge cases:**
  - 1. Only published items appear in lists and search. Paused items stay listed and cannot be installed (MKT-3302 rule 4).
  - 2. Draft, in review and rejected items are invisible to readers, including by direct link.
  - 3. A withdrawn item is not listed and its page shows the withdrawal reason (MKT-3502).
  - 4. A paused item's page states it is paused and why, in one line, and keeps its change history visible.
  - 5. Installed copies keep working in every state except a safety withdrawal (MKT-3102 rule 5).
  - 6. No state shows a count of how many people have it installed.
  - 7. A test asserts a draft and an in review item are unreachable by link.
- **Data:** visibility per state.
- **API and events:** none.
- **UI:** state lines on the item page.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-4300.
- **Acceptance:**
  - [ ] Only published listed, paused listed but not installable.
  - [ ] Draft, in review and rejected unreachable.
  - [ ] Withdrawn shows the reason.
  - [ ] No install counts anywhere.
- **Test plan:** integration (each state by link), unit (list query).
- **Sources:** our design.
- **Baseline:** `[ ]` no state visibility rules.
- **Arabic and RTL:** State lines are translated.

### MKT-4302 A publisher's own view of an item

- **Parent / sub-features:** child of MKT-4300, children MKT-4302.1 (console), MKT-4302.2 (actions), MKT-4302.3 (limits)
- **What it does:** Shows a publisher their item's state, what happens next and the one action available, without a dashboard of metrics.
- **Rules and edge cases:**
  - 1. The console row shows the state, the last change and the next step in one line.
  - 2. The available actions are the ones the state machine allows, and nothing else is shown.
  - 3. There are no install counts, no view counts and no ranking position anywhere in the console.
  - 4. The console shows the review position only as a queue position number, not an estimate of time.
  - 5. A rejected item shows the fix list (MKT-3104) beside the state.
  - 6. Withdrawing asks once, naming that installed copies keep working.
  - 7. A test asserts the console row has no metric fields.
- **Data:** console row per item.
- **API and events:** none.
- **UI:** a console row with state and next step.
- **Repo placement:** publisher console.
- **Dependencies:** MKT-4300.
- **Acceptance:**
  - [ ] State, last change and next step in one line.
  - [ ] Only allowed actions shown.
  - [ ] No counts or ranking position.
  - [ ] Queue position as a number only.
- **Test plan:** unit (action set per state), integration (withdraw flow).
- **Sources:** our design.
- **Baseline:** `[ ]` no console state view.
- **Arabic and RTL:** The console mirrors; the row text is translated.

### MKT-4303 Going back to draft

- **Parent / sub-features:** child of MKT-4300, children MKT-4303.1 (draft), MKT-4303.2 (effect), MKT-4303.3 (limits)
- **What it does:** Lets a publisher take a published item back to draft without withdrawing it, for a rework that should not be visible yet.
- **Rules and edge cases:**
  - 1. Published can move to draft only when no update is pending, and the item leaves the lists immediately.
  - 2. Installed copies keep working while the item is in draft, since the files are already local.
  - 3. The item's change history and reviews are kept, so returning to draft does not reset anything.
  - 4. Resubmitting from draft enters the queue as a new submission with its own queue position.
  - 5. A publisher cannot move an item to draft while it is paused, since that would clear a moderation step.
  - 6. The action asks once, naming that the item will be unlisted and that installed copies keep working.
  - 7. A test asserts a draft item is unlisted and installed copies still load.
- **Data:** draft state transitions.
- **API and events:** none.
- **UI:** a return to draft action.
- **Repo placement:** publisher console, moderation.
- **Dependencies:** MKT-4300.
- **Acceptance:**
  - [ ] Allowed only with no pending update.
  - [ ] Installed copies keep working.
  - [ ] History kept.
  - [ ] Not allowed while paused.
- **Test plan:** integration (draft and resubmit), unit (refusal while paused).
- **Sources:** our design.
- **Baseline:** `[ ]` no draft return path.
- **Arabic and RTL:** The confirmation is translated.

### MKT-4304 An item whose publisher leaves

- **Parent / sub-features:** child of MKT-4300, children MKT-4304.1 (account deletion), MKT-4304.2 (handover), MKT-4304.3 (limits)
- **What it does:** Decides what happens to published items when the publisher's account is deleted, since installed copies depend on them.
- **Rules and edge cases:**
  - 1. On account deletion, published items move to withdrawn with the reason "publisher account deleted", and installed copies keep working unless a safety case applies.
  - 2. Items in review are deleted with the account, and drafts too.
  - 3. The withdrawal reason is shown on the item page, without a personal name.
  - 4. A handover is possible only before deletion, through the ownership transfer route (MKT-2106), and never after.
  - 5. No copy says the item will be maintained, adopted or kept alive.
  - 6. The change history and reviews of a withdrawn item are kept for two years and then deleted.
  - 7. A test asserts a deleted account leaves no draft or in review item.
- **Data:** account deletion effects.
- **API and events:** none.
- **UI:** a withdrawal reason line.
- **Repo placement:** publisher console, moderation.
- **Dependencies:** MKT-4300, MKT-2106.
- **Acceptance:**
  - [ ] Published items withdrawn with a reason.
  - [ ] Drafts and in review items deleted.
  - [ ] No personal name shown.
  - [ ] Handover only before deletion.
- **Test plan:** integration (delete an account fixture), unit (no orphan drafts).
- **Sources:** our design.
- **Baseline:** `[ ]` no account deletion rules.
- **Arabic and RTL:** The reason line is translated.

### MKT-4305 What the states do not imply

- **Parent / sub-features:** child of MKT-4300, children MKT-4305.1 (no quality), MKT-4305.2 (no ranking), MKT-4305.3 (limits)
- **What it does:** Keeps a state from reading as a quality judgement or a position, so a published item is not presented as a good one.
- **Rules and edge cases:**
  - 1. Published means the item met the rules at review time and nothing more (MKT-3805 rule 3).
  - 2. Paused means a rule question is open, and no copy says the item is bad.
  - 3. Rejected names the rule that was not met, and no copy calls the item poor or unusable.
  - 4. No state affects an item's position in a list, since lists are by date or name (MKT-3601 rule 2).
  - 5. No copy describes a state as a badge, a level or a tier.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no state string contains a quality adjective.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line in the console's help.
- **Repo placement:** strings.
- **Dependencies:** MKT-4300.
- **Acceptance:**
  - [ ] Published is not a quality claim.
  - [ ] Paused and rejected worded neutrally.
  - [ ] No state affects list position.
  - [ ] No badge or tier wording.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
