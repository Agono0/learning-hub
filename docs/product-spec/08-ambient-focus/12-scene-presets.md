# 08.12 Ambient focus: scenes and quick switching

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/ambient-scene-catalog.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/ambient/SceneScreen.tsx` and `apps/web/src/components/ambient/SceneAudioControl.tsx`, `packages/core/src/focus-soundscape.ts`, `apps/web/app/focus/page.tsx` and the study room worker in `apps/worker/src/study-room.ts`. Everything below is our design unless a Sources line says otherwise.

### AMB-1200 What a scene is

- **Parent / sub-features:** child of AMB-010, children AMB-1200.1 (contents), AMB-1200.2 (scope), AMB-1200.3 (defaults)
- **What it does:** A scene bundles the ambient screen settings with a soundscape and a timer preset, so one action sets up a whole working environment.
- **Rules and edge cases:**
  - 1. A scene holds: ambient content sources (AMB-1100), background, motion and dim settings, a soundscape with its volume, and a timer preset (duration, breaks, chime).
  - 2. A scene never holds a task, a note body or a plan; those belong to the session, so a scene can be reused without leaking yesterday's task.
  - 3. Scenes are per user and sync across devices as whole documents.
  - 4. The user has at most 12 scenes, with the first three created by default (Deep work, Reading, Wind down).
  - 5. A scene is applied atomically: either every part applies or none does, with a reason when part of it cannot (a missing soundscape, for example).
  - 6. Applying a scene while a session runs changes the environment but never restarts or shortens the timer; the timer part applies to the next session.
  - 7. Every scene stores a `lastUsedAt` for ordering only, never for behavior.
- **Data:** `AmbientScene` document with the parts above and `schemaVersion`.
- **API and events:** events `scene.applied` with scene id.
- **UI:** scene cards with a small preview of background and soundscape name.
- **Repo placement:** core `packages/core/src/ambient/scene.ts` (new), `packages/core/src/focus-soundscape.ts` (extended for scene references).
- **Dependencies:** AMB-010, AMB-1100, AMB-100.
- **Acceptance:**
  - [ ] Scene contains no task or note content.
  - [ ] Apply is atomic with a reason on failure.
  - [ ] Timer never changes mid session.
  - [ ] Limit of 12 enforced.
- **Test plan:** unit (apply atomicity with a missing soundscape), UI (apply during a session), handler (limit).
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/focus-soundscape.ts` models a soundscape; a scene bundling screen, sound and timer does not exist.
- **Arabic and RTL:** Scene names keep their own direction; the default three are translated, not transliterated.

### AMB-1201 Quick switching from the soundscape bar

- **Parent / sub-features:** child of AMB-1200, children AMB-1201.1 (switcher), AMB-1201.2 (keyboard), AMB-1201.3 (undo)
- **What it does:** The soundscape bar gains a scene switcher that lists scenes with a shortcut per scene, applies one in a single action and offers undo for 10 seconds.
- **Rules and edge cases:**
  - 1. The switcher opens from the bar with a click or a shortcut and lists scenes in the user's order.
  - 2. Each scene can have a shortcut, assigned in the switcher; conflicts are refused with the scene that already holds the key.
  - 3. Applying a scene shows a 10 second undo toast that restores the previous scene exactly, including volume.
  - 4. The switcher shows which scene is active and marks a scene that is only partly applicable.
  - 5. Switching scenes crossfades audio over 400 ms and never plays two soundscapes at once (AMB-1003).
  - 6. The switcher is keyboard navigable with arrow keys and Enter, and Escape closes it without applying.
  - 7. The switcher never starts or stops a session; it only changes the environment.
- **Data:** scene order, shortcut map, active scene id.
- **API and events:** events `scene.applied` with source `bar`.
- **UI:** a compact popover from `SoundscapeBar.tsx` with scene rows and shortcut hints.
- **Repo placement:** `apps/web/src/components/ambient/SceneAudioControl.tsx` (extended), shortcut handling via `apps/web/src/lib/shortcut-overrides.ts`.
- **Dependencies:** AMB-1200, AMB-1003.
- **Acceptance:**
  - [ ] Shortcut conflicts are refused.
  - [ ] Undo restores volume exactly.
  - [ ] Keyboard navigation works fully.
  - [ ] Switching never touches the session.
- **Test plan:** UI (switcher, shortcuts, undo), unit (shortcut conflict check).
- **Sources:** our design.
- **Baseline:** `[x]` corrected 2026-12-02: `SoundscapeBar.tsx` does not exist in this repo and never did (`git log --all` has no add or delete for it). The scene audio control that does exist is `apps/web/src/components/ambient/SceneAudioControl.tsx`, mounted at `apps/web/src/components/ambient/SceneScreen.tsx:226` and reading `scene.mixer`; scene switching across the four slots is `packages/core/src/ambient/scene-catalog.ts` with the stored boundaries.
- **Arabic and RTL:** The popover mirrors and shortcut hints use the platform's key names; scene names keep their own direction.

### AMB-1202 Scene export and import

- **Parent / sub-features:** child of AMB-1200, children AMB-1202.1 (file), AMB-1202.2 (validation), AMB-1202.3 (assets)
- **What it does:** A scene can be exported as a small JSON file and imported by another user, with background images and sound packs referenced by name rather than embedded.
- **Rules and edge cases:**
  - 1. The file holds settings only, under 16 KB; it never embeds images or audio.
  - 2. A background image is referenced by its content hash and name; on import, if the image is missing, the scene falls back to the theme gradient and says so.
  - 3. A soundscape that references a sound pack the importer does not have falls back to silence with a notice, never to a different pack.
  - 4. Import validates `schemaVersion` and rejects unknown fields with their names.
  - 5. Import never overwrites; it creates a new scene named after the file with a numeric suffix.
  - 6. The import report lists what applied, what fell back and why.
  - 7. Imported scenes are marked once in the scene list until the user opens them.
- **Data:** `SceneExport` schema with references and hashes.
- **API and events:** events `scene.imported` with fallback count.
- **UI:** export action in the scene menu and an import flow with a report.
- **Repo placement:** core `packages/core/src/ambient/scene.ts` (extended).
- **Dependencies:** AMB-1200, AMB-1104.
- **Acceptance:**
  - [ ] No binary content in the file.
  - [ ] Missing image falls back to the gradient.
  - [ ] Missing pack falls back to silence, never a substitute.
  - [ ] Import never overwrites.
- **Test plan:** unit (import with missing image and pack), UI (full flow), manual script (import a scene on a second device).
- **Sources:** our design.
- **Baseline:** `[ ]` no scene export.
- **Arabic and RTL:** The file records the scene's direction setting; names round trip with their own direction.

### AMB-1203 Time of day defaults

- **Parent / sub-features:** child of AMB-1200, children AMB-1203.1 (slots), AMB-1203.2 (override), AMB-1203.3 (no surprise)
- **What it does:** The user can bind a scene to a time window (morning, afternoon, evening, night) so opening the ambient screen picks the right scene without a click.
- **Rules and edge cases:**
  - 1. Four slots with editable times, defaulting to 06:00, 12:00, 18:00 and 22:00 in the user's time zone.
  - 2. A scene bound to a slot applies only when the user opens the ambient screen fresh, never during a running session.
  - 3. Manual selection overrides the slot for the rest of the day until the next slot boundary.
  - 4. The screen shows the slot name once when it changes the scene, then fades the notice.
  - 5. Slots never start a session or play audio on their own; the app must already be open.
  - 6. If no scene is bound to the current slot, the last used scene stays.
  - 7. Slot boundaries respect the device time zone and update if the zone changes.
- **Data:** `sceneSchedule` mapping slot to scene id, slot times.
- **API and events:** none.
- **UI:** a slot editor with four time fields and a scene picker each.
- **Repo placement:** ambient scene module, settings screen.
- **Dependencies:** AMB-1200, AMB-1105.
- **Acceptance:**
  - [ ] No automatic audio or session start.
  - [ ] Manual override lasts until the next boundary.
  - [ ] Zone change updates boundaries.
  - [ ] Unbound slot keeps the last scene.
- **Test plan:** unit (slot resolution across midnight and zone change), manual script (cross a boundary with the screen open).
- **Sources:** our design.
- **Baseline:** `[ ]` no scene scheduling.
- **Arabic and RTL:** Slot times use locale digits and the 12 or 24 hour choice from AMB-1102; the editor mirrors.

#### AMB-1203 landable unit: editable slot boundaries (built 2026-12-01)

Built on 2026-12-01 on lane A6's line. The write-up below is kept as the record of what was decided; the last line names where each piece landed. What exists on lane A6's line, in PR #512 and not yet on main: the four slots and the scene bound to each (`scene_slots`, migration 304, `packages/db/src/schema.ts`, with the binding route at `apps/web/src/server/handlers/scenes/slots`), and a slot picker in the ambient UI on a further unmerged branch. What exists nowhere: the boundaries are fixed constants, so rule 1 ("four slots with editable times") and the acceptance line "zone change updates boundaries" have nothing to edit or re-resolve.

**Proposed storage.** One column on the existing `scene_slots` table in `packages/db/src/schema.ts`:

- `startMinute: integer('start_minute').notNull().default(360)` - minutes from local midnight, 0 to 1439. NOT NULL with a default so the rows already written by migration 304 stay valid without a backfill pass.

**Proposed migration** (one id, from the lane that owns the next free number):

1. `ALTER TABLE scene_slots ADD COLUMN start_minute INTEGER NOT NULL DEFAULT 360;`
2. `UPDATE scene_slots SET start_minute = 720 WHERE slot = 'afternoon';`
3. `UPDATE scene_slots SET start_minute = 1080 WHERE slot = 'evening';`
4. `UPDATE scene_slots SET start_minute = 1320 WHERE slot = 'night';`

Additive and idempotent; the four defaults are the spec's 06:00, 12:00, 18:00 and 22:00. A database with no `scene_slots` rows is unaffected.

**Semantics to implement with it.**

- Boundaries are device-local minutes, never UTC: a zone change re-resolves the current slot without rewriting any row, which is what the acceptance line asks for.
- The four values must stay strictly increasing; equality or a value outside 0-1439 is rejected at the editor and in core, because a unique index cannot express ordering.
- Resolution sorts the slots by `startMinute` and wraps at midnight, so `night` (1320) runs until the `morning` boundary on the next day.
- A boundary edit never starts a session and never plays audio (rule 5); it changes which scene the next fresh open picks.

**Test plan.** Core unit: resolution at each boundary, one minute either side, across midnight, and after a zone change with unchanged rows. Repo test: an edit round-trips, and an out-of-order boundary is refused. Manual: cross a boundary with the screen open.

**Why a migration rather than a cheaper store.** This is the part a reviewer should be able to challenge, so here is the case in both directions.

- A registry setting with device scope (`ambient.slot.boundaries`, stored in localStorage through `apps/web/src/lib/settings-store.ts`) needs no migration at all and would be honest today, because the app is effectively single-device for this feature. Its cost is a two-store split: the slot-to-scene binding is a database row and the boundary would be a browser value, so the same account on two devices could disagree about which scene a slot means, and the settings sync layer does not exist yet.
- A constant table in core cannot be edited by the user, which is the feature.
- A file next to the process has no place in this app: there is no filesystem store for user state, and nothing would back it up or sync it.

The column wins on keeping one storage location and on being ready for the settings sync slice; the setting wins on cost tonight. If the lead prefers the setting, the entry above still stands except for the storage section, and the resolution rules move to core unchanged.
**Built as written.** Migration 330 (`packages/db/src/migrations/330-scene-slot-boundaries.ts`) adds `start_minute` and sets day, evening and night to 12:00, 18:00 and 22:00; the column is on `sceneSlots` in `packages/db/src/schema.ts`. Resolution is `slotForMinute`, `slotBoundariesValid` and `resolveSceneForSlotAtMinute` in `packages/core/src/ambient/scene-catalog.ts`, with the tests in `packages/core/tests/ambient-slot-boundaries.test.ts`. Reading and writing the four values is `listSceneSlotBoundaries` / `setSceneSlotBoundary` in `packages/db/src/repos/scenes.ts`, and the editor's endpoint is `PATCH /api/scenes/slots`, which refuses an out-of-order set with 400. The slot-to-scene binding and the editor UI stay as they were.

### AMB-1204 Scene in a shared room

- **Parent / sub-features:** child of AMB-1200, children AMB-1204.1 (host scene), AMB-1204.2 (guest view), AMB-1204.3 (conflict)
- **What it does:** In a study room the host's scene sets the shared audio and the room's visual theme, while each member keeps their own screen layout and volume.
- **Rules and edge cases:**
  - 1. The host's soundscape is the room's audio; guests hear it and cannot change it while the host owns audio.
  - 2. Each guest keeps their own ambient layout, dimming and motion settings; only the soundscape and room theme are shared.
  - 3. A guest can mute locally without leaving the room, and the host is not shown who muted.
  - 4. Audio ownership can be passed to another member; only one member owns audio at a time.
  - 5. When the host changes scene, guests get the new soundscape within 2 seconds with a crossfade and no interruption of their session.
  - 6. A guest whose device cannot play the pack hears silence with a notice and stays in the room.
  - 7. Leaving the room restores the guest's own last scene.
- **Data:** room state with `audioOwner`, `sceneId`; guest local overrides.
- **API and events:** room events `room.scene.changed`, `room.audio.owner.changed`.
- **UI:** room bar showing the scene name, the audio owner and a local mute.
- **Repo placement:** `apps/worker/src/study-room.ts` (extended), room client components.
- **Dependencies:** AMB-1200, AMB-800.
- **Acceptance:**
  - [ ] Only one audio owner at a time.
  - [ ] Guest layout settings stay local.
  - [ ] Scene change reaches guests within 2 seconds.
  - [ ] Leaving restores the guest's scene.
- **Test plan:** handler (audio ownership transfer), manual script (two devices in one room, host changes scene).
- **Sources:** our design.
- **Baseline:** `[~]` `apps/worker/src/study-room.ts` exists with room state; scene sharing is not implemented.
- **Arabic and RTL:** Room bar labels are translated; scene names keep their own direction.

### AMB-1205 Reset and cleanup

- **Parent / sub-features:** child of AMB-1200, children AMB-1205.1 (reset), AMB-1205.2 (delete), AMB-1205.3 (assets)
- **What it does:** A scene can be reset to its defaults or deleted, and deleting a scene cleans up the assets only it used, without touching anything shared.
- **Rules and edge cases:**
  - 1. Reset restores the scene's default settings but keeps its name, order and shortcuts.
  - 2. Delete asks once, naming the scene, and is undoable for 10 seconds.
  - 3. A background image used only by the deleted scene is removed from local storage; an image used by another scene stays.
  - 4. Deleting the active scene falls back to the default Deep work scene.
  - 5. Sound packs are never deleted with a scene, because packs are shared across scenes and rooms.
  - 6. Reset and delete never touch session history or stats.
  - 7. Deleting a scene bound to a time slot clears that binding.
- **Data:** scene list, asset reference counts.
- **API and events:** events `scene.deleted`, `scene.reset`.
- **UI:** reset and delete in the scene menu with an undo toast.
- **Repo placement:** ambient scene module, local storage layer.
- **Dependencies:** AMB-1200, AMB-1202.
- **Acceptance:**
  - [ ] Reset keeps name and order.
  - [ ] Delete is undoable for 10 seconds.
  - [ ] Shared images are never deleted.
  - [ ] Sound packs survive deletion.
- **Test plan:** unit (reference counting), UI (delete with undo), manual script (delete a scene sharing an image).
- **Sources:** our design.
- **Baseline:** `[ ]` no scene lifecycle.
- **Arabic and RTL:** Confirmation text names the scene with its own direction; the toast mirrors.

### AMB-1206 Scene names, order and limits

- **Parent / sub-features:** child of AMB-1200, children AMB-1206.1 (naming), AMB-1206.2 (order), AMB-1206.3 (duplicates)
- **What it does:** Scene names are short, unique and sortable by hand, and duplicate names are refused rather than silently suffixed.
- **Rules and edge cases:**
  - 1. Names are 1 to 40 characters after trimming, and must be unique per user, case insensitive.
  - 2. A duplicate name is refused with the existing scene named, not auto-renamed.
  - 3. Order is a manual position field; drag to reorder and keyboard reorder with the same result.
  - 4. New scenes are appended at the end.
  - 5. The limit of 12 scenes is enforced in the UI and on the server, with the message naming the limit.
  - 6. Names may contain any script and emoji; the display truncates at the card width with a tooltip for the full name.
  - 7. Renaming never changes the scene id, so shortcuts and slot bindings survive.
- **Data:** scene `name`, `position`.
- **API and events:** events `scene.renamed`.
- **UI:** inline rename on the card and drag handles.
- **Repo placement:** ambient scene module.
- **Dependencies:** AMB-1200.
- **Acceptance:**
  - [ ] Uniqueness is case insensitive.
  - [ ] Order works with mouse and keyboard.
  - [ ] Limit enforced server side.
  - [ ] Rename keeps id.
- **Test plan:** unit (name validation, ordering), UI (drag and keyboard reorder).
- **Sources:** our design.
- **Baseline:** `[ ]` no scene naming model.
- **Arabic and RTL:** Names are stored as typed and never normalized to a script; sorting is by position only, so no locale collation surprises.
