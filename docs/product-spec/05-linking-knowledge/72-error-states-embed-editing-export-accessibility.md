# 05.72 Error and state detail for embed editing, embed export and embed accessibility

Per state and per error detail that deepens KNW-126, KNW-127 and KNW-128. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/notion-inventory-02-blocks.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-126, 127 and 128 give the main rules; placeholder, depth and fallback states are not written out.

### KNW-880 [ ] Embed conversion rules

- **Parent / sub-features:** deepens KNW-126. Children .1 rules, .2 states, .3 errors.
- **What it does:** Toggling embed on a mention keeps target and display text, per KNW-126 rule 1.
- **Rules and edge cases:**
  1. Toggling embed on a mention keeps target and display text, per KNW-126 rule 1.
  2. Undo of a conversion restores the previous form with options and anchor, per rule 2.
  3. Converting an embed whose target was deleted keeps the placeholder form and never becomes text silently, per rule 5.
  4. A conversion is one undo entry, per rule 7.
  5. Converting to a mention drops display options and keeps the anchor.
  6. Converting back restores the saved options when undone within the session.
  7. A conversion on a block the user cannot edit is refused with the reason.
  8. A conversion failing on the server restores the old form.
- **Data:** none new.
- **API and events:** block patch.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/embeds/convert.ts` (new).
- **Dependencies:** KNW-126
- **Acceptance:**
  - [ ] Toggle keeps target.
  - [ ] Deleted target keeps placeholder.
  - [ ] Undo restores options.
- **Test plan:** convert tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-881 [ ] Embed move, duplicate and drag

- **Parent / sub-features:** deepens KNW-126. Children .1 rules, .2 states, .3 errors.
- **What it does:** Moving an embed keeps target and options and the backlink follows the block, per KNW-126 rule 3.
- **Rules and edge cases:**
  1. Moving an embed keeps target and options and the backlink follows the block, per KNW-126 rule 3.
  2. Duplicating a page keeps embeds on the same targets, per rule 4.
  3. Dragging a sidebar page card creates a mention and a modifier creates an embed with the modifier named in the hint, per rule 6.
  4. A bulk paste of ten embeds is ten undo entries, per rule 7.
  5. A drop of a card for a page in another workspace is refused with a message.
  6. A drop onto a locked page is refused.
  7. Dragging an embed into its own target page is refused as a cycle.
  8. The drop hint changes with the modifier key state.
- **Data:** none new.
- **API and events:** block patch.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/embed-drop.ts` (new).
- **Dependencies:** KNW-126
- **Acceptance:**
  - [ ] Backlink follows block.
  - [ ] Modifier makes embed.
  - [ ] Self target refused.
- **Test plan:** drop tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-882 [ ] Embed export resolution

- **Parent / sub-features:** deepens KNW-127. Children .1 rules, .2 states, .3 errors.
- **What it does:** Markdown export inlines embed content under a heading naming the source and a block embed inlines the block text, per KNW-127 rule 1.
- **Rules and edge cases:**
  1. Markdown export inlines embed content under a heading naming the source and a block embed inlines the block text, per KNW-127 rule 1.
  2. HTML and PDF inline the rendered content with the source title as caption, per rule 2.
  3. Export stops at depth three and writes a plain mention beyond it, per rule 3.
  4. A cycle stops at the cycle point and writes the mention form, per rule 5.
  5. A locked embed exports as a line stating the content was not available with no title, per rule 4.
  6. A deleted target exports as a line stating it was deleted.
  7. Inlined content respects the export scope.
  8. Heading levels of inlined content are demoted by one.
- **Data:** none new.
- **API and events:** export endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/export/embeds.ts` (new).
- **Dependencies:** KNW-127
- **Acceptance:**
  - [ ] Depth three stops.
  - [ ] Locked has no title.
  - [ ] Cycle terminates.
- **Test plan:** resolution tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-883 [ ] Embed export report and print

- **Parent / sub-features:** deepens KNW-127. Children .1 rules, .2 states, .3 errors.
- **What it does:** The report counts resolved and stopped embeds, per KNW-127 rule 7.
- **Rules and edge cases:**
  1. The report counts resolved and stopped embeds, per KNW-127 rule 7.
  2. Print follows HTML export and never prints an empty frame, per rule 6.
  3. A stopped embed lists the reason as depth, cycle, locked or deleted.
  4. The report holds counts and reasons and never titles of locked pages.
  5. A print of a page with a view embed prints the rows up to the 200 element cap.
  6. A print of a canvas embed prints the shapes without card text.
  7. The report is part of the export zip as a text file.
  8. A total export size over 200 MB after inlining is refused with the count.
- **Data:** none new.
- **API and events:** export endpoints.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/export/embed-report.ts` (new).
- **Dependencies:** KNW-127
- **Acceptance:**
  - [ ] Counts shown.
  - [ ] No empty frame in print.
  - [ ] Reasons listed.
- **Test plan:** report tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-884 [ ] Embed assistive rules

- **Parent / sub-features:** deepens KNW-128. Children .1 rules, .2 states, .3 errors.
- **What it does:** An embed frame is a region named with the target title and anchor kind, per KNW-128 rule 1.
- **Rules and edge cases:**
  1. An embed frame is a region named with the target title and anchor kind, per KNW-128 rule 1.
  2. The edit at source action is the first focusable element and content follows, per rule 2.
  3. A locked or deleted placeholder is announced with its state and one action, per rule 3.
  4. Headings of an embedded page demote by one level, per rule 4.
  5. A media embed uses the asset alt text and a video without captions says so, per rule 7.
  6. The region label never contains a locked title.
  7. Focus order follows the document order.
  8. Collapsing a frame keeps the region label.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/embeds/EmbedFrame.tsx` (new).
- **Dependencies:** KNW-128
- **Acceptance:**
  - [ ] Region named.
  - [ ] Headings demoted.
  - [ ] Locked title not exposed.
- **Test plan:** a11y tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-885 [ ] Embed RTL and Arabic rules

- **Parent / sub-features:** deepens KNW-128. Children .1 rules, .2 states, .3 errors.
- **What it does:** In RTL the frame header and action mirror and the content keeps the source direction, per KNW-128 rule 5.
- **Rules and edge cases:**
  1. In RTL the frame header and action mirror and the content keeps the source direction, per KNW-128 rule 5.
  2. Arabic content keeps diacritics and uses a font with full coverage first, per rule 6.
  3. A left to right source embedded in an RTL page keeps left to right text with the frame mirrored.
  4. Mixed direction titles in the region label are bidi isolated.
  5. Numbers in captions use the user digit setting.
  6. The demoted heading numbering follows the page direction.
  7. Scrollbars inside the frame follow the page direction.
  8. Mirroring never changes the stored embed options.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/embeds/embed-rtl.ts` (new).
- **Dependencies:** KNW-128
- **Acceptance:**
  - [ ] Header mirrors.
  - [ ] Source direction kept.
  - [ ] Options unchanged.
- **Test plan:** rtl tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
