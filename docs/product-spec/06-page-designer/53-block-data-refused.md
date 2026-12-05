# 06.53 Page designer: when a block is refused its data

Repo checked at commit 19e12154. Template: `../00-entry-template.md`. Baseline read from the block binding and source access code plus `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise. Validation failures are DSG-3700s and an empty source is DSG-3802; this covers a refusal.

### DSG-5300 A block that asks for data it cannot have

- **Parent / sub-features:** child of DSG-3800, children DSG-5300.1 (refusal), DSG-5300.2 (message), DSG-5300.3 (limits)
- **What it does:** Handles the case where a block's declared read was not granted, so the block shows why rather than an empty figure.
- **Rules and edge cases:**
  - 1. A block whose read is refused shows a plain refused frame naming the source it wanted, not an empty state and not a zero.
  - 2. The frame offers two actions: choose another source field, or remove the binding.
  - 3. The refusal never reveals any data from the refused source, including a count or a field name list.
  - 4. A refused block cannot be bound to another field in the same source until the refusal is resolved.
  - 5. The page still saves, shares and exports, with the refused block drawn as refused in each case.
  - 6. A refusal is recorded once in the designer's failure list (DSG-4600) and never on every render.
  - 7. A test asserts a refused block renders no value from the source.
- **Data:** refusal state per block.
- **API and events:** none.
- **UI:** a refused frame with two actions.
- **Repo placement:** block binding, block rendering.
- **Dependencies:** DSG-3800.
- **Acceptance:**
  - [ ] Refused frame, not empty or zero.
  - [ ] Two actions.
  - [ ] No source data revealed.
  - [ ] Page still saves and shares.
- **Test plan:** unit (no value leak), integration (refused block on a shared page).
- **Sources:** our design.
- **Baseline:** `[ ]` no refusal state.
- **Arabic and RTL:** The frame text is translated; the frame mirrors.

### DSG-5301 Telling the designer which source was refused

- **Parent / sub-features:** child of DSG-5300, children DSG-5301.1 (wording), DSG-5301.2 (who refused), DSG-5301.3 (limits)
- **What it does:** Says which source was refused and by whom, since a refusal can come from the user, from an item's declaration or from the account.
- **Rules and edge cases:**
  - 1. The message names the source, in the app's own words for it, and one of three reasons: the user turned it off, the block's item did not declare it, or the account does not have it.
  - 2. The message never names a person or an account identifier.
  - 3. For a user turned off source, the message offers to open the setting that controls it, in one action.
  - 4. For an undeclared read, the message names the item and the rule (MKT-4201 is the marketplace side), and offers to remove the binding.
  - 5. For a source the account does not have, the message says the block cannot read it and offers no setting, since there is nothing to turn on.
  - 6. The three reasons are distinguished in the copy, not only by a code.
  - 7. A test asserts each reason renders its own message.
- **Data:** refusal reason.
- **API and events:** none.
- **UI:** a reason specific message.
- **Repo placement:** block binding, strings.
- **Dependencies:** DSG-5300.
- **Acceptance:**
  - [ ] Three distinct reasons.
  - [ ] No person or account named.
  - [ ] One action per reason where one exists.
  - [ ] Copy distinguishes reasons, not codes.
- **Test plan:** unit (three messages), integration (turn a source off and open a page).
- **Sources:** our design.
- **Baseline:** `[ ]` no reason detail.
- **Arabic and RTL:** Messages are written per language.

### DSG-5302 A refusal that arrives while a page is open

- **Parent / sub-features:** child of DSG-5300, children DSG-5302.1 (live refusal), DSG-5302.2 (recovery), DSG-5302.3 (limits)
- **What it does:** Handles a source being turned off while a page that reads it is open, without leaving a stale figure on screen.
- **Rules and edge cases:**
  - 1. When a source is turned off, every block reading it switches to the refused frame at its next refresh (DSG-3803 rule 1), not at a timer.
  - 2. A value already on screen is replaced by the refused frame, never left in place.
  - 3. Turning the source back on restores the blocks at the next refresh, with no further action from the designer.
  - 4. A refusal never interrupts an edit in progress, and the designer can finish typing before the frame changes.
  - 5. A shared page whose source is turned off shows the refused frame to a guest as well, since the values are gone.
  - 6. No copy says a shared page keeps showing the last values.
  - 7. A test asserts a stale value is replaced within one refresh.
- **Data:** source access state.
- **API and events:** none.
- **UI:** the refused frame replacing values.
- **Repo placement:** block binding, sharing.
- **Dependencies:** DSG-5300, DSG-3803.
- **Acceptance:**
  - [ ] Switch on the next refresh.
  - [ ] Stale values replaced.
  - [ ] Restores when the source is back on.
  - [ ] Guests see the refusal too.
- **Test plan:** integration (turn a source off with a page open), unit (no stale value).
- **Sources:** our design.
- **Baseline:** `[ ]` no live refusal handling.
- **Arabic and RTL:** Not applicable beyond the frame text.

### DSG-5303 A refusal in an export

- **Parent / sub-features:** child of DSG-5300, children DSG-5303.1 (export), DSG-5303.2 (report), DSG-5303.3 (limits)
- **What it does:** Decides what an exported page contains for a refused block, since a file cannot show a refusal state that depends on access.
- **Rules and edge cases:**
  - 1. A refused block is exported as a plain empty frame with the block's name, and the export report names it (DSG-4501).
  - 2. The export never writes a last known value for a refused block.
  - 3. The report states how many refused blocks the page had, and names up to ten.
  - 4. The user is told before the export finishes, so they can cancel and fix the binding.
  - 5. A re-imported page has the refused block as an unbound block with no value, and says so on the block.
  - 6. No copy says an export captures the page exactly when a refused block is present.
  - 7. A test asserts an exported refused block contains no value.
- **Data:** export report.
- **API and events:** none.
- **UI:** the export report.
- **Repo placement:** export.
- **Dependencies:** DSG-5300, DSG-4501.
- **Acceptance:**
  - [ ] Empty frame with the block name.
  - [ ] No last known value.
  - [ ] Report names refused blocks.
  - [ ] Re-import is unbound.
- **Test plan:** unit (export payload), integration (export with a refused block).
- **Sources:** our design.
- **Baseline:** `[ ]` no export rule.
- **Arabic and RTL:** The report follows the page's direction.

### DSG-5304 What a refusal does not mean

- **Parent / sub-features:** child of DSG-5300, children DSG-5304.1 (no fault), DSG-5304.2 (wording), DSG-5304.3 (limits)
- **What it does:** Keeps the refusal from reading as an error the designer caused, since it often comes from a setting elsewhere.
- **Rules and edge cases:**
  - 1. No copy calls a refusal an error, a failure or a problem with the page.
  - 2. The copy states what is refused and what can be done, in that order, and stops there.
  - 3. No copy suggests the designer broke something or should undo a change.
  - 4. No copy promises that turning a source on will restore every block, since a binding may also be stale (DSG-3801 rule 5).
  - 5. The refusal is not reported to the app's diagnostics as a defect, only recorded as a designer failure (DSG-4600).
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no refusal string contains the word error.
- **Data:** message copy.
- **API and events:** none.
- **UI:** the refusal frame copy.
- **Repo placement:** strings.
- **Dependencies:** DSG-5300.
- **Acceptance:**
  - [ ] Not called an error or failure.
  - [ ] What is refused, then what to do.
  - [ ] No blame.
  - [ ] Not sent as a defect.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no copy rules.
- **Arabic and RTL:** Copy is written per language.
