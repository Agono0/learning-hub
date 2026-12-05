# 07.46 Design marketplace: limits on what a publisher can list

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 004f0399. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/plugin.ts`, `apps/web/src/lib/plugins.ts` and the submission code. Everything below is our design unless a Sources line says otherwise. The review process is MKT-3100s; this covers counts and sizes a publisher works within.

### MKT-4500 How many items a publisher can list

- **Parent / sub-features:** child of MKT-2900, children MKT-4500.1 (limit), MKT-4500.2 (message), MKT-4500.3 (limits)
- **What it does:** Caps the number of live items per publisher, so review capacity and catalogue size stay predictable.
- **Rules and edge cases:**
  - 1. A publisher holds at most 25 live items, counted across all four kinds (MKT-4200).
  - 2. Drafts and items in review count toward the limit, since they are on their way to being live.
  - 3. A withdrawn item stops counting immediately, and a rejected item stops counting when it returns to draft.
  - 4. Submitting item 26 is refused with one line naming the limit and the current count.
  - 5. The console shows the count beside the item list, broken into live, in review and draft.
  - 6. The limit is per account and cannot be raised by publishing under a second account, which is a rule break (MKT-3302).
  - 7. A test asserts the count arithmetic across the three parts.
- **Data:** item counts per publisher.
- **API and events:** none.
- **UI:** a count line in the console.
- **Repo placement:** publisher console, submission.
- **Dependencies:** MKT-2900, MKT-4200.
- **Acceptance:**
  - [ ] 25 items, all kinds.
  - [ ] Drafts and in review count.
  - [ ] Withdrawn stops counting.
  - [ ] Count broken into three parts.
- **Test plan:** unit (count arithmetic), integration (submit at the limit).
- **Sources:** our design.
- **Baseline:** `[ ]` no item count limit.
- **Arabic and RTL:** Counts use locale digits.

### MKT-4501 How large one item can be

- **Parent / sub-features:** child of MKT-4500, children MKT-4501.1 (sizes), MKT-4501.2 (refusal), MKT-4501.3 (limits)
- **What it does:** Sets the size ceilings per kind, so a download stays reasonable on a phone.
- **Rules and edge cases:**
  - 1. The ceilings are: a block 2 MB, a page template 2 MB, a scene 8 MB and a sound pack 8 MB, the number the import path enforces (`PACK_MAX_BYTES`, AMB-1904 rule 1), since a ceiling above the gate that admits a pack would approve packs that can never install. The ambient side is AMB-3700 rule 3, which states the same numbers: a sound pack 8 MB and a scene pack's assets 8 MB.
  - 2. An upload that would cross the ceiling is refused before it starts, with the ceiling and the current total named.
  - 3. The total counts every file the item ships, including artwork and the description's images if any.
  - 4. A version may not raise an item above its kind's ceiling, even if the previous version was under it.
  - 5. The console shows the current size against the ceiling for each item.
  - 6. The ceilings are fixed numbers with no adjective attached, and no copy calls them generous.
  - 7. A test asserts a submission over the ceiling is refused before upload.
- **Data:** item sizes.
- **API and events:** none.
- **UI:** a size line per item in the console.
- **Repo placement:** submission, publisher console.
- **Dependencies:** MKT-4500.
- **Acceptance:**
  - [ ] Four ceilings, one per kind.
  - [ ] Refused before upload.
  - [ ] Total counts every shipped file.
  - [ ] No version raises the ceiling.
- **Test plan:** unit (size sum), integration (refused upload).
- **Sources:** our design.
- **Baseline:** `[ ]` no size ceilings.
- **Arabic and RTL:** Sizes use locale digits and one decimal place.

### MKT-4502 How many versions are kept

- **Parent / sub-features:** child of MKT-4500, children MKT-4502.1 (kept), MKT-4502.2 (reader effect), MKT-4502.3 (limits)
- **What it does:** Decides how many past versions stay available, so the change history does not imply more than exists.
- **Rules and edge cases:**
  - 1. Every published version is kept for 12 months, and older ones are removed from the marketplace.
  - 2. A reader's installed copy keeps working after its version is removed, since the files are local (AMB-3803).
  - 3. The change history shows a removed version's note and date, marked as no longer available to install.
  - 4. No version is removed while it is the newest published version.
  - 5. A version withdrawn for a safety reason is removed from install immediately and kept in the history marked as withdrawn (MKT-3102).
  - 6. The console shows which versions are still installable, so a publisher can see the window.
  - 7. A test asserts an installed copy loads after its version is removed.
- **Data:** version retention.
- **API and events:** none.
- **UI:** a version list with availability markers.
- **Repo placement:** publisher console, marketplace pages.
- **Dependencies:** MKT-4500, MKT-4001.
- **Acceptance:**
  - [ ] 12 month retention.
  - [ ] Installed copies keep working.
  - [ ] History marks removed versions.
  - [ ] Newest never removed.
- **Test plan:** time travel test (past 12 months), unit (newest guard).
- **Sources:** our design.
- **Baseline:** `[ ]` no version retention rule.
- **Arabic and RTL:** Dates use locale formats.

### MKT-4503 A second account to get around a limit

- **Parent / sub-features:** child of MKT-4500, children MKT-4503.1 (rule), MKT-4503.2 (detection), MKT-4503.3 (limits)
- **What it does:** Treats publishing under a second account to exceed a limit as a rule break, and says so before anyone does it.
- **Rules and edge cases:**
  - 1. The agreement states that a publisher may not use a second account to exceed an item, size or rate limit (MKT-3300).
  - 2. Detection is limited to the obvious case: identical items published under two accounts, found by an automated check and confirmed by a reviewer.
  - 3. The consequence is a correction request first, then the enforcement ladder (MKT-3302).
  - 4. No detection is inferred from a shared device, a shared network or a similar display name.
  - 5. A publisher is never asked to prove they are one person.
  - 6. The rule is stated in the console beside the count line, in one sentence.
  - 7. A test asserts identical items across two accounts raise one finding, not a block.
- **Data:** duplicate item findings.
- **API and events:** none.
- **UI:** one sentence beside the count line.
- **Repo placement:** moderation, strings.
- **Dependencies:** MKT-4500, MKT-3302.
- **Acceptance:**
  - [ ] Rule stated in the agreement.
  - [ ] Only identical items flagged.
  - [ ] Correction request first.
  - [ ] No identity proof asked.
- **Test plan:** unit (finding on duplicates), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule.
- **Arabic and RTL:** The sentence is translated.

### MKT-4504 What happens at the limit

- **Parent / sub-features:** child of MKT-4500, children MKT-4504.1 (state), MKT-4504.2 (actions), MKT-4504.3 (limits)
- **What it does:** Keeps a publisher working at the limit, since only a new submission is blocked.
- **Rules and edge cases:**
  - 1. At the limit, existing items can be edited, updated and withdrawn normally.
  - 2. The new item action stays visible and explains the limit when used.
  - 3. The refusal offers one action: open the item list to withdraw something.
  - 4. Nothing is withdrawn or removed automatically to make room.
  - 5. Review continues normally for items already in the queue.
  - 6. The limit is stated once in the console and not repeated as a banner.
  - 7. A test asserts an update to an existing item works at the limit.
- **Data:** limit state.
- **API and events:** none.
- **UI:** a refusal with one action.
- **Repo placement:** publisher console.
- **Dependencies:** MKT-4500.
- **Acceptance:**
  - [ ] Editing and updating work.
  - [ ] New item visible, explains the limit.
  - [ ] One action to the item list.
  - [ ] Nothing auto withdrawn.
- **Test plan:** integration (at limit fixture), unit (no auto path).
- **Sources:** our design.
- **Baseline:** `[ ]` no limit state handling.
- **Arabic and RTL:** The refusal is translated.

### MKT-4505 What the limits do not promise

- **Parent / sub-features:** child of MKT-4500, children MKT-4505.1 (no expansion), MKT-4505.2 (wording), MKT-4505.3 (limits)
- **What it does:** Keeps the publisher limits from reading as negotiable or temporary.
- **Rules and edge cases:**
  - 1. No copy says the limits are temporary, generous, flexible or likely to grow.
  - 2. No copy offers a route to request more space or more items.
  - 3. The limits are stated as numbers with no adjective.
  - 4. No copy compares them to another marketplace's limits.
  - 5. No copy promises priority review for a publisher near a limit.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no console string contains an adjective about the limits.
- **Data:** statement text.
- **API and events:** none.
- **UI:** the console count lines.
- **Repo placement:** strings.
- **Dependencies:** MKT-4500.
- **Acceptance:**
  - [ ] No temporary or flexible wording.
  - [ ] No request route.
  - [ ] Numbers only.
  - [ ] No priority review promise.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Numbers use locale digits.
