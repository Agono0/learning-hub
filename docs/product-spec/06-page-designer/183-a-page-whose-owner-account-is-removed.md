# 06.183 Page designer: a page whose owner's account is removed

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Who owns a page is DSG-3100 and archiving a page is DSG-9600. Ownership is read through `packages/db/src/repos/canvas.ts`.

### DSG-18300 A page whose owner's account is removed

- **Parent / sub-features:** child of DSG-3100, children DSG-18300.1 (the owner), DSG-18300.2 (the page), DSG-18300.3 (limits)
- **What it does:** Keeps a page readable for the people who still use it when its owner leaves the app.
- **Rules and edge cases:**
  - 1. A page whose owner's account is removed stays readable for the people it was shared with and the app never deletes it.
  - 2. The app never hands the page to another person on its own, on the rule in DSG-3100.
  - 3. The app keeps the page's own blocks and its own name.
  - 4. The app never shows the removed owner's name on the page.
  - 5. The app never shows a line about a removed account.
  - 6. The app keeps a guest link working until its own day, on the rule in DSG-2900.
  - 7. A page with no other person on it is archived after a month and the app never keeps it open forever, on the rule in DSG-9600.
- **Data:** the page and its own access list.
- **API and events:** none.
- **UI:** the page screen; states: owner removed.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-3100, DSG-2900, DSG-9600.
- **Acceptance:**
  - [ ] Page still readable.
  - [ ] No new owner.
  - [ ] Blocks and name kept.
  - [ ] No line about the account.
  - [ ] Unused page archived after a month.
- **Test plan:** unit (page read with no owner), manual script (remove an owner and open their shared page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's owner at commit 37105ab and no rule covers a removed owner.
- **Arabic and RTL:** Direction independent.

### DSG-18301 A page whose owner is removed while someone edits it

- **Parent / sub-features:** child of DSG-18300, children DSG-18301.1 (the edit), DSG-18301.2 (the page), DSG-18301.3 (limits)
- **What it does:** Keeps a change made in the moment an owner leaves from being lost.
- **Rules and edge cases:**
  - 1. A change saved in the moment an owner is removed stays on the page and the app never drops it.
  - 2. The app keeps the page's history entry for that change, on the rule in DSG-2200.
  - 3. The app never asks the person editing to become the owner.
  - 4. The app keeps the page editable for people who had edit access before.
  - 5. The app never shows a line about an owner during an edit.
  - 6. The app never blocks a save for a missing owner.
  - 7. A page left with no one who may edit becomes read only and the app never shows its blocks as broken.
- **Data:** the page and its history.
- **API and events:** none.
- **UI:** the page screen; states: owner removed during an edit.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18300, DSG-2200.
- **Acceptance:**
  - [ ] Change kept.
  - [ ] History entry kept.
  - [ ] No ownership question.
  - [ ] Editing kept for those who had it.
  - [ ] Read only when no one may edit.
- **Test plan:** unit (save with no owner), manual script (remove an owner while another person types).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an owner removed during an edit at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18302 A page whose only other person leaves too

- **Parent / sub-features:** child of DSG-18300, children DSG-18302.1 (the last person), DSG-18302.2 (the page), DSG-18302.3 (limits)
- **What it does:** Keeps a page from sitting open for nobody after its last reader leaves.
- **Rules and edge cases:**
  - 1. A page whose last reader leaves keeps its blocks until it is archived and the app never deletes it at once, on the rule in DSG-9600.
  - 2. The app never shows the page in anyone's list after the last reader leaves.
  - 3. The app keeps the page's own name for the archive.
  - 4. The app never tells a removed person that the page was archived.
  - 5. The app never shows a line about an empty page.
  - 6. The app keeps a guest link dead once the page is archived, on the rule in DSG-18100.
  - 7. A person who returns within the month finds the page where it was.
- **Data:** the page.
- **API and events:** none.
- **UI:** the page list; states: archived.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18300, DSG-9600, DSG-18100.
- **Acceptance:**
  - [ ] Blocks kept until archive.
  - [ ] Page gone from lists.
  - [ ] Name kept.
  - [ ] Guest link dead after archive.
  - [ ] Return within the month finds it.
- **Test plan:** unit (archive after last reader), manual script (leave a shared page and come back a day later).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a page whose last reader leaves at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18303 A page an owner removed but left shared

- **Parent / sub-features:** child of DSG-18300, children DSG-18303.1 (the share), DSG-18303.2 (the guest), DSG-18303.3 (limits)
- **What it does:** Keeps a shared page's guests from learning that its owner left.
- **Rules and edge cases:**
  - 1. A guest reading a page whose owner was removed sees the page and the app never shows the owner's absence.
  - 2. The app never shows a new owner's name in the page's own header.
  - 3. The app keeps the guest's own access until the link's day, on the rule in DSG-18100.
  - 4. The app never asks the guest to take over the page.
  - 5. The app never shows a line about the page's owner to a guest.
  - 6. The app keeps a comment the owner wrote readable and the app never hides it.
  - 7. A guest who may comment can still comment on the same rule.
- **Data:** none.
- **API and events:** none.
- **UI:** the guest page; states: owner removed.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18300, DSG-18100.
- **Acceptance:**
  - [ ] Page readable.
  - [ ] No new owner shown.
  - [ ] Access until the link's day.
  - [ ] Owner's comment readable.
  - [ ] Commenting still allowed.
- **Test plan:** unit (guest read with no owner), manual script (open a shared page after its owner is removed).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a guest reading a page with no owner at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18304 What a removed owner never causes

- **Parent / sub-features:** child of DSG-18300, children DSG-18304.1 (no delete), DSG-18304.2 (no report), DSG-18304.3 (limits)
- **What it does:** Keeps an owner's removal from deleting pages, exposing them or telling their readers.
- **Rules and edge cases:**
  - 1. An owner's removal never deletes a page that other people still use.
  - 2. The app never makes a page open to everyone for a missing owner.
  - 3. The app never reports which pages an owner left behind.
  - 4. The app never shows a removed owner's name to a guest, on the rule in DSG-18303.
  - 5. The app never sends a page to another service to keep it.
  - 6. The app never counts a page as active for a removed owner, on the rule in DSG-4900.
  - 7. The help states in one sentence that a shared page stays readable when its owner leaves.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-18300, DSG-18303, DSG-4900.
- **Acceptance:**
  - [ ] Page not deleted.
  - [ ] Access not widened.
  - [ ] Nothing reported.
  - [ ] No name shown to guests.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (remove an owner and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a removed owner may not cause at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
