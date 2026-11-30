# 14.25 A waitlist on a closed form

Header: repo read at branch head `f133ee64` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what happens when a form that closed by count or date still has people arriving: an optional waitlist, what it collects, and how places are offered. Closing a form is `03-form-publishing-and-responses.md` (FRS-008); the closed page is FRS-008's own; spam control is FRS-005.

Read in the tree before writing:

- No response or waitlist table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- FRS-008 owns closing a form by switch, date or count and the closed page a visitor sees; this file owns the optional waitlist that page can offer, and it states that the form stays closed the whole time.
- FRS-005 owns spam and abuse control; a waitlist is an even softer target, and its entries get the same treatment, stated here rather than restated.

### WAI-001 A closed form can offer a waitlist, and the offer states what joining means

- **Parent / sub-features:** root of 14.25. Children WAI-002 (the entries), WAI-003 (offering a place).
- **What it does:** The owner can attach a waitlist to a form's closed page; a visitor who joins leaves a stated minimum of contact detail and is told exactly what will happen.
- **Rules and edge cases:**
  - 1. The waitlist is off by default and on per form; when on, the closed page (FRS-008) offers it in place of silence, and the owner picks which contact fields it asks for, stated per form.
  - 2. The join text says plainly: the form is closed, joining is not a submission, a place is not promised, and the contact detail is used only for the offer, with the retention date stated.
  - 3. Joining asks for no more than the owner configured; the form's own fields are never replayed onto the waitlist, because a visitor on a closed page has not agreed to answer the form.
  - 4. The same spam and abuse rules as submissions (FRS-005) apply, and a join that fails them is refused the same way, with the same stated page.
  - 5. A visitor can join once per stated identity rule the owner picked; a repeat join shows the earlier join's date instead of an error, because "you are already listed" is kinder than "duplicate".
  - 6. A test closes a form and asserts the closed page offers the waitlist with the join text.
  - 7. A test joins twice and asserts the second join shows the earlier date.
  - 8. A test asserts a spam-flagged join is refused like a submission.
- **Data:** `waitlist_entries(id, form_id, contact JSON, joined_at, state)` (`new`), migration number placeholder.
- **API and events:** `POST /api/forms/:id/waitlist` (`new`). Events `form.waitlist.joined`.
- **UI:** the closed page's waitlist block and the owner's setting.
- **Repo placement:** core `packages/core/src/forms/waitlist.ts` (`new`), tests (`new`).
- **Dependencies:** FRS-005, FRS-008.
- **Acceptance:**
  - [ ] Off by default; the closed page offers it when on.
  - [ ] The join text states not-a-submission, no promise, use and retention.
  - [ ] Only the configured contact fields are asked.
  - [ ] Spam rules apply as at submit.
  - [ ] A repeat join shows the earlier date.
- **Test plan:** an offer test; a join-text test; a repeat test; a spam test.
- **Sources:** our design.
- **Baseline:** `[ ]` no waitlist exists.
- **Arabic and RTL:** The block and text are translated; contact fields keep their own direction.

### WAI-002 The owner sees the list, the order is fair, and the data dies on schedule

- **Parent / sub-features:** WAI-001. Children WAI-002.1 (the list), WAI-002.2 (retention).
- **What it does:** The owner sees the waitlist in join order with the count; entries are never reordered silently, and every entry is deleted on a stated schedule.
- **Rules and edge cases:**
  - 1. The list shows entries in join order, oldest first, with the join date; the order is the offer order (WAI-003), and the screen says so, so nobody reads priority into a sortable column.
  - 2. The owner can remove an entry, and the removal is recorded with the actor and time; the removed visitor is not notified, because a waitlist is not a conversation.
  - 3. Entries carry no response data and appear in no response count, export or chart (FAN-001); the waitlist is its own small list with its own count.
  - 4. Every entry is deleted a stated number of days after joining or when the form is deleted, whichever first, and the join text's retention date is the one enforced.
  - 5. The list is not exportable as a contacts file: it exists to offer places, and the screen says so, because a waitlist quietly doubling as a lead harvester is exactly the misuse the retention rule exists against.
  - 6. A test joins entries and asserts the order, the count and the no-response-count rule.
  - 7. A test removes an entry and asserts the record and the no-notification.
  - 8. A test reaches the retention date and asserts deletion.
  - 9. A test looks for a contacts export and asserts none exists.
- **Data:** the entry rows (WAI-001).
- **API and events:** `GET /api/forms/:id/waitlist`, `DELETE /api/forms/:id/waitlist/:id` (`new`). Events `form.waitlist.removed`, `form.waitlist.purged`.
- **UI:** the waitlist screen.
- **Repo placement:** core `packages/core/src/forms/waitlist.ts` (`new`), tests (`new`).
- **Dependencies:** WAI-001, FAN-001, RET-001.
- **Acceptance:**
  - [ ] Join order is the offer order and the screen says so.
  - [ ] Removal is recorded; the visitor is not notified.
  - [ ] Entries touch no response count, export or chart.
  - [ ] Retention is enforced as stated at join.
  - [ ] No contacts export exists, and the screen says so.
- **Test plan:** an order test; a removal test; a retention test; a no-export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no list surface exists.
- **Arabic and RTL:** The list is translated and mirrors; dates use the locale's format.

### WAI-003 Offering a place opens the form for one person, once, with a stated expiry

- **Parent / sub-features:** WAI-001. Children WAI-003.1 (the offer), WAI-003.2 (the accept).
- **What it does:** When a place opens, the owner offers it to entries in order; an offer is a one-person link that expires, and accepting it is an ordinary submission.
- **Rules and edge cases:**
  - 1. The owner offers places one by one or in a stated batch, always in join order, and the screen shows who is next, so skipping someone is a visible, chosen act with the entry marked.
  - 2. The offer goes to the entry's contact detail as a one-person link with a stated expiry; the message says the place is held until the date, and an expired offer returns the place to the pool.
  - 3. The link opens the form for that person only, even while the form stays closed to everyone else; submitting through it is an ordinary submission under every normal rule (FRS-004), with the entry then marked accepted.
  - 4. A declined or expired offer marks the entry and moves on; the entry is never re-offered automatically, and a manual re-offer is a stated action.
  - 5. The count-based close (FRS-008) accounts for outstanding offers: a held place counts against the cap until the offer expires, and the owner sees the held count, so a form cannot oversell.
  - 6. A test offers a place and asserts the link admits one person while the form stays closed to others.
  - 7. A test lets an offer expire and asserts the place returns and the cap releases it.
  - 8. A test skips an entry and asserts the mark is visible.
  - 9. A test asserts the held count shows against the cap.
- **Data:** the entry's offer state (WAI-001).
- **API and events:** `POST /api/forms/:id/waitlist/:id/offer` (`new`). Events `form.waitlist.offered`, `form.waitlist.offer_expired`, `form.waitlist.accepted`.
- **UI:** the offer actions and the held count.
- **Repo placement:** core `packages/core/src/forms/waitlist.ts` (`new`), tests (`new`).
- **Dependencies:** WAI-001, WAI-002, FRS-004, FRS-008, LNK-001.
- **Acceptance:**
  - [ ] Offers follow join order with skips visible.
  - [ ] The offer is a one-person expiring link with the held-until date.
  - [ ] Accepting is an ordinary submission; the form stays closed to others.
  - [ ] Held places count against the cap and are visible.
- **Test plan:** an admit-one test; an expiry test; a skip test; a cap test.
- **Sources:** our design.
- **Baseline:** `[ ]` no offer flow exists.
- **Arabic and RTL:** The offer message is translated; the link works identically in every direction.
