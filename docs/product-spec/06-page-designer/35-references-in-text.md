# 06.35 Page designer: references to pages and people in text

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx`, `packages/core/src/design-tokens/index.ts` and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise.

### DSG-3500 Linking a page from inside a sentence

- **Parent / sub-features:** child of DSG-2400, children DSG-3500.1 (insert), DSG-3500.2 (form), DSG-3500.3 (limits)
- **What it does:** Lets a user point at a page mid sentence by typing a few characters and picking from what they can see, instead of pasting a long URL.
- **Rules and edge cases:**
  - 1. Typing an opening bracket offers a picker of pages the user can read, filtered as they type.
  - 2. The picker searches titles only, not content, and shows the location path to tell similar titles apart.
  - 3. The inserted reference is stored as a page reference, not as a URL, so a page rename does not break it.
  - 4. A reference renders as the page's current title, so a renamed page reads correctly in old sentences.
  - 5. The picker never offers a page the user cannot read, and offers nothing from another workspace.
  - 6. Escape closes the picker without inserting anything, and the bracket stays as typed.
  - 7. A reference to the current page is allowed and renders as its own title, since a page may refer to itself.
- **Data:** page reference inside text.
- **API and events:** none.
- **UI:** an inline picker opened by a bracket.
- **Repo placement:** text model, block renderer.
- **Dependencies:** DSG-2400, DSG-3401.
- **Acceptance:**
  - [ ] Picker over readable pages only.
  - [ ] Stored as a reference, not a URL.
  - [ ] Renders the current title.
  - [ ] Escape inserts nothing.
- **Test plan:** integration (insert, rename the target, read the sentence), permission test (picker contents).
- **Sources:** our design.
- **Baseline:** `[ ]` no inline page references.
- **Arabic and RTL:** The inserted title renders in its own direction inside the sentence; the picker mirrors.

### DSG-3501 Naming a person in text

- **Parent / sub-features:** child of DSG-3500, children DSG-3501.1 (mention), DSG-3501.2 (resolution), DSG-3501.3 (limits)
- **What it does:** Lets a user name a workspace member in a page so the reference follows the person, without turning a page into a notification channel.
- **Rules and edge cases:**
  - 1. A mention is inserted from the same picker as a page, switched to people, and lists only members of the current workspace.
  - 2. A mention stores a member reference and renders the person's current display name.
  - 3. A mention does not notify the person. Notifying is a separate action in a comment, not in page text.
  - 4. A mention of someone who has left the workspace renders as their last known name in plain text, with no link.
  - 5. A mention is never resolved for a reader who cannot see the member list; they see the plain name instead.
  - 6. The picker never shows an email address, a handle or a role.
  - 7. A mention inside a guest page renders as plain text, because a guest has no member list (DSG-2901 rules apply).
- **Data:** member reference inside text.
- **API and events:** none.
- **UI:** a people picker and rendered mentions.
- **Repo placement:** text model, block renderer.
- **Dependencies:** DSG-3500, DSG-2000.
- **Acceptance:**
  - [ ] Workspace members only.
  - [ ] No notification from a mention.
  - [ ] Departed members render as plain text.
  - [ ] Plain text for guests and for readers without the member list.
- **Test plan:** integration (mention, remove the member, read the page), permission test (guest page).
- **Sources:** our design.
- **Baseline:** `[ ]` no mentions.
- **Arabic and RTL:** Names keep their own direction; the picker mirrors.

### DSG-3502 When a referenced page is gone

- **Parent / sub-features:** child of DSG-3500, children DSG-3502.1 (states), DSG-3502.2 (wording), DSG-3502.3 (limits)
- **What it does:** Keeps a sentence readable when the page it points at is deleted, moved or no longer accessible to the reader.
- **Rules and edge cases:**
  - 1. A moved page's reference follows the redirect record and keeps working (DSG-2404 rule 5).
  - 2. A deleted page's reference renders the last known title as plain text, with no link and no strikethrough.
  - 3. A page the reader cannot open renders the title as plain text, so the sentence still reads and the reader learns nothing about the page's content.
  - 4. The author of the page sees a marker on a reference to a deleted page, so it can be fixed, and readers never see that marker.
  - 5. A reference is never replaced with a URL as a fallback, because a URL would leak the page's location.
  - 6. Restoring a deleted page makes its references live again, without the author doing anything (DSG-3003).
  - 7. The page header count of broken things (DSG-3000 rule 3) includes references to deleted pages, so they are findable.
- **Data:** reference state per mention of a page.
- **API and events:** none.
- **UI:** plain text rendering and an author only marker.
- **Repo placement:** block renderer, page service.
- **Dependencies:** DSG-3500, DSG-3003.
- **Acceptance:**
  - [ ] Moves followed.
  - [ ] Deleted renders as plain title.
  - [ ] Inaccessible renders as plain title with no leak.
  - [ ] Restore makes references live again.
- **Test plan:** integration (delete and restore a referenced page), permission test (reader without access).
- **Sources:** our design.
- **Baseline:** `[ ]` no reference state handling.
- **Arabic and RTL:** Titles keep their own direction; markers are translated.

### DSG-3503 References in exports and print

- **Parent / sub-features:** child of DSG-3500, children DSG-3503.1 (export), DSG-3503.2 (print), DSG-3503.3 (limits)
- **What it does:** Makes a reference still mean something on paper or in an exported file, where clicking is not possible.
- **Rules and edge cases:**
  - 1. In HTML export a reference to a page in the same export becomes a relative link; a reference to a page outside becomes the title in plain text.
  - 2. In PDF and print a reference renders the title in plain text, and a page number is added only when the target is in the same print job.
  - 3. In Markdown export a reference becomes a link to the page when the export includes it, otherwise the title in plain text.
  - 4. An exported mention of a person becomes their name in plain text, never a contact detail.
  - 5. No export writes a page id, an anchor or a URL for a reference whose target is not in the export.
  - 6. A reference to a page the exporter cannot read exports as the title in plain text, consistent with the view.
  - 7. The export dialog states that references are flattened where the target is not included.
- **Data:** export rendering per reference kind.
- **API and events:** none.
- **UI:** export dialog note.
- **Repo placement:** export renderers.
- **Dependencies:** DSG-3500, DSG-2800.
- **Acceptance:**
  - [ ] Relative links inside an export.
  - [ ] Page numbers in print when the target is included.
  - [ ] Plain names for people.
  - [ ] No ids or URLs for excluded targets.
- **Test plan:** export test (HTML, Markdown, PDF), visual check of a printed reference.
- **Sources:** our design.
- **Baseline:** `[ ]` no reference export handling.
- **Arabic and RTL:** Exported titles keep their own direction; page numbers use locale digits.

### DSG-3504 Reference counts and backlinks for pages

- **Parent / sub-features:** child of DSG-3500, children DSG-3504.1 (count), DSG-3504.2 (list), DSG-3504.3 (limits)
- **What it does:** Tells a page owner where their page is referred to, so they know what will read oddly if they delete or rename it.
- **Rules and edge cases:**
  - 1. The page menu shows a count of references from other pages, and lists them with the page title and a snippet.
  - 2. Only sources the reader can open are counted and listed, so the count matches what the reader sees.
  - 3. Mentions of people are not counted here; this is about pages referring to pages.
  - 4. Deleting a page with references asks for confirmation and names the count (DSG-3003 rules apply).
  - 5. The list updates within a few seconds of a new reference and says when it was last counted.
  - 6. A page with more than 100 references shows the first 100 with a count.
  - 7. Reference counts never affect search ranking or a page's position in navigation.
- **Data:** reference index.
- **API and events:** none.
- **UI:** a reference count and list in the page menu.
- **Repo placement:** reference index, page menu.
- **Dependencies:** DSG-3500, DSG-2402.
- **Acceptance:**
  - [ ] Count matches the visible list.
  - [ ] Delete confirmation names the count.
  - [ ] Staleness stated.
  - [ ] Never used for ranking.
- **Test plan:** integration (create references and read the list), permission test (unreadable source).
- **Sources:** our design.
- **Baseline:** `[ ]` no reference index.
- **Arabic and RTL:** The list mirrors; snippets keep their own direction.

### DSG-3505 References that cannot be resolved on purpose

- **Parent / sub-features:** child of DSG-3500, children DSG-3505.1 (plain), DSG-3505.2 (escape), DSG-3505.3 (limits)
- **What it does:** Lets a user write a bracket that looks like a reference without creating one, for text about syntax or for a literal title.
- **Rules and edge cases:**
  - 1. Pressing escape in the picker leaves the typed bracket as plain text, and the text stays plain afterwards.
  - 2. A reference can be turned back into plain text from the text menu, keeping the visible title as typed.
  - 3. Text pasted from outside never becomes a reference automatically, even if it looks like one.
  - 4. A code span or code block never contains a live reference, because code is literal.
  - 5. Turning a reference into plain text is one undo step and does not affect other references.
  - 6. A plain bracket is never converted later by a re-render or a migration.
  - 7. The help text says how to write a literal bracket in one sentence.
- **Data:** plain text versus reference marker.
- **API and events:** none.
- **UI:** a convert to plain text action and a help sentence.
- **Repo placement:** text model.
- **Dependencies:** DSG-3500, DSG-3402.
- **Acceptance:**
  - [ ] Escape leaves plain text.
  - [ ] Convert back to plain text works.
  - [ ] Paste never auto converts.
  - [ ] Code spans stay literal.
- **Test plan:** unit (round trip), manual script (paste a reference looking string), review (migration path).
- **Sources:** our design.
- **Baseline:** `[ ]` no plain text escape.
- **Arabic and RTL:** Brackets stay ASCII; the help sentence is translated.

### DSG-3506 What a reference does not do

- **Parent / sub-features:** child of DSG-3500, children DSG-3506.1 (no content), DSG-3506.2 (no permission), DSG-3506.3 (review)
- **What it does:** States that a reference points at a page and never copies it, grants access to it, or reveals anything about it to someone who cannot open it.
- **Rules and edge cases:**
  - 1. A reference never embeds content; embeds are a separate block type with their own access checks (DSG-2705).
  - 2. A reference never grants a reader access to the target page.
  - 3. A reference never shows a preview, a snippet or a block count of the target.
  - 4. A reference never reveals whether an inaccessible page exists; the title shown is only what the author typed or the last known title.
  - 5. A reference does not notify anyone, including the person named in a mention (DSG-3501 rule 3).
  - 6. A reference is not a shortcut for permissions and is never used to justify access in a support conversation.
  - 7. A test asserts the reference renderer performs no content read on the target page.
- **Data:** none.
- **API and events:** none.
- **UI:** help text in the text menu.
- **Repo placement:** block renderer, strings file.
- **Dependencies:** DSG-3500.
- **Acceptance:**
  - [ ] No embedded content.
  - [ ] No access granted.
  - [ ] No preview or count.
  - [ ] No target content read by the renderer.
- **Test plan:** unit (renderer read test), permission test (inaccessible target), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The help text is translated with the same limits.
