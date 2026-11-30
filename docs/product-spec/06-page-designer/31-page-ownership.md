# 06.31 Page designer: ownership and handover

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx`, `packages/core/src/design-tokens/index.ts` and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise.

### DSG-3100 Who owns a page

- **Parent / sub-features:** child of DSG-2000, children DSG-3100.1 (owner), DSG-3100.2 (meaning), DSG-3100.3 (limits)
- **What it does:** Gives every page one named owner, so there is a person to ask about it and a person who can pass it on.
- **Rules and edge cases:**
  - 1. A page has exactly one owner, set to its creator and changeable only by handover (DSG-3101).
  - 2. Ownership is shown in page properties and in the page header for anyone with edit rights.
  - 3. Ownership is not a permission level of its own; the owner also needs an editor role to edit.
  - 4. A page whose owner leaves the workspace shows as unowned and lists the admins who can assign it.
  - 5. Ownership never grants access to other pages, only to this one's handover and archive actions.
  - 6. The owner is the person the app tells about repeated block failures (DSG-3006) and about expiring guest links (DSG-2903).
  - 7. Ownership is recorded in page history when it changes, with both names and the time.
- **Data:** owner reference per page.
- **API and events:** ownership change event.
- **UI:** an owner row in page properties.
- **Repo placement:** page model, page properties.
- **Dependencies:** DSG-2000.
- **Acceptance:**
  - [ ] Exactly one owner.
  - [ ] Owner needs an editor role to edit.
  - [ ] Unowned state when the owner leaves.
  - [ ] Changes recorded in history.
- **Test plan:** integration (change owner, read history), unit (departed owner state).
- **Sources:** our design.
- **Baseline:** `[ ]` no owner field.
- **Arabic and RTL:** Names keep their own direction; the row is translated and mirrors.

### DSG-3101 Handing a page over

- **Parent / sub-features:** child of DSG-3100, children DSG-3101.1 (action), DSG-3101.2 (acceptance), DSG-3101.3 (limits)
- **What it does:** Moves ownership from one person to another with their agreement, so a page is never dropped on someone without them knowing.
- **Rules and edge cases:**
  - 1. Handover is started by the current owner or a workspace admin, and names one recipient.
  - 2. The recipient must accept before ownership moves; until then the current owner stays the owner.
  - 3. An offer expires after 14 days, and the owner is told once when it does.
  - 4. A recipient who lacks an editor role gets the role offered as part of the same handover, and the offer states that plainly.
  - 5. Declining closes the offer and tells the owner that it was declined, without a reason.
  - 6. Handover never moves the page between locations and never changes its permissions.
  - 7. A page can only have one open handover offer at a time.
- **Data:** handover offer with recipient, state and expiry.
- **API and events:** offer created, accepted, declined, expired.
- **UI:** a handover action and an offer banner for the recipient.
- **Repo placement:** page service, notifications.
- **Dependencies:** DSG-3100, DSG-2000.
- **Acceptance:**
  - [ ] Recipient acceptance required.
  - [ ] 14 day expiry.
  - [ ] Role offered when missing and stated.
  - [ ] One open offer at a time.
- **Test plan:** integration (offer, accept, decline, expire), permission test (recipient without a role).
- **Sources:** our design.
- **Baseline:** `[ ]` no handover.
- **Arabic and RTL:** Offer text translated; the banner mirrors.

### DSG-3102 Handing over a set of pages

- **Parent / sub-features:** child of DSG-3100, children DSG-3102.1 (bulk), DSG-3102.2 (review), DSG-3102.3 (limits)
- **What it does:** Lets an owner or an admin move ownership of several pages to one person in one action, with the list reviewed before it is sent.
- **Rules and edge cases:**
  - 1. A bulk handover covers up to 50 pages and requires one recipient.
  - 2. The review step lists every page with its current owner, so a page owned by someone else is visible before sending.
  - 3. A page owned by another person is skipped unless an admin is doing the handover, and the skipped pages are named.
  - 4. The recipient accepts once for the whole set, and can decline individual pages, which stay with their current owners.
  - 5. A bulk offer expires after 14 days, the same as a single offer.
  - 6. Each page's history records its own ownership change with the time it was accepted.
  - 7. A bulk handover never changes locations or permissions.
- **Data:** bulk offer with per page state.
- **API and events:** per page ownership change.
- **UI:** a page picker, a review list and a per page accept for the recipient.
- **Repo placement:** page service.
- **Dependencies:** DSG-3101.
- **Acceptance:**
  - [ ] 50 page cap.
  - [ ] Review lists current owners.
  - [ ] Recipient can decline individual pages.
  - [ ] Per page history entries.
- **Test plan:** integration (bulk offer with one declined page), permission test (non admin skipping).
- **Sources:** our design.
- **Baseline:** `[ ]` no bulk handover.
- **Arabic and RTL:** Lists translated and mirrored; names keep their direction.

### DSG-3103 Pages whose owner is gone

- **Parent / sub-features:** child of DSG-3100, children DSG-3103.1 (detection), DSG-3103.2 (admin view), DSG-3103.3 (limits)
- **What it does:** Finds pages left behind when a person leaves the workspace, so they can be reassigned instead of quietly rotting.
- **Rules and edge cases:**
  - 1. When a person is removed from a workspace, their pages become unowned rather than deleted or transferred automatically.
  - 2. Admins see a list of unowned pages with title, last edited time and last editor.
  - 3. Reassigning from that list uses the handover flow (DSG-3101) or an admin assignment, which takes effect without acceptance.
  - 4. An unowned page stays readable and editable by everyone who had access; nothing is locked.
  - 5. Unowned pages are not hidden from search or navigation.
  - 6. The list is capped at 200 rows with a count, and can be filtered by location.
  - 7. A test asserts removal of a person never transfers their pages silently to an admin.
- **Data:** unowned page list, assignment records.
- **API and events:** none.
- **UI:** an unowned pages list in admin settings.
- **Repo placement:** admin settings, page service.
- **Dependencies:** DSG-3100, DSG-3101.
- **Acceptance:**
  - [ ] Pages become unowned, never deleted.
  - [ ] Admin list with last edited time.
  - [ ] Admin assignment without acceptance.
  - [ ] No silent transfer on removal.
- **Test plan:** integration (remove a person and inspect their pages), unit (no silent transfer).
- **Sources:** our design.
- **Baseline:** `[ ]` no unowned handling.
- **Arabic and RTL:** The list is translated and mirrored; dates locale formatted.

### DSG-3104 Owner actions and what they gate

- **Parent / sub-features:** child of DSG-3100, children DSG-3104.1 (gated), DSG-3104.2 (not gated), DSG-3104.3 (limits)
- **What it does:** States exactly which actions require ownership, so an editor is not blocked by an owner who is away for something routine.
- **Rules and edge cases:**
  - 1. Owner only: handover, archiving the page, creating and revoking guest links, and emptying the page's trash entry.
  - 2. Not owner gated: editing content, changing layout, adding comments, changing block permissions and duplicating the page.
  - 3. An admin can do every owner action, and doing one is recorded with the admin's name as the actor.
  - 4. A page with no owner leaves owner actions available to admins only.
  - 5. The UI hides owner actions from non owners rather than showing them disabled with no explanation.
  - 6. A blocked action shows one sentence naming who can do it, without naming a specific person unless it is the owner.
  - 7. The gate list lives in one place in the code so a reviewer can check it against this entry.
- **Data:** owner action gate list.
- **API and events:** none.
- **UI:** owner actions hidden from non owners.
- **Repo placement:** page service, permission checks.
- **Dependencies:** DSG-3100, DSG-2000.
- **Acceptance:**
  - [ ] Four owner only actions.
  - [ ] Admin can do all of them, recorded.
  - [ ] Non owner actions never gated by ownership.
  - [ ] Gate list in one place.
- **Test plan:** permission matrix test per action, review (gate list location).
- **Sources:** our design.
- **Baseline:** `[ ]` no ownership gates.
- **Arabic and RTL:** Gate messages translated; no names are inserted where none is known.

### DSG-3105 Telling people about ownership changes

- **Parent / sub-features:** child of DSG-3100, children DSG-3105.1 (who is told), DSG-3105.2 (how), DSG-3105.3 (limits)
- **What it does:** Limits ownership notifications to the two people involved, so a handover does not become workspace news.
- **Rules and edge cases:**
  - 1. Only the current owner and the recipient are told about an offer, an acceptance, a decline or an expiry.
  - 2. No channel post, email digest or workspace feed entry is created for an ownership change.
  - 3. The page history entry is visible to anyone who can read the page's history, which is a separate thing from a notification.
  - 4. An admin who performed an assignment sees a confirmation in the admin list, not a message.
  - 5. A recipient who has notifications off sees the offer the next time they open the app, as a banner, not as a push.
  - 6. Nothing about ownership is sent outside the workspace.
  - 7. The notification wording is neutral: it names the page and the person, and nothing about why.
- **Data:** notification records for the two parties.
- **API and events:** none.
- **UI:** an offer banner and a history entry.
- **Repo placement:** notifications, page history.
- **Dependencies:** DSG-3101.
- **Acceptance:**
  - [ ] Only the two parties notified.
  - [ ] No feed or digest entry.
  - [ ] Banner fallback with notifications off.
  - [ ] Neutral wording.
- **Test plan:** integration (handover and inspect notifications), review (no feed path).
- **Sources:** our design.
- **Baseline:** `[ ]` no ownership notifications.
- **Arabic and RTL:** Wording translated; page titles keep their direction.

### DSG-3106 What ownership is not

- **Parent / sub-features:** child of DSG-3100, children DSG-3106.1 (no access), DSG-3106.2 (no credit), DSG-3106.3 (review)
- **What it does:** Keeps ownership from being read as access, authorship or credit, since a page has many editors over its life.
- **Rules and edge cases:**
  - 1. Ownership never grants read or edit access to the page; roles do that.
  - 2. Ownership is not authorship: the history shows who wrote what, and the owner line never implies who wrote the content.
  - 3. A page shown to a guest link viewer never displays the owner's name.
  - 4. No copy calls an owner the author, the maintainer of the content, or the person responsible for its accuracy.
  - 5. A page can be owned by someone who has never edited it, and that is a normal state rather than a warning.
  - 6. Ownership is not included in any export, because it is workspace metadata (DSG-2806 rules apply).
  - 7. Wording about ownership is checked by the prohibited terms test used elsewhere in this folder.
- **Data:** none.
- **API and events:** none.
- **UI:** owner row wording and help text.
- **Repo placement:** page properties, strings file.
- **Dependencies:** DSG-3100.
- **Acceptance:**
  - [ ] Ownership never implies access.
  - [ ] Not presented as authorship.
  - [ ] Never shown to guests.
  - [ ] Not in exports.
- **Test plan:** copy review, export test, guest view check.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Wording translated with the same limits; no authorship is implied in translation.
