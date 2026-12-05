# 07.22 Design marketplace: publisher support and disputes

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/plugin.ts`, `plugin-loader.ts` and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise.

### MKT-2100 A support channel that names its owner

- **Parent / sub-features:** child of MKT-200, children MKT-2100.1 (routing), MKT-2100.2 (expectations), MKT-2100.3 (limits)
- **What it does:** Every published item states who supports it and where, so a user with a problem knows whether to ask the publisher or the marketplace team before they start.
- **Rules and edge cases:**
  - 1. Each listing carries a support owner field: publisher, or marketplace team, never both.
  - 2. A publisher item must supply a support contact at submission; the review blocks publication without one.
  - 3. A marketplace owned item names the marketplace team and shows no publisher contact.
  - 4. The listing shows the contact as a link or address, exactly as the publisher supplied it, with no rewriting.
  - 5. The support field states a response expectation in plain words when the publisher gives one; the marketplace makes no promise on the publisher's behalf.
  - 6. Changing the support contact requires a new review, because users rely on the listed route.
  - 7. A contact that bounces twice in 30 days flags the item for the publisher to fix and is shown to users as unverified until fixed.
- **Data:** support owner, contact, response note, bounce count.
- **API and events:** none.
- **UI:** a support section on the listing page.
- **Repo placement:** marketplace item model, listing page.
- **Dependencies:** MKT-200.
- **Acceptance:**
  - [ ] Support owner required.
  - [ ] Contact required for publisher items.
  - [ ] Contact change re-reviewed.
  - [ ] Bounce flag shown.
- **Test plan:** unit (submission validation), manual script (submit without a contact).
- **Sources:** our design.
- **Baseline:** `[ ]` the plugin model has no support field.
- **Arabic and RTL:** The support section is translated; a supplied address keeps its own direction.

### MKT-2101 Reporting a broken item

- **Parent / sub-features:** child of MKT-2100, children MKT-2101.1 (report), MKT-2101.2 (triage), MKT-2101.3 (feedback)
- **What it does:** Lets a user report an item that is broken, unsafe or misdescribed in two clicks, and tells them what happened to the report.
- **Rules and edge cases:**
  - 1. Report reasons are a fixed short list: does not load, looks wrong, missing content, unsafe or offensive, other.
  - 2. A report needs no free text; text is optional and capped at 500 characters.
  - 3. The report goes to the support owner and a copy to the marketplace queue only for safety reasons.
  - 4. A user sees the report status in their own list: received, forwarded, resolved, closed.
  - 5. Reports are deduplicated per user per item per day, so a frustrated user cannot flood a publisher.
  - 6. A report never changes the reporter's rating or review of the item, and the publisher is not told who reported.
  - 7. When an item is withdrawn while a report is open, the reporter is told the item was withdrawn, without the reason.
- **Data:** report record with reason, status, timestamps.
- **API and events:** report submission, status change.
- **UI:** report action on the listing and in the installed item's menu.
- **Repo placement:** marketplace reports, item menu.
- **Dependencies:** MKT-200, MKT-300.
- **Acceptance:**
  - [ ] Fixed reason list.
  - [ ] Status visible to the reporter.
  - [ ] Deduplicated per day.
  - [ ] Reporter identity hidden from the publisher.
- **Test plan:** integration (submit and follow status), unit (deduplication).
- **Sources:** our design.
- **Baseline:** `[ ]` no report path.
- **Arabic and RTL:** Reasons translated; free text follows its own direction.

### MKT-2102 Disputes about ownership and copying

- **Parent / sub-features:** child of MKT-2100, children MKT-2102.1 (claim), MKT-2102.2 (hold), MKT-2102.3 (outcome)
- **What it does:** Gives a publisher a route to claim that another listing copies their work, with a hold on the disputed listing while it is checked.
- **Rules and edge cases:**
  - 1. A claim can be filed by the publisher of an item or by the marketplace team, and must name the item claimed and the item it is said to copy.
  - 2. A filed claim puts the accused listing on hold: it stays visible with a note, but new installs are paused.
  - 3. The accused publisher is told a claim exists and what it is about, without the claimant's identity unless the claimant agrees.
  - 4. Both sides can add evidence for 14 days; the hold stays through that window.
  - 5. Outcomes are: no action, listing corrected, listing withdrawn, or escalated to a person. Each outcome is written on both items' history.
  - 6. A repeated upheld claim against the same publisher is recorded and counts toward the publisher standing rules (MKT-200).
  - 7. A claim never deletes anything on its own; removal is a separate, recorded action.
- **Data:** claim record, hold state, evidence attachments, outcome.
- **API and events:** claim lifecycle events.
- **UI:** a claim form for publishers, a hold note on the listing.
- **Repo placement:** marketplace claims, moderation queue.
- **Dependencies:** MKT-2101, MKT-1200.
- **Acceptance:**
  - [ ] Claim pauses new installs only.
  - [ ] Accused publisher notified.
  - [ ] Four outcomes recorded on both items.
  - [ ] Claim never deletes.
- **Test plan:** integration (file a claim and observe the hold), permission test (claimant identity hidden).
- **Sources:** our design.
- **Baseline:** `[ ]` no claims path.
- **Arabic and RTL:** The hold note and claim form are translated; evidence files are untouched.

### MKT-2103 Publisher replies to user reports

- **Parent / sub-features:** child of MKT-2100, children MKT-2103.1 (reply), MKT-2103.2 (no contact), MKT-2103.3 (limits)
- **What it does:** Lets a publisher answer a report in the marketplace so the user hears back without either side getting the other's contact details.
- **Rules and edge cases:**
  - 1. A publisher can reply once per report, with text and an optional link to a fix note on the listing.
  - 2. The reply is relayed to the reporter inside the app; no email addresses are exchanged either way.
  - 3. The reporter can mark the reply helpful or not, and that signal is the only thing the publisher sees.
  - 4. A publisher cannot message a reporter again on the same report after replying, so the channel cannot become a conversation.
  - 5. A reply is capped at 500 characters and passes the same prohibited content check as listing text.
  - 6. Relayed replies are not shown publicly on the listing.
  - 7. A publisher who never replies within 30 days is shown to the reporter as unresponsive on that report, not as a standing rating.
- **Data:** reply record, helpfulness signal.
- **API and events:** reply relayed.
- **UI:** a reply box in the publisher's report view, a relayed message for the reporter.
- **Repo placement:** marketplace reports, publisher console.
- **Dependencies:** MKT-2101.
- **Acceptance:**
  - [ ] One reply per report.
  - [ ] No contact exchange.
  - [ ] Only a helpfulness signal returns.
  - [ ] Prohibited content check applied.
- **Test plan:** integration (reply and read relay), unit (second reply refused).
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher reply path.
- **Arabic and RTL:** Reply text and relayed message translated; user text follows its own direction.

### MKT-2104 Publisher support load and quiet periods

- **Parent / sub-features:** child of MKT-2100, children MKT-2104.1 (pause), MKT-2104.2 (display), MKT-2104.3 (limits)
- **What it does:** Lets a publisher declare a quiet period so users are not surprised by slow replies, and pauses the unresponsive flag while it lasts.
- **Rules and edge cases:**
  - 1. A publisher can set a quiet period of up to 60 days with a short public reason from a fixed list: holiday, maintenance, unavailable.
  - 2. During a quiet period the listing shows the reason and the end date instead of a response expectation.
  - 3. The unresponsive flag (MKT-2103 rule 7) is suspended for the period and resumes after it ends.
  - 4. A quiet period does not pause installs, updates or the listing itself.
  - 5. Reports filed during a quiet period still reach the publisher and the safety queue.
  - 6. Setting a quiet period longer than 60 days requires the item to be marked as looking for a new maintainer instead.
  - 7. The marketplace team can end a quiet period early only when the publisher asks or the item is withdrawn.
- **Data:** quiet period start, end, reason.
- **API and events:** quiet period set and cleared.
- **UI:** a quiet period control in the publisher console, a note on the listing.
- **Repo placement:** publisher console, listing page.
- **Dependencies:** MKT-2100, MKT-2103.
- **Acceptance:**
  - [ ] Capped at 60 days.
  - [ ] Shown on the listing with end date.
  - [ ] Suspends the unresponsive flag only.
  - [ ] Reports still delivered.
- **Test plan:** unit (duration cap), UI (listing note), time travel test (flag resumes).
- **Sources:** our design.
- **Baseline:** `[ ]` no quiet period.
- **Arabic and RTL:** Reason labels and the note are translated; dates use locale format.

### MKT-2105 Support history on the item

- **Parent / sub-features:** child of MKT-2100, children MKT-2105.1 (record), MKT-2105.2 (visibility), MKT-2105.3 (retention)
- **What it does:** Keeps a plain record of an item's support events so a user can judge an item by how it has been handled, without a star rating.
- **Rules and edge cases:**
  - 1. The record lists: reports received in the last 90 days, reports answered, claims upheld, quiet periods, and withdrawals.
  - 2. Counts are shown, never individual reports, and never reporter identities.
  - 3. A new item with no history shows "new" rather than a row of zeros that looks like a bad record.
  - 4. The record is visible on the listing to everyone who can see the item.
  - 5. Records older than 90 days roll into a single "earlier history" count.
  - 6. A publisher cannot edit or hide the record; only a claim outcome can change it, and that is recorded with its reason.
  - 7. The record is not a score and is never sorted or ranked against other items.
- **Data:** support event counters per item.
- **API and events:** none.
- **UI:** a compact support row on the listing.
- **Repo placement:** listing page, marketplace counters.
- **Dependencies:** MKT-2101, MKT-2102.
- **Acceptance:**
  - [ ] Counts only, no identities.
  - [ ] New items show new.
  - [ ] Not editable by the publisher.
  - [ ] Never used for ranking.
- **Test plan:** unit (counter rollup), UI (new item state), review (no ranking use).
- **Sources:** our design.
- **Baseline:** `[ ]` no support history.
- **Arabic and RTL:** The row is mirrored; counts use locale digits (DSG-1703).

### MKT-2106 Escalation to the marketplace team

- **Parent / sub-features:** child of MKT-2100, children MKT-2106.1 (triggers), MKT-2106.2 (handoff), MKT-2106.3 (reply)
- **What it does:** Defines the small set of cases the marketplace team takes over from the publisher, and what the user is told when that happens.
- **Rules and edge cases:**
  - 1. The team takes over when a report names safety, when a publisher account is gone, when a claim is escalated, or when an item is withdrawn while reports are open.
  - 2. On takeover the listing shows the marketplace team as the support owner, and the publisher contact is hidden rather than shown as dead.
  - 3. The team's reply to the user comes through the same relay as a publisher reply, so the user's experience does not change shape.
  - 4. Takeover is recorded on the item's support history with a date.
  - 5. A takeover ends when the publisher resolves the open reports or the item is withdrawn.
  - 6. Safety reports are never relayed to a publisher, only handled by the team (MKT-2101 rule 3).
  - 7. The team cannot edit the item's content during a takeover; it can only respond and, separately, withdraw.
- **Data:** takeover state, reason, dates.
- **API and events:** takeover event.
- **UI:** support owner change on the listing.
- **Repo placement:** moderation queue, listing page.
- **Dependencies:** MKT-2100, MKT-2101, MKT-2102.
- **Acceptance:**
  - [ ] Four takeover triggers.
  - [ ] Owner shown as the team.
  - [ ] Same relay shape for replies.
  - [ ] No content edits during takeover.
- **Test plan:** integration (simulate a gone publisher), permission test (safety report never relayed).
- **Sources:** our design.
- **Baseline:** `[ ]` no takeover state.
- **Arabic and RTL:** Takeover note translated; dates locale formatted.
