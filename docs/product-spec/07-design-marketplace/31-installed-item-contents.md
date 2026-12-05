# 07.31 Design marketplace: what an installed item contains

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/plugin.ts`, `plugin-loader.ts` and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise.

### MKT-3000 A file list the user can read

- **Parent / sub-features:** child of MKT-300, children MKT-3000.1 (list), MKT-3000.2 (sizes), MKT-3000.3 (limits)
- **What it does:** Shows what an item actually put on the device, as a plain list with sizes, so installing is not a black box.
- **Rules and edge cases:**
  - 1. The installed item's details show every file with its path relative to the item, its size and its kind.
  - 2. The total size is shown at the top, and the count of files beside it.
  - 3. A file whose kind is not one of the allowed kinds is listed as blocked and never written to disk.
  - 4. The list is read only; nothing can be edited or removed per file.
  - 5. Files shared between two items are shown once per item with a note that they are shared.
  - 6. The list is available offline from installed state.
  - 7. A list over 200 files is truncated with a count, and the full list is available as a text export.
- **Data:** installed file manifest per item.
- **API and events:** none.
- **UI:** a file list in item details.
- **Repo placement:** plugin loader, item details.
- **Dependencies:** MKT-300.
- **Acceptance:**
  - [ ] Every file with path, size and kind.
  - [ ] Total size and file count.
  - [ ] Disallowed kinds blocked and listed.
  - [ ] Works offline.
- **Test plan:** integration (install and read the list), unit (shared file note), offline test.
- **Sources:** our design.
- **Baseline:** `[~]` `plugin-loader.ts` loads plugins; a readable file manifest is not confirmed.
- **Arabic and RTL:** Paths stay LTR; labels translated; sizes use locale digits.

### MKT-3001 Code an item runs, and where

- **Parent / sub-features:** child of MKT-3000, children MKT-3001.1 (declaration), MKT-3001.2 (scope), MKT-3001.3 (limits)
- **What it does:** Tells the user whether an item runs code at all, and if it does, in which surface, before they install it.
- **Rules and edge cases:**
  - 1. The listing and the installed details state one of: no code, code in the item's own panel only, or code that renders blocks.
  - 2. A theme that is only tokens and styles is stated as having no code, which is the common case.
  - 3. Code runs in the app's own runtime with the declared permission checks; the statement never implies a sandbox beyond that.
  - 4. The statement names the surfaces the code can touch, in plain words, from a fixed short list.
  - 5. A code carrying item must declare its permissions at submission, and the declaration is shown before install.
  - 6. An item whose code asks for a permission it did not declare is stopped and reported in the item's own error state.
  - 7. The statement is never a green tick or a shield icon; it is a sentence.
- **Data:** code presence, surface list, declared permissions.
- **API and events:** none.
- **UI:** a sentence in the listing and in item details.
- **Repo placement:** item model, item details.
- **Dependencies:** MKT-3000, MKT-1200.
- **Acceptance:**
  - [ ] Three code states.
  - [ ] Surfaces named from a fixed list.
  - [ ] Undeclared permission stops the code.
  - [ ] Sentence, not an icon.
- **Test plan:** integration (install each code state), unit (undeclared permission path), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no code statement.
- **Arabic and RTL:** The sentence is translated; surface names are translated consistently.

### MKT-3002 Data an item can read

- **Parent / sub-features:** child of MKT-3000, children MKT-3002.1 (declaration), MKT-3002.2 (enforcement), MKT-3002.3 (limits)
- **What it does:** Lists the kinds of data an item may read, in words a user recognises, and enforces exactly that list.
- **Rules and edge cases:**
  - 1. Data kinds are named in user terms: page content, page properties, workspace members, session times, installed themes.
  - 2. An item declares the kinds it reads at submission, and the declaration is shown before install and in item details.
  - 3. Reading a kind that was not declared is refused at run time and surfaced in the item's error state.
  - 4. An item that declares no data kinds reads nothing, which is the default for themes.
  - 5. The declaration never says all data or full access; there is no such value.
  - 6. A declaration change requires review and is shown in the update history, with the user told before the update installs.
  - 7. A test asserts the loader grants access only from the declared list.
- **Data:** declared data kinds per item.
- **API and events:** none.
- **UI:** a data list in the listing and item details.
- **Repo placement:** item model, plugin loader.
- **Dependencies:** MKT-3001, MKT-2000.
- **Acceptance:**
  - [ ] Five named kinds, no all access value.
  - [ ] Undeclared read refused and reported.
  - [ ] Themes default to nothing.
  - [ ] Loader test enforces the list.
- **Test plan:** unit (loader access test), integration (declare, install, change declaration).
- **Sources:** our design.
- **Baseline:** `[ ]` no data declaration.
- **Arabic and RTL:** Data kind names translated; the list mirrors.

### MKT-3003 Removing an item and what stays

- **Parent / sub-features:** child of MKT-3000, children MKT-3003.1 (removal), MKT-3003.2 (leftovers), MKT-3003.3 (limits)
- **What it does:** States exactly what removal deletes and what stays, so a user is not surprised by leftover settings or a page that loses its styling.
- **Rules and edge cases:**
  - 1. Removing an item deletes its files, its code and its runtime state.
  - 2. Settings the user made for the item are deleted with it, and the removal dialog says so before confirming.
  - 3. A page that used the item's theme falls back to the workspace theme, and the page keeps its own layout and content.
  - 4. A page that used the item's widget shows the block as an unavailable type with the type name, and the block is not deleted.
  - 5. Nothing the item wrote into the user's own content is deleted, because content is the user's, not the item's.
  - 6. Removal is one action with one confirmation, and there is no undo; reinstalling does not restore deleted settings.
  - 7. Shared files used by another installed item are kept until the last item using them is removed.
- **Data:** removal record, shared file reference counts.
- **API and events:** item removed event.
- **UI:** a removal dialog listing what goes and what stays.
- **Repo placement:** plugin loader, item details.
- **Dependencies:** MKT-3000, DSG-3002.
- **Acceptance:**
  - [ ] Files, code and settings deleted and stated.
  - [ ] Pages fall back, blocks become unavailable types.
  - [ ] User content untouched.
  - [ ] Shared files kept until last use.
- **Test plan:** integration (remove an item used by a page), unit (shared file refcount).
- **Sources:** our design.
- **Baseline:** `[ ]` no removal statement.
- **Arabic and RTL:** Dialog text translated; block type names translated.

### MKT-3004 An item that ships an update

- **Parent / sub-features:** child of MKT-3000, children MKT-3004.1 (notice), MKT-3004.2 (declarations), MKT-3004.3 (limits)
- **What it does:** Tells an installed user what an update changes before it applies, especially when the new version asks for more than the old one.
- **Rules and edge cases:**
  - 1. The update notice names the new version, its date and a one line change summary written by the publisher.
  - 2. If the new version declares a new permission or a new data kind, the update is held until the user agrees, and the added item is named.
  - 3. An update that adds nothing to the declarations applies without asking, and the notice is shown once.
  - 4. A held update leaves the old version working, so nothing breaks while the user decides.
  - 5. Declining a held update keeps the old version and does not repeat the notice for that version.
  - 6. An update never changes the user's settings for the item without saying which settings changed.
  - 7. The notice is never a modal on top of a session; it waits until the session ends (AMB-3201 rules apply to the app side).
- **Data:** update notice, declaration diff.
- **API and events:** update available, applied, declined.
- **UI:** an update notice with the declaration diff.
- **Repo placement:** plugin loader, item details.
- **Dependencies:** MKT-3002, MKT-2000.
- **Acceptance:**
  - [ ] Version, date and summary in the notice.
  - [ ] New declarations hold the update.
  - [ ] Old version keeps working while held.
  - [ ] Settings changes stated.
- **Test plan:** integration (publish an update adding a data kind), unit (decline and no repeat).
- **Sources:** our design.
- **Baseline:** `[ ]` no update notice.
- **Arabic and RTL:** Notice text translated; the diff list mirrors.

### MKT-3005 Item details offline

- **Parent / sub-features:** child of MKT-3000, children MKT-3005.1 (available), MKT-3005.2 (stale), MKT-3005.3 (limits)
- **What it does:** Keeps the details a user needs about an installed item readable with no network, since that is when they most need to know what it does.
- **Rules and edge cases:**
  - 1. Offline, item details show the file list, the code statement, the data kinds and the version, from installed state.
  - 2. The listing text and screenshots come from the cache when available, marked with the cache date (MKT-2705).
  - 3. Update notices are not fetched offline, and the details say when the last check happened.
  - 4. Removal works offline and deletes local files, with the server told on the next connection.
  - 5. A removal queued offline shows as pending in item details until it syncs.
  - 6. Nothing in offline details claims to be current when it came from the cache.
  - 7. The details screen never blocks on a network request.
- **Data:** installed state, cached listing data.
- **API and events:** none.
- **UI:** item details with cache notes.
- **Repo placement:** item details, offline cache.
- **Dependencies:** MKT-3000, MKT-900.
- **Acceptance:**
  - [ ] Installed facts available offline.
  - [ ] Cache dates shown.
  - [ ] Offline removal queued and marked pending.
  - [ ] Never blocks on the network.
- **Test plan:** offline test (open details, remove an item), unit (pending state).
- **Sources:** our design.
- **Baseline:** `[ ]` no offline details.
- **Arabic and RTL:** Details screen translated and mirrored; cache dates locale formatted.

### MKT-3006 What the contents view does not prove

- **Parent / sub-features:** child of MKT-3000, children MKT-3006.1 (scope), MKT-3006.2 (wording), MKT-3006.3 (review)
- **What it does:** States that the contents view reports what an item declared and shipped, not that the item is safe or that its code was audited.
- **Rules and edge cases:**
  - 1. The help text says the list is generated from the shipped package and the publisher's declarations.
  - 2. No copy says an item is audited, reviewed for security, or safe.
  - 3. The permission list is described as what the item may access, not as what it did access.
  - 4. A short log of refused access attempts is available in item details, described as attempts the app blocked.
  - 5. The wording never implies the marketplace team read the code.
  - 6. The statement appears once in item details, not as a modal.
  - 7. The wording is checked against the prohibited claims list used in this folder.
- **Data:** statement text, refused attempt log.
- **API and events:** none.
- **UI:** one line plus an attempt log in item details.
- **Repo placement:** item details, strings file.
- **Dependencies:** MKT-3001, MKT-3002.
- **Acceptance:**
  - [ ] Statement names shipped package and declarations.
  - [ ] No audit or safety claim.
  - [ ] Permission list described as access, not use.
  - [ ] Refused attempts described as blocked attempts.
- **Test plan:** copy review, unit (wording test), integration (trigger a refusal and read the log).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The statement and log labels are translated with the same limits.
