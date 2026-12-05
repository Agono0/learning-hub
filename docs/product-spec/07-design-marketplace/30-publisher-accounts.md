# 07.30 Design marketplace: publisher accounts and verification

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/plugin.ts`, `apps/web/src/lib/plugins.ts` and `apps/web/app/globals.css`. Everything below is our design unless a Sources line says otherwise. Verification here means confirming control of a publisher account, never a claim about a person's identity or their skill.

### MKT-2900 A publisher account

- **Parent / sub-features:** child of MKT-200, children MKT-2900.1 (creation), MKT-2900.2 (fields), MKT-2900.3 (limits)
- **What it does:** Gives each publisher one account that owns their items, with a display name and nothing that turns into a personal profile.
- **Rules and edge cases:**
  - 1. A publisher account is created from an existing workspace member and carries a display name chosen by that person.
  - 2. The account has no biography, no avatar upload, no website field and no follower count.
  - 3. Items are owned by the account, and transferring an item to another publisher requires review (MKT-2000 rules apply).
  - 4. A display name must be unique across publishers and must not impersonate a known product or another publisher.
  - 5. The account records when it was created and its publication count, both visible on the listing.
  - 6. A publisher account cannot be deleted while it owns published items; items must be withdrawn or transferred first.
  - 7. The account's contact details are never shown on a listing; the support contact is a separate declared field (MKT-2100).
- **Data:** publisher account with display name, creation date, item count.
- **API and events:** none.
- **UI:** a publisher line on each listing.
- **Repo placement:** marketplace publisher model.
- **Dependencies:** MKT-200.
- **Acceptance:**
  - [ ] One account per publisher.
  - [ ] No bio, avatar, site or followers.
  - [ ] Unique non impersonating display name.
  - [ ] No deletion while items are published.
- **Test plan:** unit (name uniqueness and impersonation check), integration (attempt deletion with items).
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher model.
- **Arabic and RTL:** Display names keep their own script and direction; labels translated.

### MKT-2901 Confirming control of an account

- **Parent / sub-features:** child of MKT-2900, children MKT-2901.1 (check), MKT-2901.2 (badge), MKT-2901.3 (limits)
- **What it does:** Confirms that a publisher controls the account they publish from, and says so in one plain line, without implying the person was vetted.
- **Rules and edge cases:**
  - 1. Control is confirmed by signing in to the workspace account and confirming a code sent to that account's own address.
  - 2. The confirmation is repeated every 180 days and expires quietly if not renewed, with the listing line changing to unconfirmed.
  - 3. The listing line reads that the publisher's account is confirmed, and nothing about the person.
  - 4. No identity documents, no legal name, no address and no phone number are collected.
  - 5. Confirmation never gates publishing; an unconfirmed publisher can still publish, with the line stating the state.
  - 6. A confirmed account that changes its workspace address must confirm again.
  - 7. The confirmation record stores only the date and the method, never the code or the address.
- **Data:** confirmation date and method per publisher.
- **API and events:** none.
- **UI:** a state line on the listing and a renew action in the console.
- **Repo placement:** publisher model, publisher console.
- **Dependencies:** MKT-2900.
- **Acceptance:**
  - [ ] Sign in plus code confirmation.
  - [ ] 180 day renewal with a quiet expiry.
  - [ ] Wording names the account, not the person.
  - [ ] No documents or personal identifiers collected.
- **Test plan:** unit (expiry), integration (renew and check the listing line), review (no document collection).
- **Sources:** our design.
- **Baseline:** `[ ]` no confirmation.
- **Arabic and RTL:** The state line is translated with the same scope; no identity claim is added in translation.

### MKT-2902 One publisher, several items

- **Parent / sub-features:** child of MKT-2900, children MKT-2902.1 (view), MKT-2902.2 (counts), MKT-2902.3 (limits)
- **What it does:** Shows a publisher's published items as a plain list, so a user can see what else they make without a profile page full of promotion.
- **Rules and edge cases:**
  - 1. The publisher line on a listing links to a list of that publisher's published items, newest first.
  - 2. The list shows name, category, conformance level and last update, with no promotional text.
  - 3. Withheld and withdrawn items are not listed, and the count line says how many items are published.
  - 4. No ordering by install count and no highlighting of a favourite item.
  - 5. A publisher with no published items has no link from a listing, since there is nothing to show.
  - 6. The list is capped at 100 items with a count, and older items are reachable by search rather than paging.
  - 7. The list never shows the publisher's other activity, such as reviews they wrote or reports they filed.
- **Data:** published items per publisher.
- **API and events:** none.
- **UI:** a publisher item list.
- **Repo placement:** marketplace publisher view.
- **Dependencies:** MKT-2900.
- **Acceptance:**
  - [ ] Newest first with four fields.
  - [ ] Withheld items excluded and count stated.
  - [ ] No install count ordering.
  - [ ] No other activity shown.
- **Test plan:** integration (publisher with a withheld item), UI (empty publisher case).
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher list.
- **Arabic and RTL:** The list mirrors; item names keep their own direction.

### MKT-2903 A publisher who stops publishing

- **Parent / sub-features:** child of MKT-2900, children MKT-2903.1 (dormant), MKT-2903.2 (effect), MKT-2903.3 (limits)
- **What it does:** Defines what happens when a publisher account goes quiet, so users are not left with items that look maintained but are not.
- **Rules and edge cases:**
  - 1. A publisher with no update or support reply for 12 months is marked dormant on their listings.
  - 2. The dormant mark sits next to the support owner line and says the item has not been updated in a year.
  - 3. Dormant items stay installable and are not hidden from search.
  - 4. A single update or support reply clears the mark.
  - 5. Dormancy never changes an item's conformance record, which reflects the last review.
  - 6. A dormant publisher with open safety reports moves to the marketplace takeover path (MKT-2106).
  - 7. Dormancy is computed from item updates and support replies only, never from a person's sign in activity.
- **Data:** last update and last support reply per publisher.
- **API and events:** none.
- **UI:** a dormant line on affected listings.
- **Repo placement:** publisher model, listing page.
- **Dependencies:** MKT-2900, MKT-2100.
- **Acceptance:**
  - [ ] 12 month threshold.
  - [ ] Stated on the listing, not hidden.
  - [ ] Cleared by one update or reply.
  - [ ] Never computed from sign in activity.
- **Test plan:** time travel test (advance 13 months), unit (clearing the mark).
- **Sources:** our design.
- **Baseline:** `[ ]` no dormancy.
- **Arabic and RTL:** The line is translated; dates locale formatted.

### MKT-2904 Publisher standing and what it affects

- **Parent / sub-features:** child of MKT-2900, children MKT-2904.1 (signals), MKT-2904.2 (effect), MKT-2904.3 (limits)
- **What it does:** Keeps a small record of upheld reports and claims against a publisher, used only to decide review depth, never to rank items.
- **Rules and edge cases:**
  - 1. The record counts upheld reports, upheld claims and upheld licence disputes in the last 12 months.
  - 2. Its only effect is review depth: two upheld items in 12 months means later submissions get a closer review.
  - 3. It never affects search ranking, install eligibility or the order of a publisher's items.
  - 4. The publisher sees their own record in the console, with the counts and the dates.
  - 5. Other publishers never see it, and users see only the outcomes already public on each item.
  - 6. Counts fall off after 12 months, and the console says the window.
  - 7. A test asserts the ranking code reads no publisher standing field.
- **Data:** standing counts per publisher.
- **API and events:** none.
- **UI:** a standing panel in the publisher console.
- **Repo placement:** publisher model, review queue.
- **Dependencies:** MKT-2900, MKT-2102.
- **Acceptance:**
  - [ ] Three count kinds, 12 month window.
  - [ ] Affects review depth only.
  - [ ] Visible to the publisher alone.
  - [ ] Ranking test enforces no use.
- **Test plan:** unit (count rolloff and ranking test), integration (review depth change).
- **Sources:** our design.
- **Baseline:** `[ ]` no standing record.
- **Arabic and RTL:** The panel is translated and mirrored; dates locale formatted.

### MKT-2905 Publisher account security

- **Parent / sub-features:** child of MKT-2900, children MKT-2905.1 (sign in), MKT-2905.2 (changes), MKT-2905.3 (limits)
- **What it does:** Keeps a publisher account from being taken over quietly, since a hijacked account can push an update to everyone who installed.
- **Rules and edge cases:**
  - 1. Publishing and transferring items require a sign in within the last 24 hours, so a stale session cannot publish.
  - 2. A display name change, a support contact change or an ownership transfer notifies the account's own address and waits 24 hours before taking effect.
  - 3. During that wait the publisher can cancel the change from the console.
  - 4. A new version of an item published from a session created after a long gap is held for review even if the publisher is trusted.
  - 5. No password, code or token is ever shown in the console or in a listing.
  - 6. Security notices ignore notification quiet hours (AMB-3205 rule 4 applies to the app side).
  - 7. The wait applies to changes, not to ordinary item updates, so a normal publish is not delayed.
- **Data:** last sign in, pending change records.
- **API and events:** change requested, cancelled, applied.
- **UI:** a pending change banner in the console.
- **Repo placement:** publisher console, auth.
- **Dependencies:** MKT-2900, MKT-2901.
- **Acceptance:**
  - [ ] 24 hour sign in for publishing and transfer.
  - [ ] 24 hour delay on sensitive changes, cancellable.
  - [ ] No secrets shown anywhere.
  - [ ] Ordinary updates not delayed.
- **Test plan:** integration (request a name change and cancel), unit (stale session refusal).
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher security rules.
- **Arabic and RTL:** Banner and notice text translated; no secret material appears in either.

### MKT-2906 What verification does not mean

- **Parent / sub-features:** child of MKT-2900, children MKT-2906.1 (scope), MKT-2906.2 (wording), MKT-2906.3 (review)
- **What it does:** States that a confirmed publisher account means the account is controlled, and nothing about the person, their skill or their item's quality.
- **Rules and edge cases:**
  - 1. The help text says confirmation means the publisher controls the account they publish from.
  - 2. No copy uses verified, official, certified, trusted publisher or vetted.
  - 3. Confirmation never implies the marketplace team reviewed the publisher's work beyond the normal review.
  - 4. No badge, tick or seal is shown anywhere near the publisher line.
  - 5. The state line is plain text and reads the same in every listing.
  - 6. The wording is checked against the prohibited claims list used in this folder.
  - 7. A test asserts the listing has no badge component bound to publisher state.
- **Data:** state line text.
- **API and events:** none.
- **UI:** a plain text state line.
- **Repo placement:** listing page, strings file.
- **Dependencies:** MKT-2901.
- **Acceptance:**
  - [ ] Help text names the scope.
  - [ ] No verified or official wording.
  - [ ] No badge component.
  - [ ] Same text on every listing.
- **Test plan:** copy review, unit (badge absence test), review (wording list).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The text is translated with the same limits; no stronger word is used in Arabic.
