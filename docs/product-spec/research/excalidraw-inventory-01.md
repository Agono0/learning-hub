> EVIDENCE: Excalidraw, official docs only, no tests. MIT observed on a mutable HEAD, not frozen proof. Dedup ink and canvas primitives.

# Research chunk: Excalidraw (whiteboards & diagramming lane)

Product: Excalidraw (open-source virtual whiteboard + `@excalidraw/excalidraw` React component; hosted app at excalidraw.com)
License check (done first): **MIT** — full MIT text verified at https://github.com/excalidraw/excalidraw/blob/HEAD/LICENSE (retrieved 2026-11-29). Repo metadata also lists MIT (https://github.com/excalidraw/excalidraw, retrieved 2026-11-29). Docs/source reading permitted. No code copied into this chunk; behavior described in our own words.
Retrieval date for all sources below: **2026-11-29**. Nothing in this chunk was executed or tested; all API behavior is as stated by official sources.

## Sources (all official)

- S1. MIT LICENSE text — https://github.com/excalidraw/excalidraw/blob/HEAD/LICENSE
- S2. Repo README (features, tools, app features) — https://github.com/excalidraw/excalidraw
- S3. JSON Schema (.excalidraw file & clipboard format, `created` field semantics) — https://docs.excalidraw.com/docs/codebase/json-schema
- S4. Component props — https://docs.excalidraw.com/docs/@excalidraw/excalidraw/api/props
- S5. excalidrawAPI (imperative API; updateScene element example; captureUpdate) — https://plus.excalidraw.com/docs/sdk/excalidraw/api/props/excalidraw-api (mirror of docs.excalidraw.com SDK docs)
- S6. Utils (serialize/load helpers) — https://docs.excalidraw.com/docs/@excalidraw/excalidraw/api/utils
- S7. Export Utilities — https://docs.excalidraw.com/docs/@excalidraw/excalidraw/api/utils/export
- S8. Restore Utilities — https://docs.excalidraw.com/docs/@excalidraw/excalidraw/api/utils/restore
- S9. Frames (ordering/clipping) — https://docs.excalidraw.com/docs/codebase/frames
- S10. excalidraw-room (collaboration server, MIT, socket.io) — https://github.com/excalidraw/excalidraw-room
- S11. Blog: End-to-End Encryption in the Browser (2020-03-21) — https://blog.excalidraw.com/end-to-end-encryption/
- S12. Libraries site ("All the following libraries are under MIT License") — https://libraries.excalidraw.com/
- S13. excalidraw-libraries repo README (create/publish guidelines) — https://github.com/excalidraw/excalidraw-libraries
- S14. Blog: Enabling Translations (2020-04-16; i18n architecture + Crowdin workflow) — https://plus.excalidraw.com/blog/enabling-translations
- S15. Blog: One Year of Excalidraw (2021-01-01; translations/RTL history) — https://plus.excalidraw.com/blog/one-year-of-excalidraw
- S16. PR #1154 "Proper RTL support" (merged 2020-04-02) — https://github.com/excalidraw/excalidraw/pull/1154
- S17. Issue #1149 "i want to add arabic" (Crowdin Arabic; RTL UI discussion) — https://github.com/excalidraw/excalidraw/issues/1149
- S18. PR #1213 text alignment (RTL-motivated; alignment vs direction) — https://github.com/excalidraw/excalidraw/pull/1213
- S19. Marketplace (libraries; themes/plugins "coming soon") — https://marketplace.excalidraw.com/

---

## Mechanic 1: Infinite canvas and viewport model

- Behavior (S2): "Infinite canvas: zoom and pan without running out of room, with a minimap to find your way around."
- Coordinate model (S6): the scene is an unbounded 2D plane in scene coordinates; the viewport is a window onto it. The docs figure states the viewport's top-left corner sits at `(-scrollX, -scrollY)` in scene coordinates and at `(offsetLeft, offsetTop)` on the page, and zoom scales the content. Official conversion helpers:
  - `sceneCoordsToViewportCoords({sceneX, sceneY}, appState): {x, y}`
  - `viewportCoordsToSceneCoords({clientX, clientY}, appState): {x, y}`
- Scroll state (S4): `onScrollChange` fires with `(scrollX: number, scrollY: number)` when the canvas is scrolled. `detectScroll` prop (default `true`) makes Excalidraw recompute offsets when the nearest scrollable ancestor scrolls; if disabled the host must call `refresh()`.
- Grid (S3, S4): `appState.gridSize` (schema example value `20`); `gridModeEnabled` prop controls grid display and, when supplied, takes precedence over `initialData.appState.gridModeEnabled` and becomes fully host-controlled (user cannot toggle).
- Zoom limits (min/max zoom values): not stated in the fetched official pages — **[U]**.
- Navigation aid (S5): `scrollToContent` scrolls so that "the nearest element out of the elements supplied" is centered; defaults to all scene elements. `renderScrollbars` prop (default `false`) shows scrollbars.

## Mechanic 2: Scene data model and objects

- File format (S3): plaintext JSON. `.excalidraw` file top-level attributes: `type: "excalidraw"`, `version: number` (schema example `2`), `source` (app URL, e.g. `"https://excalidraw.com"`), `elements: []`, `appState: {}`, `files: {}`.
- Image/file storage (S3): `files` is `{ [fileId]: fileData }` where fileData has `mimeType`, `id`, `dataURL` (base64), `created` (epoch ms), `lastRetrieved` (epoch ms). File id default is an SHA-1 digest of the file (S4, `generateIdForFile` lets the host override id generation).
- Element attribute set (S5, official updateScene example for a rectangle): `type`, `version`, `versionNonce`, `isDeleted`, `id`, `fillStyle` (e.g. `"hachure"`), `strokeWidth`, `strokeStyle` (e.g. `"solid"`), `roughness`, `opacity` (0–100), `angle`, `x`, `y`, `strokeColor`, `backgroundColor`, `width`, `height`, `seed`, `groupIds: []`, `boundElements`, `locked`, `link`, `updated`, `roundness` (`{type: 3, value: 32}` in the example).
- Element `created` field (S3): every normalized element has `created: number | null`, the client wall-clock creation time in epoch ms; `null` = unknown. Semantics table from S3: new element → current time (unless supplied, including explicit `null`); duplicate/paste/insert-from-library → new time for the new instance; skeleton conversion with ID regeneration → new time per instance; restore/open/import → carried value preserved, missing becomes `null`; edit/type-change-retaining-ID/capture/undo/redo → preserved.
- Deletion model (S6, S5): deletion is soft — `isDeleted: true`. `getSceneElements()` returns non-deleted only; `getSceneElementsIncludingDeleted()` returns all. `getNonDeletedElements(elements)` helper exists. `serializeAsJSON` removes deleted elements and most AppState properties from output.
- Versioning (S8, S5): elements carry `version` + `versionNonce`; `restoreElements` with `localElements` supplied makes existing restored elements reuse `version` (and increment it) and regenerate `versionNonce`, so hosts using version to detect updates do not disregard re-imported elements. `getSceneVersion(elements)` returns the current scene version (S6).
- Custom host data (S4): each element accepts an optional `customData: Record<string, any>` for arbitrary host metadata; settable via `initialData`, `updateScene`, `updateLibrary`.
- Clipboard format (S3): copying elements puts JSON of `type: "excalidraw/clipboard"` on the clipboard, same element schema but **without** `appState` (differs in attributes from the file format).
- Element links (S4): elements have a `link` field; `generateLinkForSelection(id, "element" | "group")` lets the host override link generation, and `onLinkOpen(element, event)` lets the host intercept navigation (call `event.preventDefault()` to route internally; example distinguishes ctrl/meta-click new tab, shift-click new window).
- Restore/validation (S8): `restoreElements` / `restore` / `restoreAppState` / `restoreLibraryItems` normalize imported data, filling defaults for missing attributes. Options: `refreshDimensions` (recalculate text element dimensions; default `false`; docs warn it is costly and suggest disabling "if you restore elements in tight loops, such as during collaboration"), `repairBindings` (ensures no container references a nonexistent bound-text id and no bound text references a nonexistent container id), `normalizeIndices` (normalizes fractional indices "to prevent possible issues caused by using stale (too old, too long) indices").
- Element types/tools (S2): rectangle, diamond, ellipse, arrow, line, free-draw, text, sticky notes (frame variant), frames, web embeds, laser pointer, eraser, images (droppable, croppable). Arrow features: binding to shapes, labeled arrows, elbow arrows. Keyboard flowcharting: Ctrl/Cmd+arrow adds the next node; Alt+arrow moves between nodes. Paste a Mermaid definition → editable shapes; paste spreadsheet data → bar/line/radar chart.
- Edge case (S9): the editor still functions if frame ordering is wrong, but elements "may not be rendered and clipped correctly" and the renderer relies on the ordering for performance.

## Mechanic 3: Frames (containers)

- Ordering (S9): frame children must come first in the elements array, immediately followed by the frame element itself; other elements sit between frame groups. The renderer uses this for clipping and performance.
- Clipping (S9): frame children are clipped to the frame and cannot be hit (selected, hovered, box- or lasso-selected) outside it.
- Arrow exception (S9): arrows (with labels) are never clipped, so they can connect across frames. An arrow belongs to the frame it was drawn from (moved/copied/deleted with it) only while one end is in it (bound to an element in the frame, or unbound and inside it; see `removeArrowsWithoutEndInFrame`). An arrow bound only to elements outside the frame leaves it. When exporting a frame, arrows from other frames reaching into it are exported, as are any other non-children overlapping it. When moving a frame, its arrows bound to elements that don't move with it stay bound (`moveFrameArrows`).

## Mechanic 4: Export

- Programmatic exports (S7), all pure JS from `@excalidraw/excalidraw`:
  - `exportToCanvas({elements, appState, getDimensions, files, exportPadding?})` → canvas. `getDimensions(width, height)` returns `{width, height, scale?}` (scale default `1`); if `maxWidthOrHeight` is provided, `getDimensions` is ignored. `exportPadding` default `10`.
  - `exportToBlob(opts & {mimeType?, quality?, exportPadding?})` → Promise<Blob> (uses canvas.toBlob). `mimeType` default `image/png`; `quality` default `0.92`, applies only to `image/jpeg` / `image/webp`.
  - `exportToSvg({elements, appState, exportPadding, metadata, files})` → Promise resolving to SVG.
  - `exportToClipboard(opts & {mimeType?, quality?, type: 'png' | 'svg' | 'json'})`.
- Export-time appState flags (S7): `exportBackground` (default `true`), `viewBackgroundColor` (default `#fff`), `exportWithDarkMode` (default `false`), `exportEmbedScene` (default `false`; embeds scene data in the png/svg, increasing size).
- JSON serialization (S6): `serializeAsJSON({elements, appState}): string` strips deleted elements and most AppState properties; `window.EXCALIDRAW_EXPORT_SOURCE` overrides the `source` field. `serializeLibraryAsJSON(libraryItems)` for libraries.
- Loading (S6): `loadFromBlob(blob, localAppState, localElements, fileHandle?)` — throws if the blob is not valid scene data; supplied `localAppState` is preferred over the blob's appState. `loadSceneOrLibraryFromBlob` returns `{type, data}` discriminated by `MIME_TYPES.excalidraw` vs `MIME_TYPES.excalidrawlib`.
- App UX (S2): export to PNG, SVG, clipboard; save as `.excalidraw` JSON ("an open format"); shareable read-only links (excalidraw.com app feature).

## Mechanic 5: Libraries and templates

- Public library directory (S12): libraries.excalidraw.com; "All the following libraries are under MIT License." Marketplace (S19) also hosts community libraries; themes and plugins listed as "Coming soon".
- Creating a library (S13): draw objects; group each object (Ctrl+G) so a multi-element item inserts as one unit; add selected object to the library via the library menu (shortcut `9`); select items and hit publish. Guidelines (S13): not personal-use-only; no trivial items (single arrow/square); no republishing others' items without significant changes; **English only** (texts/labels, titles, descriptions); items usable standalone; a library is generally ≥3 related items; multi-element items should be grouped (exception: templates).
- Library file/install mechanics (S4, S6): `.excalidrawlib` files; `loadLibraryFromBlob(blob, defaultStatus)` with `defaultStatus` `"published" | "unpublished"` (default `unpublished`); install-by-URL via `#addLibrary` hash — `parseLibraryTokensFromUrl()` returns `{libraryUrl, idToken} | null`; `useHandleLibrary({excalidrawAPI, getInitialLibraryItems?})` auto-imports when the hash exists on load or changes mid-session. `libraryReturnUrl` prop controls where libraries.excalidraw.com installs back to (default origin+pathname); set `window.name` to install in the same tab, otherwise a new tab opens.
- Library state API (S5, S4): `updateLibrary({libraryItems, merge?: boolean=false, prompt?: boolean=false, openLibraryMenu?: boolean=false, defaultStatus?: "unpublished"})` → Promise<LibraryItems>. Library items have `status`, `id`, `created`, `elements`. `onLibraryChange(items)` fires on update, including with empty items when the user clears the library (hook for persistence). `mergeLibraryItems(local, other)` merges with unique items from `otherItems` sorted first (S6).

## Mechanic 6: Collaboration

- App-level features (S2, excalidraw.com): real-time collaboration ("draw together in the same scene"), end-to-end encryption ("the server can't read what you draw"), local-first autosave to browser, PWA offline support, read-only shareable links.
- Component contract (S4, S5): host sets `isCollaborating: boolean`; `updateScene` accepts `collaborators: Map<string, Collaborator>`; remote pointer data flows through `onPointerUpdate(({x, y}, button: "down"|"up", pointersMap))`.
- Undo/redo capture control (S5): `captureUpdate` on updateScene with three values — `CaptureUpdateAction.IMMEDIATELY` (immediately undoable; most local updates), `EVENTUALLY` (captured later; for async multi-step updates so they aren't captured by the next IMMEDIATELY), `NEVER` (never recorded; docs say to use for remote updates or scene initialization). Note from S5: updates to `collaborators` and unobserved AppState parts never reach undo/redo stacks regardless of captureUpdate. `history.clear()` clears history.
- Collab server (S10): `excalidraw/excalidraw-room`, MIT, TypeScript, an example socket.io collaboration server; README notes cluster mode via pm2 with a socket.io v4 pm2 guide link.
- Encryption design (S11, 2020 blog): client generates a random AES-GCM key (`length: 128`, extractable, usages encrypt/decrypt); content JSON-stringified, encrypted with `iv` zero-filled (single use per key, so no iv reuse concern as stated); the encrypted blob is uploaded and the server stores only ciphertext; the key is exported as JWK and its `k` field placed in the URL hash (`#key=...`), which is never sent to the server; the recipient imports the JWK (`alg: "A128GCM"`, `kty: "oct"`, `key_ops: ["encrypt","decrypt"]`, non-extractable) and decrypts client-side. Same-hash trick underpins share links: `https://excalidraw.com/?scene=1234#key=...`.
- Room protocol details (message types, reconciliation): not covered by the fetched official pages — **[U]**.

## Mechanic 7: Modes, theming, presentation-adjacent behavior

- `viewModeEnabled` (S4): read-only view mode; when supplied, fully host-controlled (user cannot toggle). Excalidraw.com's share links are read-only (S2).
- `zenModeEnabled` (S4): zen mode; same host-precedence rule.
- `gridModeEnabled` (S4): same host-precedence rule.
- Theme (S4): `theme: "light" | "dark"`, default "light"; host-controlled when supplied unless `UIOptions.canvasActions.toggleTheme` is `true`, in which case the prop is the default and the host must keep it in sync from `onChange` (`appState.theme`).
- Tools for presenting (S2): laser pointer tool; frames as slide-like containers; `scrollToContent` to jump the viewport to content (S5).
- A dedicated "presentation mode" is not documented in the open-source docs fetched — **[U]** (Excalidraw+ is a separate paid product; its feature set was not researched here).

## Mechanic 8: Command palette and in-scene search

- (S2): "Command palette and search: run any action, or find text in the scene, from the keyboard." Parameters/limits not documented in fetched pages — **[U]**.

## Mechanic 9 (coverage type 13): Bilingual / i18n mechanics — observed product behavior and official contracts

- UI localization architecture (S14): literal strings moved to a dictionary, `t("labels.paste")`; per-language JSON files (e.g. `en.json` with `labels.*` keys); a custom ~100-line implementation replaced a full i18n library (the library caused mass re-renders and a long startup round-trip); **all locales bundled by default** via `require` to avoid a startup round-trip for non-English users; `languages = [{lng, label, data}]`; `t(path)` splits the path on `.` and looks up **current language first, then falls back to the default (English)**; the only external dependency is `i18next-browser-languagedetector` for guessing the user's language; language switcher is a simple `<select>`.
- Host contract (S4): `langCode` prop (default `"en"`) sets UI language; package exports `defaultLang` and `languages: Language[]`.
- Crowdin workflow (S14, S15): en.json uploaded to Crowdin; GitHub integration — any added translation creates/updates a PR modifying the JSON files; per-language completion illustration; translator experience offers translation suggestions per string and capitalization warnings; when a new string is added to the default language, contributors of all languages get notified.
- Arabic specifically (S17, S16, S15): Arabic was added through Crowdin (issue #1149); RTL UI mirroring implemented in PR #1154 ("Proper RTL support", merged 2020-04-02, +158/-95 in 18 files); open questions recorded in official discussion: which icons to mirror (share link, save, open, checkmark, layer icons), whether "%" position flips in zoom display, and a community pointer to rtlstyling.com. S15 confirms: Crowdin integration set up early, "support for right-to-left languages was implemented soon after", and new font glyphs were designed for several non-Latin languages.
- Canvas text and RTL (S18): a text-alignment control (left/center/right) was added explicitly because of RTL support; official discussion records that `textAlign` and `direction` are distinct concepts (Google Docs cited as having two controls), and the maintainers chose to keep only alignment controls. Recorded RTL edge cases in official discussion: indentation ignored when switching LTR→RTL; typing `space` at the beginning of an RTL line did not register until a letter was typed; left-alignment of single-line text during editing should not cross the start point. Automatic bidi/direction detection behavior of the canvas text engine is not documented in fetched pages — **[U]**.
- Translation memory/glossary: Crowdin's per-string suggestions are documented (S14); a formal glossary/term-base feature is not documented in fetched pages — **[U]**.
- Arabic search: in-scene text search exists (S2); Arabic-specific search behavior (diacritics, normalization) not documented — **[U]**.
- Hijri calendar support: no evidence in any fetched source — **[U]** (treat as absent).
- Locale fallback: documented — missing strings fall back to English (S14).
- Library content i18n (S13): published libraries must be English-only.
- Observed Arabic/RTL on pages: the fetched doc/blog pages themselves are English-only; Arabic presence is established by the Arabic locale, Crowdin Arabic project link, and the RTL PRs above (official evidence, not page observation).

---

## Proposed place in our app — DESIGN ONLY (not sourced behavior, not built)

- Screen: a "Whiteboard" tab inside a Learning Hub course/room; embed an infinite-canvas component (Excalidraw's React component is the license-compatible candidate — candidate/unverified against later chunks for tldraw fit). View mode for shared read-only links; zen-mode-like distraction-free toggle.
- Data model: `whiteboard(id, room_id, elements_json, app_state_json, version)`; `whiteboard_file(file_id, whiteboard_id, mime_type, blob, created, last_retrieved)`; soft-delete elements (`is_deleted`) with `version`/`version_nonce` for sync conflict detection; `custom_data` JSON per element to bind cards/review items to canvas objects (e.g. link a sticky note to a spaced-repetition card id).
- API: `GET/PUT /whiteboards/:id` (serializeAsJSON-shaped payload); WebSocket room per whiteboard mirroring the excalidraw-room model; share links with key-in-hash e2e pattern if private boards are needed; export endpoints producing PNG/SVG with `exportPadding`, `exportBackground`, `exportWithDarkMode` equivalents.
- i18n: per-locale JSON with English fallback, bundled locales, community translation via a Crowdin-style workflow; full RTL UI mirroring for Arabic; treat text alignment and text direction as separate controls (the official Excalidraw discussion shows conflating them causes real RTL editing bugs); keep published template/library content English-only at first.

## Acceptance criteria — UNEXECUTED (not tested; for the implementing lane)

1. A scene saved and reloaded round-trips: element ids, `created` values, bindings (`boundElements`), and `customData` preserved; soft-deleted elements absent from the saved JSON.
2. Restoring a scene with missing attributes fills documented defaults and `created: null` where absent; `repairBindings` leaves no dangling container/text references.
3. Frame children render clipped to their frame and are unselectable outside it; arrows crossing frame boundaries render unclipped and follow the belonging rule (one end inside).
4. Export produces PNG (default mimeType/quality), SVG, clipboard (png/svg/json) and `.excalidraw` JSON with `exportPadding` 10 default and correct background/dark-mode flags.
5. Library install via `#addLibrary` URL imports items; `onLibraryChange` fires with items and with empty on clear; updateLibrary merge vs replace behaves per the `merge` flag.
6. Collaboration: two clients in a room see each other's elements and pointers; remote updates never enter the local undo stack (captureUpdate NEVER); pointer updates carry `{x, y}`, button state, pointersMap.
7. Share link round-trip: server stores only ciphertext; key lives only in the URL hash (AES-GCM pattern).
8. i18n: switching `langCode` to Arabic flips the UI to Arabic and mirrors layout RTL; a missing Arabic string falls back to English; new English source strings reach translators without code changes to consumers.
9. RTL text: alignment control does not change text direction; typing Arabic at line start (including leading space) behaves per the recorded edge cases or better.
10. Canvas remains unbounded: pan/zoom at arbitrary scroll offsets keeps coordinate conversions correct (scene↔viewport helpers agree both directions).

## Gaps / unknowns (explicit)

- Zoom min/max, canvas bounds enforcement: [U].
- Room wire protocol and conflict reconciliation: [U] (would need excalidraw-app source or protocol docs).
- Presentation mode as a named feature: [U] for the OSS package.
- Command palette/search parameters: [U].
- Canvas text bidi/direction auto-detection: [U] beyond PR #1213 discussion.
- Glossary/term-base, Arabic search normalization, Hijri: no official evidence found.
- Cross-product claims (distinct/new/no-prior): none made — later chunks (tldraw, Miro, FigJam) not yet held; any such comparison would be candidate/unverified against those files.
