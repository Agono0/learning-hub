> EVIDENCE: Miro, first delivery, replaces the held copy. Docs only.

# Research chunk: Miro (whiteboards & diagramming lane)

Product: Miro — commercial collaborative whiteboard SaaS (web/desktop/tablet/mobile) with a public REST API v2 and Web SDK 2.0
License/terms check (done first): commercial SaaS governed by the **Miro Terms of Service** — https://miro.com/legal/terms-of-service/ (retrieved 2026-11-29). Exact observed clause (Section 2.9, Restrictions): "Customer will not (and will not permit anyone else to) do any of the following: ... (d) scrape, data mine, reverse engineer, decompile, disassemble or seek to access the source code or non-public APIs to or unauthorized data from the Service, except to the extent expressly permitted by Law (and then only with prior notice to Miro)". IP clause (Ownership section): "Miro and its licensors retain all intellectual property and other rights in the Service, any Technical Services deliverables and related Miro technology, templates, formats and dashboards". Consequence: this chunk relies only on official product documentation (help.miro.com) and developer documentation (developers.miro.com); no source reading, scraping, or reverse engineering was performed, and nothing was copied. Whether any Miro component is open source is not asserted. No account created, nothing installed or purchased.
Retrieval date for all sources: **2026-11-29**. Nothing executed or tested; "who can do it / which plans" notes are quoted from official articles.

## Sources (all official)

- S1. REST API comparison guide (v1→v2 data model: items, boards, members, sharing policy) — https://developers.miro.com/docs/rest-api-comparison-guide
- S2. Create sticky note item (REST reference) — https://developers.miro.com/reference/create-sticky-note-item-1
- S3. Create frame (REST reference) — https://developers.miro.com/reference/create-frame-item
- S4. Web SDK introduction — https://developers.miro.com/docs/miro-web-sdk-introduction
- S5. How to export your board — https://help.miro.com/hc/en-us/articles/360017572754-How-to-export-your-board
- S6. Presentation mode (enhanced mode rolling out March–April 2026 per article) — https://help.miro.com/hc/en-us/articles/34307373858450-Presentation-mode
- S7. Frames — https://help.miro.com/hc/en-us/articles/360018261813-Frames
- S8. Using Miro with a mouse, trackpad, or touchscreen (navigation) — https://help.miro.com/hc/en-us/articles/360017731053-Using-Miro-with-a-mouse-trackpad-or-touchscreen
- S9. Roles in Miro — https://help.miro.com/hc/en-us/articles/360017571194-Roles-in-Miro
- S10. Custom templates — https://help.miro.com/hc/en-us/articles/360019018899-Custom-templates
- S11. Templates — https://help.miro.com/hc/en-us/articles/360017572134-Templates
- S12. Miroverse (community template publishing; ">60 million users" claim appears on official pages) — https://help.miro.com/hc/en-us/articles/360013060939-How-to-get-published-on-Miroverse
- S13. Language settings — https://help.miro.com/hc/en-us/articles/4957762934802-Language-settings
- S14. Miro AI board translations — https://help.miro.com/hc/en-us/articles/29171167485458-Miro-AI-board-translations
- S15. Dictation (Beta) — https://help.miro.com/hc/en-us/articles/34970580973074-Dictation-Beta
- S16. Miro Terms of Service (Section 2.9 Restrictions; Ownership/IP clause) — https://miro.com/legal/terms-of-service/

---

## Mechanic 1: Canvas and navigation

- Input model (S8): mouse — right-button drag pans, wheel zooms; trackpad — two-finger slide pans, pinch zooms; touchscreen — drag pans, pinch zooms, long-press+drag selects. Auto-switch between mouse/trackpad modes is the default; the navigation model is set per user and applies to all tabs in the current browser. Trackpad mode suits "scroll to pan, Ctrl/Cmd+wheel to zoom" habits. Touch events are auto-distinguished from mouse/trackpad; graphic-tablet pens are treated as a basic mouse.
- Tools (S8): separate select tool (V) and hand/pan tool (H). The select tool is unavailable to viewers/commenters who aren't authorized or aren't allowed to copy board objects in board content settings. Extra mouse pans: right-button hold, left-button+Space, left-button+wheel-button (some mice).
- Navigation controls (S8): bottom-right controls for zoom level, fit-to-screen, minimap (toggle with M hotkey), full-screen.
- "Infinite canvas" as a named property, canvas bounds, and zoom min/max: not stated in the fetched official pages — **[U]** (docs present the board as an unbounded workspace with minimap navigation, but no numeric limits are given).
- Web SDK viewport contract (S4): `miro.board.viewport` exposes "methods to get, set, and zoom to the viewport" (exact method signatures not on the fetched page — [U]).

## Mechanic 2: Board items (object model) — REST API v2 contract

- Item shape (S1): every board item has `type` (10–15 values incl. `shape`, `frame`), `id`, `createdAt`/`modifiedAt` (ISO 8601 with trailing-Z timezones required), `createdBy`/`modifiedBy` user objects, plus four structured objects:
  - `data` — type-specific properties (e.g. `content` with simple HTML tag support)
  - `style` — type-specific style properties
  - `geometry` — `width`, `height`, `rotation`; for sticky notes you may set width OR height, not both (S2)
  - `position` — `x`, `y` of the item's **center** on the board, plus an `origin` indicating which point x/y refer to
  - `parent` — attach to a frame; **a maximum of 5000 items can be attached to a frame**; `parent.id: null` attaches directly to the canvas (S2)
- Item endpoints (S1): v2 replaced polymorphic widget endpoints with an independent endpoint per item type for create; `get`/`update`/`delete` remain item-level. Item types added in v2: App Cards, Documents, Embeds, Frames, Images, Previews. Tags exist but are not Items. v1 `capabilities`/`metadata` are not available on v2 items.
- Cards (S1): `data.title`, `data.description` (strings), `dueDate` (date-time), `assigneeId` (direct user id string), `style.cardTheme` (hex color).
- Connectors (S1): `type: connector`; `startItem`/`endItem` link to other items; `shape: straight | elbowed | curved`; style `strokeColor`, `strokeStyle`, `strokeWidth` (any integer 1–24), `startStrokeCap`/`endStrokeCap`. Full CRUD including get-all-connectors per board.
- Shapes (S1): `data.content` (string, simple HTML), `data.shape` with 21 values (e.g. `round_rectangle`, `trapezoid`, `wedge_round_rectangle_callout`, `flow_chart_predefined_process`, `can`, `right_arrow`, `left_right_arrow`, `left_brace`); style `fillColor`/`fillOpacity`; `textVerticalAlign` and `textColor` not available in v2 REST.
- Sticky notes (S1, S2): `type: sticky_note`; `data.content`; style `fillColor` (one of **16 approved color names**), `textAlign`, `textAlignVertical`; `fontFamily`/`fontSize` NOT settable via v2 REST.
- Text (S1): `data.content`; style `fillColor`, `fillOpacity`, `fontFamily`, `fontSize`, `textAlign`; border/textColor/padding unavailable in v2.
- Boards, members, sharing (S1): board object fields include `type: board`, `id`, `name`, `description` (empty string if unset), `viewLink`, team info, `currentUserMembership`. Board Member object: `type: board_member`, `role: viewer | commenter | editor | owner`, user `id`, `name`. `sharingPolicy.access` / `.teamAccess` / `.organizationAccess`: `private | view | comment | edit`; `inviteToAccountAndBoardLinkAccess`: `viewer | commenter | editor | coowner | owner | guest | no_access`. Timestamps ISO 8601. Webhooks exist in v2 for board and item notifications. Audit Logs API: cursor-based pagination, ASC/DESC sorting.
- Bulk creation: a "Create items in bulk" endpoint exists (S: developers.miro.com/reference/create-items — listed in search results, not fetched; parameters [U]).

## Mechanic 3: Collaboration and roles

- Collaboration roles (S9): Visitors — one-time, unregistered, access public boards via link only, any plan; Guests — registered, invited to specific private boards, paid plans (guest edit access: Business and select Enterprise); Members — full team participants. Board roles: Owner (one per board; transfer ownership; set password; hide frames; protected lock; content settings; delete), Co-owner (Business/Enterprise; manage content/collaboration settings, hide/reveal frames, backups, add co-owners, share), Editor, Commenter (view + comment), Viewer. Space roles (Starter+): owner/co-owner/editor/commenter/viewer; space and board roles act simultaneously with maximum access winning; revoking space membership keeps direct board roles. Team roles: Admin (no special content access), Member, Guest; company level (Business/Enterprise): Company Admin, User Admin, Content Admin (manage content incl. private boards/Spaces without full admin), Security Admin.
- Activity attribution (S9 FAQ): board history shows changes by contributor; **unregistered visitors' edits appear without individual names**.
- Presentation-time collaboration (S6): see Mechanic 5.
- Real-time cursor presence/comments mechanics: comments article exists (help.miro.com Comments) but was not fetched — [U] for comment threading details. Cursor chat exists as a named feature (help.miro.com Cursor chat) — [U] details.

## Mechanic 4: Export

- Governance (S5): export is available only if the board owner/co-owner enables it for collaborators in board content settings; "Miro board export isn't supported in developer teams" or on mobile; all changes autosave (backups recommended).
- Image export (S5): Save as image (JPG) with size options Small/Medium/Large/Vector; Vector quality saves as **PDF or SVG**; select an area, a frame (Export as image from frame context menu), or the whole board (Ctrl/Cmd+A → create frame → export). Free plan: low resolution only (with watermark; high-resolution without watermark is paid-only); browser support matrix given per plan (Chrome/Safari/Firefox/Opera/Desktop yes; Edge <79 vector-only; mobile none).
- PDF export (S5): each frame becomes a page; page order = frame order in the board overview panel (drag to reorder); Small file size PDFs don't support embedded links; Best (Vector) quality keeps links clickable ("Links are clickable on PDF files exported in Vector quality only"); all frames export as one file; selected frames via Shift-select or Filter→Frames. Edge case (S5): exporting frames with many objects can disrupt export (missing text); recommendation is to split large boards. Bitmap images are compressed on upload while native Miro objects keep quality.
- CSV export (S5): text from sticky notes, tables, cards, text boxes, shapes → CSV column order: text, card description/URL, sticky note/card tags; Chrome/Safari/Firefox/Desktop only; **CSV export doesn't keep board structure and relationships** (except tables exported as CSV keep structure).
- Explicit "No" answers from official FAQ (S5): no PPT/PNG export (PDF/JPG/SVG/CSV only); comments are NOT included in exports ("in our backlog"); frame titles NOT shown in exports (workaround: text widgets); voting results not exportable (screenshot).
- Board backup (S5, S9): downloadable backups on paid plans (owner/co-owner), referenced as "Download board backup" — format details [U].

## Mechanic 5: Presentation mode (named feature, well documented)

- (S6, all plans incl. Free; browser/desktop/mobile; editors who are team members or guests get the Present button, visitors don't): Present button opens a distraction-free full-screen mode; **a modal appears for all participants on the board to join or decline**; joined participants "see exactly the same Presentation mode as the presenter".
- Navigation (S6): arrow keys or on-screen arrows; slides panel (four-square button) shows each Frame on a grid for jumping; frame order comes from the Frames panel.
- Go to canvas (S6): presenter can drop to the full canvas without leaving presentation mode; while on canvas participants can collaborate and move freely; returning to slides locks participants back into the presentation.
- Handoff (S6): Hand off button gives control to a co-presenter; same path returns or re-hands control. Stop ends for all; participants Leave anytime and can re-Join; Share works mid-presentation.
- Presenter notes (S6): per-frame presenter notes open in a separate window visible only to the presenter; accessible from Presentation mode or the Frames panel. FAQ: presentation notes hidden from other participants aren't currently possible ("hope to introduce").
- Facilitation tools in presentation (S6): reactions for participants; presenter tools: Timer, Voting, Private mode. Participant tools optionally enabled: sticky note, shapes, text, pen, stickers, comments; toggles for Show creation tools and Show cursors.
- Excluding slides (S6): Hide frame icon per slide, delete the frame without deleting content, or move it to the bottom of the Frames panel. No PowerPoint export; PowerPoint import is supported.

## Mechanic 6: Frames (structural + presentation + export unit)

- (S7): frames add structure, navigation, presentation, and PDF-export units. Create via toolbar, F hotkey + click, drag, or Create frame around selected objects; dimensions can be shown for precision.
- Nesting (S7): frames nest without an upper limit ("There is no upper limit to nesting frames"); nested frames move with parent; **the Frames panel shows only parent frames; nested frames do not get presented**; nested frame titles hide until hover/selection; hold Cmd/Ctrl while dragging to place over without nesting.
- Hidden frames (S7; owners/co-owners; paid plans): content invisible to everyone (blank frame with closed-eye icon); objects placed on top go under the placeholder but stay editable; **hiding doesn't conceal the frame's comments and title**; hidden frames can't be copied/duplicated until revealed; revealed frames need a notes refresh to appear in notes.
- Duplicate with date arithmetic (S7): Ctrl/Cmd+D duplicates; if the frame name contains a date, "Years advance to the next year, days advance to the next day."
- Copy/paste across frames (S7): content lands at the same x-y within destination frames; if sizes differ it aligns to the destination's top-left and may fall outside the frame.
- Organize frames (S7): automatic ordering sorts frames by board position, left-to-right then top-to-bottom; Undo restores previous order. Multi-select in panel for bulk reorder/delete/hide; list view available; reorder not available on mobile/touch. Per-frame link: Copy link from context menu.
- REST frame creation (S3): `data` (title, frame type, frame format) required; style (fill color); position; geometry. Frame item cap: 5000 attached items (S2 parent field).

## Mechanic 7: Templates

- Custom templates (S10; Starter/Business/Enterprise/Education; team members): three creation paths — whole board (Board > Export > Save board as template; **content in notes isn't saved**), selected objects (must be unlocked; relock after saving), from scratch (template picker → Personal → Create new template → build → Save template → Publish with optional thumbnail).
- Access levels (S10): Personal (creator only), Team (all team members), Company (across teams in the subscription, Enterprise/Business). Templates are saved per team library — not visible in other teams unless company-shared or recreated.
- Management (S10): preview shows name/description/example; creator can edit inline; settings change access and preview area ("reset the start view area"); edit content opens the template in edit mode; deletion by template owners or Content Admins (Enterprise). Mix-and-match: multiple templates can be added to one board. Newest templates appear at top, highlighted.
- Miroverse (S12, S5): community template publishing program; official pages cite "more than 60 million users" reach; separate submission/review flow (details not fetched — [U]).

## Mechanic 8 (coverage type 13): Bilingual / i18n mechanics — observed product behavior and official contracts

- UI languages (S13): **8 supported languages: English, French, German, Japanese, Spanish, Portuguese, Korean, Polish. Arabic is NOT in the list.** Setting lives in Profile settings (logged-in) and applies to board UI, dashboard, settings; "available in your browser only" with some Desktop/Tablet limitations. Non-registered users get Board menu > Preferences > Language.
- Localization completeness (S13 FAQ): partial — "We're at the beginning of our journey to localize Miro"; Learning Center, Notifications, Help Center and other areas lag; "there may be a delay across multi-language updates. For the most up-to-date information, please check the English version." (English = source of truth fallback, stated policy.)
- Content translation (S14): Miro AI board translations — bulk-translate any selected amount of widgets into **17 languages** from the board context menu (language list not on the fetched page; whether Arabic is among them: **[U]**). A separate "Miro AI Translate" feature exists (S: help.miro.com article listed) — [U] details.
- Dictation (S15): Dictation (Beta) supports all languages Miro supports; defaults to the profile language.
- RTL: no RTL language is supported (S13 list), so RTL UI behavior: **absent by evidence** (not merely unknown). Arabic search, Hijri support, translation memory/glossary, locale fallback chains: no official evidence — **[U]**.
- Observed Arabic/RTL on pages: fetched help pages are English; Arabic absent from the official supported-languages list. This is the first product in this lane where Arabic is definitively unsupported (comparison verified against chunks 1 and 2, both held).

---

## Proposed place in our app — DESIGN ONLY (not sourced behavior, not built)

- Screen: course/room whiteboard with Miro-like affordances we can adopt engine-agnostic: Present mode that broadcasts a join/decline modal and locks followers, Go-to-canvas intermissions that temporarily free the audience, per-frame presenter notes in a presenter-only window, hidden frames for staged workshop reveals, participant tools toggles (stickies/shapes/text/pen/stickers/comments) with Show cursors.
- Data model: Miro's item contract is a clean target for our API regardless of engine: per-type `data` + `style`, shared `geometry {width, height, rotation}`, `position {x, y, origin}` center-based, `parent` with frame cap; role model viewer/commenter/editor/owner (+co-owner) with sharingPolicy access levels (private/view/comment/edit) per audience scope (board/team/org); ISO 8601 Z timestamps; cursor-paginated audit log.
- API: per-type create endpoints with item-level get/update/delete; bulk-create endpoint; webhooks for board/item events; export service producing per-frame PDF pages in frame-panel order, vector PDF/SVG for zoom-safe export, CSV of textual content with the documented column order; template library with personal/team/company scopes and preview thumbnails.
- i18n: Miro is the cautionary data point — shipping UI localization for a small language set with partial coverage forces "English is the most up-to-date" disclaimers; prefer the chunk-1/chunk-2 full-fallback design (verified against the two held chunks). AI bulk content translation of board text is a feature idea worth noting for Arabic content even when the UI is localized.

## Acceptance criteria — UNEXECUTED (not tested; for the implementing lane)

1. Item creation accepts width XOR height for sticky-like items and rejects both; position refers to the item center with a documented origin.
2. Attaching the 5001st item to a frame is rejected; `parent: null` attaches to the canvas root.
3. Role resolution: space role + direct board role yields the maximum of the two; revoking space membership preserves direct board roles.
4. Visitor edits appear in board history without individual names; registered users' edits are attributed.
5. Export: frames become PDF pages in panel order; Small PDFs drop links, Vector keeps them clickable; hidden frames can't be copied/duplicated; export permission follows the board content setting.
6. Present: starting a presentation triggers join/decline for everyone on the board; Go to canvas frees participants, returning to slides re-locks them; handoff transfers control without restarting.
7. Nested frames never appear in the Frames panel or presentations; hidden frames still show title and comments.
8. Duplicating a frame named with a date advances the date (day→next day, year→next year).
9. Template save from a board excludes notes content; template visible only within its access scope (personal/team/company).
10. Language list and fallback: unsupported locales fall back to English everywhere; no RTL mirroring is applied for Arabic content (matching the observed product stance) — or, if we choose Arabic support, we inherit the chunk-1/2 RTL designs instead (decision for the team).

## Gaps / unknowns (explicit)

- Canvas bounds/zoom limits, minimap mechanics, Web SDK viewport method signatures: [U].
- Comments threading, cursor chat, reactions details: [U].
- The 17 AI-translation languages (Arabic?): [U]; Miro AI Translate specifics: [U].
- Board backup file format: [U]; Miroverse review criteria: [U]; bulk-create endpoint parameters: [U].
- Cross-product claims: only those verified against held chunks 1–2. FigJam chunk not yet held — no claims involving it.
