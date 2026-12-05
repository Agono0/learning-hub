# 05.55 Heading links and section anchors

**Status:** reachable - `packages/core/src/knowledge/anchors.ts` exists and the import graph reaches it; `packages/core/tests/anchors.test.ts` imports it; not driven in a browser.

Links to a heading inside a note.

Research: `../research/obsidian-inventory-04-graph.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Notes and block ids are linkable; heading anchors are not specified.

### KNW-680 [ ] Anchor identity

- **Parent / sub-features:** parent KNW-680. Children .1 rules, .2 states, .3 errors.
- **What it does:** A heading anchor is derived from its text and a short id.
- **Rules and edge cases:**
  1. A heading anchor is derived from its text and a short id.
  2. Renaming a heading keeps the id so links stay valid.
  3. Duplicate headings have different ids.
  4. The link text shows the heading text.
  5. Anchors are created on demand.
  6. Maximum 200 anchors per note.
  7. Anchors are stored in the heading block.
  8. Anchors are not stored in the text.
- **Data:** `blocks.anchor_id`. New migration, number assigned at implementation.
- **API and events:** none.
- **UI:** heading menu Copy link.
- **Repo placement:** `packages/editor/src/anchors.ts` (new).
- **Dependencies:** wiki link syntax (05.14)
- **Acceptance:**
  - [ ] Rename keeps links.
  - [ ] 201st anchor is refused.
  - [ ] Duplicates are distinct.
- **Test plan:** anchor tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [x] rules 1 to 8 in `packages/core/src/knowledge/anchors.ts`: the anchor id is a hash of the heading block id so a rename keeps every link (rule 2) while the slug and link text follow the text (rules 1 and 4), two headings with the same text still differ because their blocks differ (rule 3), `assignAnchors` makes an anchor only when asked for (rule 5), refuses the 201st instead of truncating (rule 6), and returns a value about the block so nothing is written into the note text (rules 7 and 8). The spec names `packages/editor/src/anchors.ts`, but this repo has no `packages/editor` package, so the module lives with the other pure knowledge helpers in core. Labels are in the lane A4 catalog in EN and AR. [ ] the `blocks.anchor_id` column and its migration are not added. [ ] the heading menu item and the scroll-and-focus behaviour of KNW-681 are not built.
- **Arabic and RTL:** Heading text keeps direction.

### KNW-681 [ ] Opening an anchor link

- **Parent / sub-features:** parent KNW-680. Children .1 rules, .2 states, .3 errors.
- **What it does:** The note opens scrolled to the heading.
- **Rules and edge cases:**
  1. The note opens scrolled to the heading.
  2. The heading is focused for keyboard users.
  3. A missing anchor opens the note with a notice.
  4. A heading under a collapsed toggle expands it.
  5. Private notes show the lock.
  6. Opening is one history entry.
  7. The highlight follows reduced motion rules.
  8. Screen readers hear the heading level.
- **Data:** none.
- **API and events:** none.
- **UI:** scroll and focus.
- **Repo placement:** `apps/web/src/components/editor/AnchorScroll.tsx` (new).
- **Dependencies:** passage links (05.52)
- **Acceptance:**
  - [ ] Collapsed toggle expands.
  - [ ] Missing anchor shows notice.
  - [ ] Focus lands on heading.
- **Test plan:** scroll tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Scroll works in mirrored layout.

### KNW-682 [ ] Autocomplete for headings

- **Parent / sub-features:** parent KNW-680. Children .1 rules, .2 states, .3 errors.
- **What it does:** Typing a note link then a hash opens a heading list.
- **Rules and edge cases:**
  1. Typing a note link then a hash opens a heading list.
  2. The list shows up to 10 headings with level.
  3. Filter is by text.
  4. Selecting inserts the anchor link.
  5. Notes with no headings show a message.
  6. Private notes are not offered.
  7. Keyboard navigation works.
  8. Results are cached for 60 seconds.
- **Data:** none.
- **API and events:** `GET /api/notes/[id]/headings`.
- **UI:** inline list.
- **Repo placement:** `packages/editor/src/heading-complete.ts` (new).
- **Dependencies:** wiki link syntax (05.14)
- **Acceptance:**
  - [ ] 10 results max.
  - [ ] Private not offered.
  - [ ] Empty shows message.
- **Test plan:** complete tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** List mirrors.

### KNW-683 [ ] Anchors in export

- **Parent / sub-features:** parent KNW-680. Children .1 rules, .2 states, .3 errors.
- **What it does:** Markdown export writes the heading text link form.
- **Rules and edge cases:**
  1. Markdown export writes the heading text link form.
  2. Web export writes id attributes.
  3. Round trip keeps anchor ids when present.
  4. Links to missing anchors are listed.
  5. Duplicates are numbered consistently.
  6. Anchors from imported markdown are created on first link.
  7. The report counts anchors.
  8. Private notes export as locked.
- **Data:** none.
- **API and events:** export routes.
- **UI:** report.
- **Repo placement:** `packages/core/src/knowledge/anchor-export.ts` (new).
- **Dependencies:** link round trip (05.35)
- **Acceptance:**
  - [ ] Round trip keeps ids.
  - [ ] Missing listed.
  - [ ] Counts exact.
- **Test plan:** export tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Id attributes are ASCII.

### KNW-684 [ ] Backlinks to headings

- **Parent / sub-features:** parent KNW-680. Children .1 rules, .2 states, .3 errors.
- **What it does:** Backlinks show which heading a link targets.
- **Rules and edge cases:**
  1. Backlinks show which heading a link targets.
  2. The panel can group by heading.
  3. Counts per heading are exact.
  4. Headings with no links are not listed.
  5. A deleted heading shows linked passages as missing in the source.
  6. The panel is read only.
  7. Hidden notes are excluded.
  8. Filter by heading is available.
- **Data:** none new.
- **API and events:** `GET /api/notes/[id]/backlinks?by=heading`.
- **UI:** grouped panel.
- **Repo placement:** `apps/web/src/components/knowledge/HeadingBacklinks.tsx` (new).
- **Dependencies:** relation edges (05.40)
- **Acceptance:**
  - [ ] Group counts exact.
  - [ ] Deleted heading marks missing.
  - [ ] Hidden excluded.
- **Test plan:** backlink tests.
- **Sources:** `../research/obsidian-inventory-04-graph.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Panel mirrors.
