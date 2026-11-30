# 04.82 State and error detail for page description, badge row, tree identity and share identity

Per state and per error detail that deepens PGS-185, PGS-186, PGS-187 and PGS-188. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/notion-inventory-02-blocks.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-185 to 188 give the main rules; paste, badge priority, tooltip and preview leak states are not written out.

### PGS-960 [ ] Description input and fallback

- **Parent / sub-features:** deepens PGS-185. Children .1 rules, .2 states, .3 errors.
- **What it does:** The description is one line capped at 200 grapheme clusters without newlines, per PGS-185 rule 1.
- **Rules and edge cases:**
  1. The description is one line capped at 200 grapheme clusters without newlines, per PGS-185 rule 1.
  2. A paste with newlines keeps the first line and says so, per rule 1.
  3. With no description, previews use the first paragraph marked derived and the fallback is never written to the field, per rule 2.
  4. The fallback never shows under the title, per rule 3.
  5. Clearing the field restores the derived fallback in previews.
  6. Over the cap the field refuses input and shows the count.
  7. Arabic text is never cut inside a letter join, per rule 7.
  8. A save failure keeps the typed text.
- **Data:** none new.
- **API and events:** PATCH page description.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/description.ts` (new).
- **Dependencies:** PGS-185
- **Acceptance:**
  - [ ] First line kept.
  - [ ] Fallback not stored.
  - [ ] Cluster count.
- **Test plan:** description tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-961 [ ] Search, share and export use

- **Parent / sub-features:** deepens PGS-185. Children .1 rules, .2 states, .3 errors.
- **What it does:** Search weights the description above the body and shows it as snippet when present, per PGS-185 rule 4.
- **Rules and edge cases:**
  1. Search weights the description above the body and shows it as snippet when present, per PGS-185 rule 4.
  2. A share preview uses the description or derived paragraph and the dialog says which, per rule 5.
  3. Export frontmatter includes the description and print includes it when the setting says, per rule 6.
  4. A description with markup is stored as plain text.
  5. A description change reindexes within one second.
  6. An empty description writes no frontmatter key.
  7. Export escapes colons and quotes in the value.
  8. Import restores the description and trims to the cap with a note.
- **Data:** none new.
- **API and events:** search and export endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/description-use.ts` (new).
- **Dependencies:** PGS-185
- **Acceptance:**
  - [ ] Higher weight.
  - [ ] Dialog states source.
  - [ ] Import trims with note.
- **Test plan:** use tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-962 [ ] Badge priority and wrapping

- **Parent / sub-features:** deepens PGS-186. Children .1 rules, .2 states, .3 errors.
- **What it does:** At most three badges show ordered draft, offline, failed sync, lock, share, template and the rest go to the information panel, per PGS-186 rule 1.
- **Rules and edge cases:**
  1. At most three badges show ordered draft, offline, failed sync, lock, share, template and the rest go to the information panel, per PGS-186 rule 1.
  2. Every badge is a localized word plus an icon, per rule 2.
  3. A badge never covers the title on a narrow viewport and the row wraps below, per rule 7.
  4. A page with no badges shows no empty row, per rule 8.
  5. The overflow count is stated as and 2 more.
  6. The order is stable when states change.
  7. Badge words are in the accessible name.
  8. A hidden badge is reachable from the panel.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/badges.ts` (new).
- **Dependencies:** PGS-186
- **Acceptance:**
  - [ ] Max three.
  - [ ] Word plus icon.
  - [ ] No empty row.
- **Test plan:** badge tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-963 [ ] Badge states and actions

- **Parent / sub-features:** deepens PGS-186. Children .1 rules, .2 states, .3 errors.
- **What it does:** The sync badge has synced, syncing and failed and failed opens detail with the reason, per PGS-186 rule 3.
- **Rules and edge cases:**
  1. The sync badge has synced, syncing and failed and failed opens detail with the reason, per PGS-186 rule 3.
  2. The lock badge opens the lock detail naming the locker with unlock or request, per rule 4.
  3. The share badge appears only with a share link or non private permission and opens the share panel, per rule 5.
  4. The draft badge appears only for a never saved page and goes away on first save without a toast, per rule 6.
  5. A failed sync reason is one sentence.
  6. A lock by a deleted user says the locker is unavailable.
  7. Removing the last share removes the badge on the next read.
  8. State changes are announced politely.
- **Data:** none new.
- **API and events:** badge endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/badge-states.ts` (new).
- **Dependencies:** PGS-186
- **Acceptance:**
  - [ ] Failed opens reason.
  - [ ] Locker named.
  - [ ] Draft gone on save.
- **Test plan:** badge state tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-964 [ ] Tree truncation and tooltip

- **Parent / sub-features:** deepens PGS-187. Children .1 rules, .2 states, .3 errors.
- **What it does:** Truncation puts an ellipsis at the end and never in the middle, per PGS-187 rule 1.
- **Rules and edge cases:**
  1. Truncation puts an ellipsis at the end and never in the middle, per PGS-187 rule 1.
  2. Rows that look the same keep distinguishing characters or are marked similar with full titles in the tooltip, per rule 2.
  3. The tooltip shows full title, description and parent path and opens on focus and after 500 ms hover, per rule 3.
  4. A long Arabic title truncates at a grapheme boundary with the ellipsis at the logical end, per rule 4.
  5. The tooltip closes on Escape.
  6. The tooltip never covers the row.
  7. A title with only spaces shows the untitled label.
  8. Tooltip text is the accessible description.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/tree-truncate.ts` (new).
- **Dependencies:** PGS-187
- **Acceptance:**
  - [ ] End ellipsis.
  - [ ] Similar marked.
  - [ ] Opens on focus.
- **Test plan:** truncate tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-965 [ ] Tree icon, badges and forced colors

- **Parent / sub-features:** deepens PGS-187. Children .1 rules, .2 states, .3 errors.
- **What it does:** The icon is a fixed 16 px box so no glyph shifts the title, per PGS-187 rule 5.
- **Rules and edge cases:**
  1. The icon is a fixed 16 px box so no glyph shifts the title, per PGS-187 rule 5.
  2. Only lock and failed sync badges show in the tree, per rule 6.
  3. Forced colors keeps selected and current markers through border and text weight, per rule 7.
  4. A missing icon glyph shows the default letter square.
  5. A wide emoji is scaled into the box.
  6. The badges keep their words in the accessible name.
  7. Row height does not change with a badge.
  8. Selected and current states are announced.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/tree-identity.ts` (new).
- **Dependencies:** PGS-187
- **Acceptance:**
  - [ ] Icon box fixed.
  - [ ] Only two badges.
  - [ ] Markers in forced colors.
- **Test plan:** tree identity tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-966 [ ] Preview and favicon states

- **Parent / sub-features:** deepens PGS-188. Children .1 rules, .2 states, .3 errors.
- **What it does:** A share preview uses title, description or derived paragraph and cover and omits the workspace name on a public link, per PGS-188 rule 1.
- **Rules and edge cases:**
  1. A share preview uses title, description or derived paragraph and cover and omits the workspace name on a public link, per PGS-188 rule 1.
  2. A page with no cover gets a generated card with title and workspace mark and never a broken image, per rule 2.
  3. The favicon is generated at 32 and 180 px, cached per page and regenerated when the icon changes, per rule 3.
  4. A preview request for a private page without a token returns 404, per rule 6.
  5. A card with a very long title cuts at a word boundary.
  6. An Arabic card renders in its own direction.
  7. A favicon generation failure falls back to the app icon.
  8. A cache entry older than the icon is never served.
- **Data:** none new.
- **API and events:** preview endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/preview.ts` (new).
- **Dependencies:** PGS-188
- **Acceptance:**
  - [ ] No broken image.
  - [ ] 404 without token.
  - [ ] Regenerated on icon change.
- **Test plan:** preview tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-967 [ ] Export frontmatter and cover files

- **Parent / sub-features:** deepens PGS-188. Children .1 rules, .2 states, .3 errors.
- **What it does:** An export writes title, description, icon, accent and cover and an import restores recognized fields and lists the others, per PGS-188 rule 4.
- **Rules and edge cases:**
  1. An export writes title, description, icon, accent and cover and an import restores recognized fields and lists the others, per PGS-188 rule 4.
  2. A cover exports as a file beside the Markdown with a relative path, per rule 5.
  3. A built-in icon name exports as the name and falls back to a neutral icon when unknown on import with a note, per rule 7.
  4. A missing cover file on import leaves the cover empty with a note.
  5. A cover path outside the export folder is refused.
  6. Two pages with the same cover file name get unique names.
  7. Import never overwrites an existing page identity without confirmation.
  8. The export report counts fields restored and skipped.
- **Data:** none new.
- **API and events:** export endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/identity-export.ts` (new).
- **Dependencies:** PGS-188
- **Acceptance:**
  - [ ] Fields restored and listed.
  - [ ] Relative cover path.
  - [ ] Unknown icon noted.
- **Test plan:** identity export tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
