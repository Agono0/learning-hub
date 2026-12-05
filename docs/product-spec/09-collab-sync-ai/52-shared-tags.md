# 09.52 Shared tags in a workspace

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (notes, decks, no workspace tag table), COL-031 (roles and permission matrix), COL-120 to COL-125 (shared search), COL-190 (bounds per shared surface). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A workspace of many pages needs shared labels so members find the same things. Tags are shared vocabulary, so who may create, rename and merge them needs stating.

### COL-550 What a shared tag is

- **Parent / sub-features:** parent COL-120, children COL-550.1 to COL-550.3
- **What it does:** Defines a workspace tag and how it attaches to content.
- **Rules and edge cases:**
  1. A tag has a name of 1 to 40 characters, compared case-insensitively and with surrounding spaces removed (proposal).
  2. A tag attaches to pages and decks, at most 20 tags per item (proposal).
  3. Two tags whose names match after normalizing are the same tag.
  4. A member with edit access on an item can add or remove tags on it.
  5. A tag name cannot contain commas, because commas separate tags in input.
  6. A test asserts the normalizing rule, the 20 cap and the comma refusal.
- **Data:** tag rows (workspace, name, normalized_name) and item links; two new tables, new migration, number assigned at implementation.
- **API and events:** `POST /api/items/:id/tags`; event `tag.attached`.
- **UI:** a tag field on the page and deck header.
- **Repo placement:** `packages/core/src/tags/model.ts` (new).
- **Dependencies:** COL-120, COL-031.
- **Acceptance:**
  - [ ] Names normalize.
  - [ ] The 20 cap holds.
  - [ ] Editors can attach and remove.
  - [ ] Commas are refused.
- **Test plan:** unit tests per rule; a normalizing test.
- **Sources:** none external; limits are our proposals.
- **Baseline:** [ ] No tag model exists.
- **Arabic and RTL:** Tag names keep their own direction; Arabic diacritics and tatweel are ignored when comparing (proposal).

### COL-551 Who manages the tag list

- **Parent / sub-features:** parent COL-550, children COL-551.1 to COL-551.2
- **What it does:** States who may rename, merge and delete tags.
- **Rules and edge cases:**
  1. Renaming a tag changes it on every item at once and needs owner access.
  2. Merging two tags moves all links to the kept tag and needs owner access.
  3. Deleting a tag removes its links and never the items.
  4. A member without owner access can request a rename, which the owner sees as a task.
  5. A merge cannot be undone as one step; it is recorded so links can be re-created from the record (HIS-510).
  6. A test asserts the three owner-only actions and the item safety of delete.
- **Data:** none.
- **API and events:** `PATCH /api/tags/:id`; events `tag.renamed`, `tag.merged`, `tag.deleted`.
- **UI:** a tag manager screen for owners.
- **Repo placement:** `packages/core/src/tags/manage.ts` (new).
- **Dependencies:** COL-550, COL-031, HIS-510.
- **Acceptance:**
  - [ ] Rename, merge and delete need an owner.
  - [ ] Delete keeps items.
  - [ ] Requests reach owners.
  - [ ] Merges are recorded.
- **Test plan:** unit tests per action; a role test.
- **Sources:** none external.
- **Baseline:** [ ] No tag management exists.
- **Arabic and RTL:** The manager lists names in their own direction.

### COL-552 Tags a reader cannot see

- **Parent / sub-features:** parent COL-550, children COL-552.1 to COL-552.2
- **What it does:** States how tags respect item permissions.
- **Rules and edge cases:**
  1. A tag shows on an item only to members who can read the item.
  2. Tag counts in the manager count items the viewer can read, not all items.
  3. Filtering by a tag returns only readable items (COL-121).
  4. A tag attached only to items a member cannot read does not appear in that member's list.
  5. An owner sees full counts.
  6. A test asserts per-viewer counts and the hidden tag.
- **Data:** none.
- **API and events:** read paths filter by viewer; no new event.
- **UI:** counts next to tags in the filter.
- **Repo placement:** `packages/core/src/tags/visibility.ts` (new).
- **Dependencies:** COL-550, COL-121.
- **Acceptance:**
  - [ ] Counts are per viewer.
  - [ ] Hidden-only tags are hidden.
  - [ ] Filters return readable items only.
  - [ ] Owners see full counts.
- **Test plan:** unit tests with two roles.
- **Sources:** none external.
- **Baseline:** [ ] No tag visibility rule exists.
- **Arabic and RTL:** Counts use Western digits.

### COL-553 Tags in import and export

- **Parent / sub-features:** parent COL-550, children COL-553.1 to COL-553.2
- **What it does:** States how tags travel with content.
- **Rules and edge cases:**
  1. Export writes tags as a list in the JSON sidecar and as front matter in Markdown (COL-051).
  2. Import creates missing tags and matches existing ones by normalized name.
  3. An import that would exceed 20 tags on an item keeps the first 20 and reports the rest.
  4. A tag created by import records the importer as creator.
  5. Notion import maps its tags the same way (COL-050).
  6. A test asserts the matching rule and the overflow report.
- **Data:** none.
- **API and events:** import and export paths; no new event.
- **UI:** an import report line for dropped tags.
- **Repo placement:** `packages/core/src/tags/portability.ts` (new).
- **Dependencies:** COL-550, COL-051, COL-050.
- **Acceptance:**
  - [ ] Export carries tags in both forms.
  - [ ] Import matches by normalized name.
  - [ ] Overflow is reported.
  - [ ] Importer is the creator.
- **Test plan:** unit tests per path; an overflow test.
- **Sources:** none external.
- **Baseline:** [ ] Export and import carry no tags.
- **Arabic and RTL:** Front matter keeps tag text in its own direction.

### COL-554 Tag suggestions from the assistant

- **Parent / sub-features:** parent COL-550, children COL-554.1 to COL-554.2
- **What it does:** States how the assistant proposes tags without applying them.
- **Rules and edge cases:**
  1. The assistant proposes up to 5 existing tags for a page the member can edit (COL-040).
  2. It proposes a new tag only if no existing tag fits, and marks it as new.
  3. Nothing applies until the member accepts each one.
  4. It reads only content the member can read (COL-100).
  5. A workspace with AI off shows no suggestions (COL-134).
  6. A test asserts no auto-apply and the new-tag marker.
- **Data:** none.
- **API and events:** `POST /api/ai/tag-suggest`; no new event.
- **UI:** a suggestion row with accept buttons.
- **Repo placement:** `packages/core/src/tags/suggest.ts` (new).
- **Dependencies:** COL-550, COL-040, COL-100, COL-134.
- **Acceptance:**
  - [ ] At most 5 suggestions.
  - [ ] New tags are marked.
  - [ ] Nothing auto-applies.
  - [ ] AI off hides the row.
- **Test plan:** unit tests per rule; a permission test.
- **Sources:** none external; the 5 cap is our proposal.
- **Baseline:** [ ] No tag suggestion exists.
- **Arabic and RTL:** Suggestions follow the page language.

### COL-555 Tag limits per workspace

- **Parent / sub-features:** parent COL-550, children COL-555.1 to COL-555.2
- **What it does:** States the bound on the tag list.
- **Rules and edge cases:**
  1. A workspace holds at most 500 tags (proposal).
  2. At 450 the manager warns and suggests a merge review.
  3. At 500 new tag creation is refused with the count; attaching existing tags still works.
  4. Unused tags older than 90 days are listed for owners, never deleted automatically.
  5. The limits appear in the quotas screen (COL-240).
  6. A test asserts the warning, the refusal and the no-auto-delete rule.
- **Data:** none.
- **API and events:** none.
- **UI:** a warning banner in the manager.
- **Repo placement:** `packages/core/src/tags/limits.ts` (new).
- **Dependencies:** COL-550, COL-240, COL-190.
- **Acceptance:**
  - [ ] The cap is 500.
  - [ ] The warning shows at 450.
  - [ ] Creation is refused at the cap.
  - [ ] Unused tags are listed, not deleted.
- **Test plan:** unit tests per threshold.
- **Sources:** none external; all numbers are our proposals.
- **Baseline:** [ ] No tag limits exist.
- **Arabic and RTL:** Counts use Western digits.
