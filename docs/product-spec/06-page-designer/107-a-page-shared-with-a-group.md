# 06.107 Page designer: a page shared with several people

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the designer routes under `apps/web/app/`. Two editors on a page is DSG-10300; a page with no connection is DSG-10500.

### DSG-10800 Sharing a page with more than one person

- **Parent / sub-features:** child of DSG-8600, children DSG-10800.1 (the list), DSG-10800.2 (each person), DSG-10800.3 (limits)
- **What it does:** Lets an owner share a page with several people, each with the same access, without a group to manage.
- **Rules and edge cases:**
  - 1. An owner shares a page with up to twenty people, and each person is added by the app's own way of finding a person rather than an address typed into a field.
  - 2. Each person on the list holds one access level, either reading or editing, and the app shows the level beside the name.
  - 3. The app never creates a group, a team or a role, and it never shares a page with a group.
  - 4. A person added to the list sees the page when they next open the app, and the app sends no notice.
  - 5. The list shows the people in the order they were added, and the app never sorts them by name.
  - 6. The app never shares a page with everyone who can read another page, and it never offers such a control.
  - 7. A page shared with twenty people keeps one list, and the app never splits it into pages.
- **Data:** shares.
- **API and events:** none.
- **UI:** the share control.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-8600.
- **Acceptance:**
  - [ ] Twenty person cap.
  - [ ] One access level each.
  - [ ] No groups or roles.
  - [ ] No notice sent.
  - [ ] Order by addition.
- **Test plan:** unit (add and remove people, check the cap), copy review of the list.
- **Sources:** our design.
- **Baseline:** `[ ]` no share route exists, so a page has no list of people.
- **Arabic and RTL:** Names read right to left in the list.

### DSG-10801 Taking one person off a shared page

- **Parent / sub-features:** child of DSG-10800, children DSG-10801.1 (the removal), DSG-10801.2 (their copy), DSG-10801.3 (limits)
- **What it does:** Ends one person's access without touching anyone else's.
- **Rules and edge cases:**
  - 1. Removing a person ends their access at once, and the app asks once before it does.
  - 2. A person whose access ended sees one line saying the page is no longer shared with them, and the app never shows the page's words.
  - 3. The app never tells the person they were removed and sends no notice.
  - 4. A removed person's copy on their device is gone at their next open, on the rule in DSG-10503.
  - 5. The app never changes another person's access level when one is removed.
  - 6. A removed person may be added again, and the app treats them as newly added.
  - 7. The app never keeps a record of who was removed and never shows one on the page.
- **Data:** shares.
- **API and events:** none.
- **UI:** the share control.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-10800.
- **Acceptance:**
  - [ ] One question before removal.
  - [ ] One line for the removed person.
  - [ ] No notice.
  - [ ] Their copy goes at next open.
  - [ ] No removal record.
- **Test plan:** unit (remove a person, read their view), check the list afterwards.
- **Sources:** our design.
- **Baseline:** `[ ]` no share route exists.
- **Arabic and RTL:** The line is translated.

### DSG-10802 Changing a person's access level

- **Parent / sub-features:** child of DSG-10800, children DSG-10802.1 (the change), DSG-10802.2 (their work), DSG-10802.3 (limits)
- **What it does:** Decides what happens to a person's edits when their access drops to reading.
- **Rules and edge cases:**
  - 1. Dropping a person's access from editing to reading keeps every change they already made, and the page stands as it does.
  - 2. The person's next open shows the page for reading, and the app never shows them an edit control they cannot use.
  - 3. The app never asks the owner whether to keep the person's changes, since a change already made is the page's.
  - 4. Raising access from reading to editing lets the person edit from their next open.
  - 5. The app never tells the person their access changed.
  - 6. A person whose access changed while they were editing loses the editor on the next press, and the app keeps no unsent change.
  - 7. The app never changes a block's history to reflect who may edit it now.
- **Data:** shares, blocks.
- **API and events:** none.
- **UI:** the share control.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-10800.
- **Acceptance:**
  - [ ] Changes kept on a drop.
  - [ ] Editor gone at next open.
  - [ ] No question about the changes.
  - [ ] Raising access works.
  - [ ] No notice.
- **Test plan:** unit (drop access after an edit), check the person's view.
- **Sources:** our design.
- **Baseline:** `[ ]` no share route exists.
- **Arabic and RTL:** Direction independent.

### DSG-10803 A page shared with a person who leaves the app

- **Parent / sub-features:** child of DSG-10800, children DSG-10803.1 (their name), DSG-10803.2 (their changes), DSG-10803.3 (limits)
- **What it does:** Keeps a shared page sound when one of its readers stops using the app.
- **Rules and edge cases:**
  - 1. A person who stops using the app stays on the list with the name they had, and the app does not remove them.
  - 2. Their changes to the page stay, since the page is the owner's and their work is part of it.
  - 3. The app never shows a person as gone and never marks a name on the list.
  - 4. An owner may remove such a person, on the rule in DSG-10801.
  - 5. The app never counts the people on a list and never shows how many read a page.
  - 6. A page whose only readers have left stays shared and its owner keeps it as it stands.
  - 7. The app never sends a page to a person's device again once they have stopped using the app.
- **Data:** shares.
- **API and events:** none.
- **UI:** the share control.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-10800.
- **Acceptance:**
  - [ ] Name kept on the list.
  - [ ] Their changes kept.
  - [ ] No gone mark.
  - [ ] Owner can remove them.
  - [ ] No counts.
- **Test plan:** unit (a person leaving the app), check the list and the page.
- **Sources:** our design.
- **Baseline:** `[ ]` no share route exists.
- **Arabic and RTL:** Direction independent.

### DSG-10804 What sharing with several people does not do

- **Parent / sub-features:** child of DSG-10800, children DSG-10804.1 (no link sharing), DSG-10804.2 (no guests), DSG-10804.3 (limits)
- **What it does:** Keeps a page's sharing to named people the owner chose.
- **Rules and edge cases:**
  - 1. A page is never shared by an address anyone could open, and the app offers no control that would make one.
  - 2. A person not on the list cannot open the page, on the rule in DSG-10104.
  - 3. The app never shares a page with everyone in the app and never offers a public setting.
  - 4. The app never lets a person on the list share the page with someone else.
  - 5. A reader never sees who else the page was shared with, and the app keeps the list to the owner.
  - 6. No copy calls a shared page a public page or an open page.
  - 7. The help states in one sentence that a page opens for its owner and the people the owner added.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-10800.
- **Acceptance:**
  - [ ] No address sharing.
  - [ ] Off list people cannot open it.
  - [ ] No public setting.
  - [ ] No resharing by a reader.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (open a shared page as an unlisted person).
- **Sources:** our design.
- **Baseline:** `[ ]` no share route exists.
- **Arabic and RTL:** The sentence is translated.
