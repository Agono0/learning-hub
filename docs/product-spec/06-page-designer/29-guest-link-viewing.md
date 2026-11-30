# 06.29 Page designer: guest viewing by link

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx`, `packages/core/src/design-tokens/index.ts` and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise.

### DSG-2900 A read only guest link per page

- **Parent / sub-features:** child of DSG-2000, children DSG-2900.1 (creation), DSG-2900.2 (scope), DSG-2900.3 (revocation)
- **What it does:** Lets a page owner create a link that shows the page read only to someone without an account, with a stated scope and an off switch.
- **Rules and edge cases:**
  - 1. Only a page owner or an editor with share rights can create a guest link.
  - 2. The link shows the page body only: no comments, no history, no page menu, no editing controls.
  - 3. The link is created with an explicit expiry chosen from 1, 7, 30 days or never, and the default is 7 days.
  - 4. The link's scope is the single page; child pages are not included unless the owner adds each one.
  - 5. Revoking a link takes effect on the next request, and the guest sees a plain unavailable page, not a permission error.
  - 6. Creating a new link does not invalidate an older one; the owner sees a list of active links with their expiry.
  - 7. A page marked not embeddable can still have a guest link, because the two settings govern different things (DSG-2706).
- **Data:** guest link records with scope and expiry.
- **API and events:** link created and revoked events.
- **UI:** a guest link section in share settings with an active link list.
- **Repo placement:** share settings, page renderer.
- **Dependencies:** DSG-2000.
- **Acceptance:**
  - [ ] Owner or share right required.
  - [ ] Body only, no comments or history.
  - [ ] Expiry with a 7 day default.
  - [ ] Revocation is immediate and plain.
- **Test plan:** permission tests (create, revoke, use a revoked link), integration (guest view contents).
- **Sources:** our design.
- **Baseline:** `[ ]` no guest link path.
- **Arabic and RTL:** The guest view renders in the page's own direction; the unavailable page is translated.

### DSG-2901 What a guest can see and cannot

- **Parent / sub-features:** child of DSG-2900, children DSG-2901.1 (content), DSG-2901.2 (blocks), DSG-2901.3 (leaks)
- **What it does:** Defines exactly which blocks render for a guest, so a shared page cannot leak data through a widget that assumes a signed in reader.
- **Rules and edge cases:**
  - 1. Blocks render only if their data source is public to the workspace, otherwise they render a placeholder with the block title.
  - 2. A block whose data would reveal a person, such as a task assignee list or a comment count, renders its placeholder form for guests.
  - 3. Charts render with data only when the source is public; otherwise a placeholder names the block.
  - 4. An embed inside a guest page renders only if its source page also has a guest link; otherwise it renders a placeholder (DSG-2700 rules apply).
  - 5. The guest page never shows the workspace name, member count or any navigation.
  - 6. A preview block never renders for a guest (MKT-2303 rule 3).
  - 7. A test asserts that the guest render path cannot read a private data source.
- **Data:** guest render allowlist per block type.
- **API and events:** none.
- **UI:** placeholder forms for restricted blocks.
- **Repo placement:** page renderer, access checks.
- **Dependencies:** DSG-2900, DSG-2705.
- **Acceptance:**
  - [ ] Placeholders for non public sources.
  - [ ] Person revealing blocks placeholder for guests.
  - [ ] Embeds need their own guest link.
  - [ ] No workspace identity shown.
- **Test plan:** permission tests per block type, unit (render path data access).
- **Sources:** our design.
- **Baseline:** `[ ]` no guest render rules.
- **Arabic and RTL:** Placeholder text translated; page direction preserved.

### DSG-2902 Guest links and the page's own styling

- **Parent / sub-features:** child of DSG-2900, children DSG-2902.1 (theme), DSG-2902.2 (chrome), DSG-2902.3 (limits)
- **What it does:** Shows a guest page in the page's own theme without exposing workspace branding or navigation, so a shared page looks intentional.
- **Rules and edge cases:**
  - 1. The guest view uses the page's theme tokens, so typography and colour match what the owner sees.
  - 2. A custom workspace logo is not shown unless the owner enables it for the link, and the default is off.
  - 3. The guest view has no sidebar, breadcrumb, search or workspace switcher (DSG-1600 does not apply).
  - 4. A page in free layout keeps its layout for guests; a grid page reflows at the guest's viewport (DSG-2506, DSG-900).
  - 5. The footer shows a plain line naming the page title and the link's expiry when one is set.
  - 6. A theme whose fonts are not available to guests falls back to a system font, and the fallback is noted in the share settings.
  - 7. The guest view never loads a marketplace plugin's code, only its styles, so a guest page cannot run third party script.
- **Data:** per link branding flag.
- **API and events:** none.
- **UI:** a branding toggle in share settings.
- **Repo placement:** guest renderer, theme layer.
- **Dependencies:** DSG-2900, MKT-2300.
- **Acceptance:**
  - [ ] Page theme applied.
  - [ ] Logo off by default.
  - [ ] No workspace chrome.
  - [ ] No plugin code on guest pages.
- **Test plan:** visual check of a guest page in a custom theme, review (no script path).
- **Sources:** our design.
- **Baseline:** `[ ]` no guest renderer.
- **Arabic and RTL:** Guest page keeps the page's direction and language settings; the footer line is translated.

### DSG-2903 Expiry, access counts and the owner's view

- **Parent / sub-features:** child of DSG-2900, children DSG-2903.1 (counts), DSG-2903.2 (privacy), DSG-2903.3 (limits)
- **What it does:** Tells the owner how many times a link was opened and when it expires, without turning the link into a tracking tool.
- **Rules and edge cases:**
  - 1. The owner sees an open count per link and the last opened date, and nothing else.
  - 2. No IP address, device, location or referrer is recorded for a guest open.
  - 3. The count is incremented once per open request, and a page reload counts again; the label says opens, not visitors.
  - 4. Counts are kept while the link exists and for 30 days after revocation, then deleted.
  - 5. A link expiring is shown in the list as expired, with the date, and cannot be reactivated, only replaced.
  - 6. The owner cannot see which guest opened the link, and the app does not offer a way to ask.
  - 7. A test asserts the open record has no network or device fields.
- **Data:** open count and last opened date per link.
- **API and events:** none.
- **UI:** a link list with counts and expiry states.
- **Repo placement:** share settings, guest link records.
- **Dependencies:** DSG-2900.
- **Acceptance:**
  - [ ] Count and last opened only.
  - [ ] No IP, device or location.
  - [ ] Label says opens.
  - [ ] No reactivation of an expired link.
- **Test plan:** unit (record schema test), integration (open a link and read the count).
- **Sources:** our design.
- **Baseline:** `[ ]` no link counts.
- **Arabic and RTL:** Counts use locale digits; dates locale formatted; the list mirrors.

### DSG-2904 Guest links for a page tree

- **Parent / sub-features:** child of DSG-2900, children DSG-2904.1 (tree), DSG-2904.2 (navigation), DSG-2904.3 (limits)
- **What it does:** Lets an owner share a small set of pages as one link with simple navigation between them, without exposing the rest of the workspace.
- **Rules and edge cases:**
  - 1. A tree link covers at most 20 pages chosen explicitly by the owner.
  - 2. The guest sees a simple list of the included pages as the only navigation, in the order the owner set.
  - 3. A link from one included page to another included page works; a link to a page outside the set renders as plain text with the title removed.
  - 4. Child pages added to the tree after the link is created are not included unless the owner adds them.
  - 5. Removing a page from the tree makes it unavailable on the next request, and other pages are unaffected.
  - 6. The tree link has one expiry for the whole set, not per page.
  - 7. Search and in page navigation are absent from a tree link, since the set is small.
- **Data:** tree link with page list and order.
- **API and events:** none.
- **UI:** a page picker and order list in share settings.
- **Repo placement:** share settings, guest renderer.
- **Dependencies:** DSG-2900, DSG-2901.
- **Acceptance:**
  - [ ] 20 page cap.
  - [ ] Simple list navigation only.
  - [ ] Out of set links become plain text.
  - [ ] One expiry for the set.
- **Test plan:** integration (create a tree link and walk it), unit (out of set link handling).
- **Sources:** our design.
- **Baseline:** `[ ]` no tree links.
- **Arabic and RTL:** Navigation list mirrors; titles keep their own direction.

### DSG-2905 Telling the owner what a guest link exposes

- **Parent / sub-features:** child of DSG-2900, children DSG-2905.1 (review), DSG-2905.2 (wording), DSG-2905.3 (no approval)
- **What it does:** Shows the owner, before the link is created, what a guest will and will not see, so a shared page is a decision and not a surprise.
- **Rules and edge cases:**
  - 1. The create dialog lists what is included and what is hidden, in two short lists.
  - 2. It names any block that will render as a placeholder because its data is not public.
  - 3. It states the expiry that will apply and that anyone with the link can open it.
  - 4. The owner confirms once; there is no second confirmation and no implied approval later.
  - 5. The wording never says a link is private or secure; it says anyone with the link can view the page.
  - 6. Changing the scope of an existing link shows the same review again, because the exposure changed.
  - 7. The review text is checked by the same prohibited claims test used elsewhere in this folder.
- **Data:** review text and computed inclusion lists.
- **API and events:** none.
- **UI:** a review step in the create dialog.
- **Repo placement:** share settings.
- **Dependencies:** DSG-2900, DSG-2901.
- **Acceptance:**
  - [ ] Two lists, included and hidden.
  - [ ] Placeholder blocks named.
  - [ ] Anyone with the link wording.
  - [ ] Review shown again on scope change.
- **Test plan:** UI (create flow), copy review, integration (scope change).
- **Sources:** our design.
- **Baseline:** `[ ]` no review step.
- **Arabic and RTL:** Review lists translated; block titles keep their own direction.

### DSG-2906 Revoking every guest link at once

- **Parent / sub-features:** child of DSG-2900, children DSG-2906.1 (bulk), DSG-2906.2 (effect), DSG-2906.3 (limits)
- **What it does:** Gives a page owner and a workspace admin one action to revoke all guest links, for the moment when sharing needs to stop immediately.
- **Rules and edge cases:**
  - 1. A page owner can revoke every link on their page in one action, with the count stated first.
  - 2. A workspace admin can revoke every guest link in the workspace, with the count stated first and a typed confirmation.
  - 3. Revocation is immediate on the next request; there is no grace window.
  - 4. Revoked links are listed for 30 days with their revocation time, so an owner can see what was cut.
  - 5. Bulk revocation never deletes pages or changes permissions.
  - 6. A bulk revocation is recorded in the workspace audit log with the actor and count.
  - 7. A revoked link's URL is never reused for a new link, so an old URL cannot come back to life.
- **Data:** revocation records, audit entry.
- **API and events:** links revoked event.
- **UI:** a bulk revoke action in share settings and admin settings.
- **Repo placement:** share settings, admin settings.
- **Dependencies:** DSG-2900.
- **Acceptance:**
  - [ ] Owner and admin bulk revoke with counts.
  - [ ] Immediate effect.
  - [ ] Revoked list kept 30 days.
  - [ ] URLs never reused.
- **Test plan:** integration (revoke and open an old link), unit (URL non reuse), audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no bulk revoke.
- **Arabic and RTL:** Confirmation text translated; counts use locale digits.
