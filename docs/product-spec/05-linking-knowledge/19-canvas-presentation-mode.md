# 05.19 Canvas presentation mode

Walking through a canvas as a sequence: frames, order, transitions, presenter controls and handouts. This is a viewing mode over a canvas, not a slide editor; deck editing belongs to lane 06 and the presentations of other lanes.

Research: `../research/miro-inventory-03.md` (presentation mode), `../research/tldraw-inventory-02.md` (frames and camera), `../research/excalidraw-inventory-01.md` (frames and export). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `canvases` (line 1323) has no frame order or presentation state. The canvas view has pan and zoom only.

### KNW-330 [ ] Frames as steps

- **Parent / sub-features:** parent KNW-330. Children .1 frame, .2 order, .3 title.
- **What it does:** A frame on a canvas marks a region that can be a step in a walkthrough.
- **Rules and edge cases:**
  1. A frame is a rectangle with a name of up to 80 characters and an order number.
  2. Frames are ordered by an explicit list, with new frames added at the end.
  3. A reorder list in the side panel supports drag and a move up and move down action.
  4. A node belongs to a frame if its center lies inside it; moving a frame moves its nodes.
  5. Nested frames are not allowed; a frame cannot be placed inside another.
  6. Deleting a frame keeps its nodes and removes the step.
  7. A canvas can hold up to 100 frames.
  8. A frame without a name shows Step and its number.
- **Data:** `canvas_frames(canvas_id, frame_id, name, x, y, w, h, position)`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/canvases/[id]/frames`; emits `canvas.frames.changed`.
- **UI:** a frame tool and an order list.
- **Repo placement:** `apps/web/src/components/canvas/Frames.tsx` (new).
- **Dependencies:** KNW-020.
- **Acceptance:**
  - [ ] No nested frames.
  - [ ] Deleting a frame keeps nodes.
  - [ ] Limit is 100.
- **Test plan:** containment test; order test.
- **Sources:** `../research/miro-inventory-03.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Frame names keep script; the order list mirrors.

### KNW-331 [ ] Present mode controls

- **Parent / sub-features:** parent KNW-330. Children .1 start, .2 move, .3 exit.
- **What it does:** Present mode shows one frame at a time and moves between them.
- **Rules and edge cases:**
  1. Start opens full screen on the first frame, or the current frame if one is selected.
  2. Next and previous use the arrow keys, Page keys and click zones at the edges, and Space moves forward.
  3. A progress indicator shows the step number and the total.
  4. Escape exits and returns to the canvas at the viewport it had before.
  5. The camera moves to the frame fitted with a 5 percent margin.
  6. Pan and zoom are disabled in present mode unless the presenter turns on free look.
  7. A laser pointer is a held key and is not saved.
  8. The present mode works without any pointer, using keys only.
- **Data:** none.
- **API and events:** none; client mode.
- **UI:** a full screen view with a progress bar.
- **Repo placement:** `apps/web/src/components/canvas/PresentMode.tsx` (new).
- **Dependencies:** KNW-330.
- **Acceptance:**
  - [ ] Escape restores the viewport.
  - [ ] Free look is off by default.
  - [ ] Keys alone work.
- **Test plan:** step test; exit test; key test.
- **Sources:** `../research/miro-inventory-03.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Next and previous arrows swap in RTL so right arrow means previous when the order runs right to left.

### KNW-332 [ ] Transitions and motion

- **Parent / sub-features:** parent KNW-330. Children .1 kinds, .2 duration, .3 reduced motion.
- **What it does:** Camera moves between frames use a small fixed set of transitions.
- **Rules and edge cases:**
  1. Transitions are none, glide and fade, with glide as default.
  2. Duration is 300 ms by default and can be set from 0 to 1000 ms in steps of 100.
  3. Reduced motion forces none, whatever the setting.
  4. The transition setting is per canvas.
  5. A glide longer than 2 canvas widths uses fade to avoid fast motion.
  6. Audio is never played by transitions.
  7. The setting shows a preview of one transition.
  8. Transition choice does not affect export.
- **Data:** `canvases.transition`, `transition_ms`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/canvases/[id]`.
- **UI:** a transition setting.
- **Repo placement:** `packages/core/src/canvas/transitions.ts` (new).
- **Dependencies:** KNW-331.
- **Acceptance:**
  - [ ] Reduced motion forces none.
  - [ ] Long glides use fade.
  - [ ] Duration is bounded.
- **Test plan:** motion preference test; bound test.
- **Sources:** `../research/miro-inventory-03.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Direction of glide follows the order of frames, not text direction.

### KNW-333 [ ] Presenter notes and timer

- **Parent / sub-features:** parent KNW-330. Children .1 notes, .2 timer, .3 view.
- **What it does:** Each frame can hold notes that only the presenter sees, and a timer.
- **Rules and edge cases:**
  1. Notes are plain text up to 2000 characters per frame.
  2. Notes show in a presenter panel and never in the audience view or exports.
  3. A timer counts up from start and can be set to a target time that turns the display to amber at 80 percent and red at 100 percent, with words in addition to color.
  4. The timer pauses with a key and resets on request.
  5. The presenter view opens in a second window and stays in step with the main one.
  6. If the second window closes, notes show in a side panel.
  7. Notes are stored with the canvas and visible only to people with edit rights.
  8. Notes are included in a backup.
- **Data:** `canvas_frames.notes`. New migration, number assigned at implementation.
- **API and events:** part of frames route.
- **UI:** a presenter panel.
- **Repo placement:** `apps/web/src/components/canvas/PresenterView.tsx` (new).
- **Dependencies:** KNW-330, KNW-331.
- **Acceptance:**
  - [ ] Notes never reach the audience view.
  - [ ] Timer state has words.
  - [ ] Second window stays in step.
- **Test plan:** visibility test; timer test.
- **Sources:** `../research/miro-inventory-03.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Notes keep their direction; the timer digits follow the setting.

### KNW-334 [ ] Share a presentation view

- **Parent / sub-features:** parent KNW-330. Children .1 link, .2 follow, .3 limits.
- **What it does:** A person can share a read only presentation link and viewers can follow the presenter.
- **Rules and edge cases:**
  1. A presentation link opens present mode read only, and obeys the same share rules as the canvas.
  2. A viewer can follow the presenter step or switch to free look and return to following with one action.
  3. The presenter step is sent as a number only, no content, to followers.
  4. Followers over 50 get the step by polling every 5 seconds instead of a live channel.
  5. The link ends when the presenter stops sharing, and followers see a plain ended message.
  6. Private nodes and notes are never sent to viewers.
  7. A link expires after 24 hours by default and the presenter can extend it to 7 days.
  8. No viewer list is shown to followers.
- **Data:** `presentation_links(canvas_id, token, expires_at, step)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/canvases/[id]/present-link`; emits `canvas.present.started`.
- **UI:** a share action in present mode.
- **Repo placement:** `apps/web/src/lib/present-follow.ts` (new).
- **Dependencies:** KNW-330, KNW-332.
- **Acceptance:**
  - [ ] Only a step number is broadcast.
  - [ ] Links expire in 24 hours.
  - [ ] Private nodes are never sent.
- **Test plan:** broadcast payload test; expiry test.
- **Sources:** `../research/miro-inventory-03.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Ended message is translated.

### KNW-335 [ ] Handout and export of a walkthrough

- **Parent / sub-features:** parent KNW-330. Children .1 pdf, .2 images, .3 outline.
- **What it does:** A walkthrough can be exported as pages, images or a text outline.
- **Rules and edge cases:**
  1. PDF export places one frame per page at the frame aspect ratio, with the name as a heading.
  2. Image export writes one PNG per frame at 1x or 2x, named by order and name.
  3. Outline export writes a Markdown list with frame names, node text and notes only if the person opts in.
  4. Exports skip frames that are hidden.
  5. Large canvases export in a worker with progress and a cancel.
  6. An export is limited to 100 frames per run.
  7. Exports use the light theme unless the person picks dark.
  8. Fonts are embedded in the PDF so Arabic shapes correctly.
- **Data:** none.
- **API and events:** `POST /api/canvases/[id]/export-walkthrough`; emits `canvas.exported`.
- **UI:** an export dialog.
- **Repo placement:** `packages/core/src/canvas/export-walkthrough.ts` (new).
- **Dependencies:** KNW-330.
- **Acceptance:**
  - [ ] Notes are opt in.
  - [ ] Fonts are embedded.
  - [ ] Cancel works.
- **Test plan:** export fixture; PDF font test.
- **Sources:** `../research/miro-inventory-03.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Arabic text is shaped with a font that holds joining forms and is embedded in the file.
