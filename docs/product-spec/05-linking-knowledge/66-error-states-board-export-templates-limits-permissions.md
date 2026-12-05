# 05.66 Error and state detail for board export, templates, limits and permissions

Per state and per error detail that deepens KNW-074, KNW-075, KNW-076 and KNW-077. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-02-canvas.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- KNW-074, 075, 076 and 077 give the main rules; refusal and failure states are not written out.

### KNW-820 [ ] Export format rules

- **Parent / sub-features:** deepens KNW-074. Children .1 rules, .2 states, .3 errors.
- **What it does:** PNG renders at 1x, 2x or 3x with a cap of 16 million pixels and a refusal that names the computed size, per KNW-074 rule 1.
- **Rules and edge cases:**
  1. PNG renders at 1x, 2x or 3x with a cap of 16 million pixels and a refusal that names the computed size, per KNW-074 rule 1.
  2. SVG embeds non system fonts as outlines and images as data URIs up to 8 MB total, per rule 2.
  3. Over 8 MB of images the export stops with a message and offers PDF.
  4. PDF paginates with 10 percent overlap and a frame label per page, per rule 3.
  5. JSON export keeps unknown imported fields, per rule 4.
  6. A transparent background applies to PNG and SVG only.
  7. An empty selection scope is refused with a message.
  8. Scale options above the cap are disabled in the dialog with the reason.
- **Data:** none new.
- **API and events:** `POST /api/canvas/[id]/export`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/export.ts` (new).
- **Dependencies:** KNW-074
- **Acceptance:**
  - [ ] Over cap refused with size.
  - [ ] PDF has frame labels.
  - [ ] Unknown fields kept.
- **Test plan:** export tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-821 [ ] Export job states

- **Parent / sub-features:** deepens KNW-074. Children .1 rules, .2 states, .3 errors.
- **What it does:** Export runs off the main thread with progress, per KNW-074 rule 6.
- **Rules and edge cases:**
  1. Export runs off the main thread with progress, per KNW-074 rule 6.
  2. Cancel leaves no partial file.
  3. A failure names the step that failed and keeps the board unchanged.
  4. File names come from the board title sanitized with a timestamp suffix on collision, per rule 7.
  5. Denied page card titles and out of scope data are never included, per rule 5.
  6. Options are remembered per board as defaults.
  7. A job that runs over 60 seconds shows a still working note.
  8. A second export while one runs queues behind it.
- **Data:** none new.
- **API and events:** job id then download.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/export-worker.ts` (new).
- **Dependencies:** KNW-074
- **Acceptance:**
  - [ ] Cancel leaves no file.
  - [ ] Denied titles excluded.
  - [ ] Name sanitized.
- **Test plan:** job tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-822 [ ] Template use states

- **Parent / sub-features:** deepens KNW-075. Children .1 rules, .2 states, .3 errors.
- **What it does:** Using a template copies the board independently, per KNW-075 rule 1.
- **Rules and edge cases:**
  1. Using a template copies the board independently, per KNW-075 rule 1.
  2. Placeholder text is selected on first open and nodes are marked, per rule 2.
  3. A fill remaining placeholders check warns before export.
  4. Built in templates are versioned and an update never changes existing boards, per rule 3.
  5. The gallery shows category chips and a thumbnail.
  6. A failed copy leaves no half board and shows the reason.
  7. The new board title defaults to the template title.
  8. Using a template emits one create event.
- **Data:** none new.
- **API and events:** `POST /api/canvas/from-template`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/from-template.ts` (new).
- **Dependencies:** KNW-075
- **Acceptance:**
  - [ ] Edits never touch template.
  - [ ] Update leaves old boards.
  - [ ] Failed copy leaves nothing.
- **Test plan:** template tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-823 [ ] Personal templates and limits

- **Parent / sub-features:** deepens KNW-075. Children .1 rules, .2 states, .3 errors.
- **What it does:** Saving asks whether to include content or strip to structure, per KNW-075 rule 4.
- **Rules and edge cases:**
  1. Saving asks whether to include content or strip to structure, per KNW-075 rule 4.
  2. Template boards carry no page card references, per rule 5.
  3. A template over 200 nodes is refused with a message, per rule 6.
  4. A personal template name is unique per user.
  5. Deleting a template never changes boards made from it.
  6. A user may keep up to 30 personal templates.
  7. The 31st is refused with the limit.
  8. The table is a new migration, number assigned at implementation if not yet created.
- **Data:** none new.
- **API and events:** `GET /api/canvas/templates`.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/templates.ts` (new).
- **Dependencies:** KNW-075
- **Acceptance:**
  - [ ] Structure only strips content.
  - [ ] Over 200 refused.
  - [ ] 31st refused.
- **Test plan:** personal template tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-824 [ ] Board performance degradation

- **Parent / sub-features:** deepens KNW-076. Children .1 rules, .2 states, .3 errors.
- **What it does:** A drag on a 1,000 node board holds 50 frames per second on the reference profile and may drop text rendering, per KNW-076 rule 1.
- **Rules and edge cases:**
  1. A drag on a 1,000 node board holds 50 frames per second on the reference profile and may drop text rendering, per KNW-076 rule 1.
  2. Below 50 percent zoom text and shadows are not drawn, per rule 2.
  3. Above 2,000 nodes offscreen nodes are culled.
  4. A board over 5,000 nodes opens read only naming the limit and offering export, per rule 4.
  5. The read only message appears once per open.
  6. Level of detail changes are not animated.
  7. The budgets are labeled proposals.
  8. A frame drop below 30 fps for 3 seconds shows a hint to reduce nodes.
- **Data:** none new.
- **API and events:** none.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/canvas/lod.ts` (new).
- **Dependencies:** KNW-076
- **Acceptance:**
  - [ ] 5001 nodes opens read only.
  - [ ] Text dropped below 50 percent.
  - [ ] Culling above 2,000.
- **Test plan:** perf tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-825 [ ] Board save and history limits

- **Parent / sub-features:** deepens KNW-076. Children .1 rules, .2 states, .3 errors.
- **What it does:** Saving sends only changed nodes and a patch over 500 nodes is split into chunks of 500 with progress, per KNW-076 rule 3.
- **Rules and edge cases:**
  1. Saving sends only changed nodes and a patch over 500 nodes is split into chunks of 500 with progress, per KNW-076 rule 3.
  2. One canvas.updated is emitted per chunk with a sequence number.
  3. A failed chunk is retried and later chunks wait, so order holds.
  4. Undo history drops the oldest steps over 40 MB and the UI promises no count, per rule 5.
  5. Thumbnails are generated lazily and cached by board version, per rule 6.
  6. A board list paginates at 50 with a stable sort by last edited, per rule 7.
  7. A chunk failing twice shows an error and keeps changes locally.
  8. Sequence gaps are detected and trigger a full resync.
- **Data:** none new.
- **API and events:** chunked patch endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/patch-chunks.ts` (new).
- **Dependencies:** KNW-076
- **Acceptance:**
  - [ ] Chunks of 500.
  - [ ] Oldest undo dropped.
  - [ ] Stale thumbnail never shown.
- **Test plan:** chunk tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-826 [ ] Board permission levels

- **Parent / sub-features:** deepens KNW-077. Children .1 rules, .2 states, .3 errors.
- **What it does:** View only viewers can pan, zoom, search, present and export visible content but not edit or comment, per KNW-077 rule 1.
- **Rules and edge cases:**
  1. View only viewers can pan, zoom, search, present and export visible content but not edit or comment, per KNW-077 rule 1.
  2. Commenters add pins that stay attached to the node id, per rule 2.
  3. Editors add, move and delete nodes but not change sharing, delete the board or empty trash, per rule 3.
  4. A locked board is read only for everyone until unlocked, per rule 6.
  5. An action not allowed shows a disabled control with the reason.
  6. A permission lost mid edit stops the next write with a notice.
  7. Edits made before loss are kept.
  8. Emits canvas.permission.changed on sharing changes.
- **Data:** none new.
- **API and events:** page permission check.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/permissions.ts` (new).
- **Dependencies:** KNW-077
- **Acceptance:**
  - [ ] Editor cannot share.
  - [ ] Lock beats owner.
  - [ ] Lost permission stops write.
- **Test plan:** permission tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### KNW-827 [ ] Board sharing and export policy

- **Parent / sub-features:** deepens KNW-077. Children .1 rules, .2 states, .3 errors.
- **What it does:** A board shared with a group shows the group name and revoking takes effect on next sync with a warning to current editors, per KNW-077 rule 4.
- **Rules and edge cases:**
  1. A board shared with a group shows the group name and revoking takes effect on next sync with a warning to current editors, per KNW-077 rule 4.
  2. Export policy is allow or owner only, and the dialog explains when unavailable, per rule 5.
  3. Denied access gives the same response whether the board exists or not, per rule 7.
  4. A share link cannot probe ids.
  5. Changing export policy applies to open sessions at next request.
  6. Policy is stored as export_policy on the board.
  7. Policy changes are in the audit event catalog.
  8. A viewer sees only the policy result, never the owner reasoning.
- **Data:** none new.
- **API and events:** page permission tables.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/canvas/export-policy.ts` (new).
- **Dependencies:** KNW-077
- **Acceptance:**
  - [ ] Same response for missing.
  - [ ] Owner only blocks viewers.
  - [ ] Group revoke warns editors.
- **Test plan:** policy tests.
- **Sources:** `../research/obsidian-inventory-02-canvas.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
