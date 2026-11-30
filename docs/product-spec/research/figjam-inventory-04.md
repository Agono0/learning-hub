> EVIDENCE: FigJam, docs only.

# Research chunk: FigJam (whiteboards & diagramming lane)

Product: FigJam — Figma's online whiteboard (web, desktop, iPad app; file type inside Figma teams/projects)
License/terms check (done first): commercial SaaS governed by the **Figma Terms of Service** — https://www.figma.com/legal/tos/ (effective date March 11, 2026 per the terms page; retrieved 2026-11-29). Exact observed clause (Section 2.2, Use Restrictions): "Customer will not, and will not encourage or assist third parties to: (i) reverse engineer, decompile, disassemble, or otherwise attempt to discover the source code, object code, or underlying structure, ideas, know-how, or algorithms relevant to the Services (except to the extent that such a restriction is impermissible under applicable law)". Reservation of rights (Section 2.8): "Figma owns all right, title, and interest in the Services." Consequence: this chunk relies only on official Figma help center and figma.com pages; no source reading, scraping, or reverse engineering was performed, and nothing was copied. Whether any Figma/FigJam component is open source is not asserted. No account created, nothing installed or purchased.
Retrieval date for all sources: **2026-11-29**. Nothing executed or tested.

## Sources (all official)

- S1. Guide to FigJam — https://help.figma.com/hc/en-us/articles/1500004362321-Guide-to-FigJam
- S2. Explore FigJam files (regions, meeting tools, permissions/viewer action list) — https://help.figma.com/hc/en-us/articles/15300412458647-Explore-FigJam-files
- S3. Export your FigJam board — https://help.figma.com/hc/en-us/articles/4407699832855-Export-your-FigJam-board
- S4. Import and export with FigJam — https://help.figma.com/hc/en-us/articles/1500007927941-Import-and-export-with-FigJam
- S5. Find and use FigJam templates — https://help.figma.com/hc/en-us/articles/1500004414082-Find-and-use-FigJam-templates
- S6. Create custom templates in FigJam — https://help.figma.com/hc/en-us/articles/13590681087127-Create-custom-templates-in-FigJam
- S7. Publish files to the Figma Community — https://help.figma.com/hc/en-us/articles/360040035974-Publish-files-to-the-Figma-Community
- S8. Run meetings in FigJam — https://help.figma.com/hc/en-us/articles/8538436879767-Run-meetings-in-FigJam
- S9. Facilitate meetings with spotlight — https://help.figma.com/hc/en-us/articles/5025214483351-Facilitate-meetings-with-spotlight
- S10. Send messages with cursor chat — https://help.figma.com/hc/en-us/articles/1500004414842-Send-messages-with-cursor-chat
- S11. Change your language preference — https://help.figma.com/hc/en-us/articles/6956360971415-Change-your-language-preference
- S12. Change Figma's language using Google Chrome (ES article; machine-translation caveats) — https://help.figma.com/hc/es-es/articles/4404356228119
- S13. Find and use templates and resources from your team or organization — https://help.figma.com/hc/en-us/articles/31668820539287
- S14. Figma Terms of Service (Sections 2.2 Use Restrictions; 2.8 Reservation of Rights) — https://www.figma.com/legal/tos/

---

## Mechanic 1: Board, pages, sections (canvas structure)

- File model (S1): FigJam files are a distinct Figma file type living alongside design files in teams/projects/drafts; quick creation via `figjam.new` or `figma.com/jam`. Three regions: the board, the file toolbar, the main tools/objects bar.
- Pages (S1): FigJam files DO have pages — "Pages give you an extra layer of organization within your files. Use pages to create individual spaces for activities, separate work streams between pages, and organize recurring meetings." Added from the left panel with a name.
- Sections (S1): sections cluster/contain/move objects together; created from the toolbar (Shift+S; click for square, drag for custom size), by dragging a section over objects, or from a selection (right-click → Create section). Sections also accept template content (S5): create a section → click Templates next to its title → pick a template.
- "Infinite canvas" as a named property and any zoom/bounds limits: not stated in fetched official pages — **[U]** (docs treat the board as an open space with pan/zoom; no numeric limits given).
- Tidy up (S1): select ≥3 objects → tidy-up rearranges stickies/shapes into a uniform grid of rows/columns; dots/lines in the bounding box then adjust spacing and reorder while keeping spacing.

## Mechanic 2: Objects

- Stickies (S1): core object; S shortcut; **by default each sticky shows its author's name** (toggle off in the properties menu).
- Shapes (S1): Basic, Flowchart, and Misc categories; resizable, rotatable, dashed or solid outlines; click-to-place or drag from toolbar.
- Connectors (S1): elbow or straight (shortcuts: X or Shift+L for elbow, L for straight); drag between objects; endpoints re-attachable "to another object, or another side of the same object".
- Drawing (S1): marker (M), highlighter (Shift+M), washi tape (W; preset designs or upload an image); color + thin/thick weight; Shift constrains to straight lines; marker stays active until tool change/Esc; defaults to thin gray stroke.
- Text (S1): two creation modes with distinct behaviors — single click = point text (resizes horizontally as you type; drag sides to adjust width); click-drag = area text (fixed width, wraps overflow, grows vertically). Clickable links on objects or text strings (Shift+Cmd/Ctrl+U, or paste URL over selected text).
- Tables (S1): CSV import by drag-drop or File > Import from CSV, or paste spreadsheet cells → converted to a FigJam table; **500-cell limit per table — only the first 500 cells import; guidance is to add multiple tables**. "Convert to stickies" via quick actions (Cmd/Ctrl+/ or Cmd/Ctrl+P, type "convert to stickies"). CSV export can target a whole table or selected cells/rows/columns (S3).
- Images (S1): static PNG/JPEG/HEIC/GIF/TIFF/WEBP + animated GIF.
- Paste from Figma Design (S1): frames/images/components/text layers/links paste in; **FigJam has no layers panel**, so selection within pasted frames/components is limited.
- Widgets (S1): custom objects from the Figma Community (examples: Asana/Jira task embeds, Photobooth, Giphy Stickers, Jambot); the "can edit" permission is required to use Community resources (S2).
- Figma agent (S1): an AI agent can "create boards and diagrams, organize ideas, or summarize a discussion" in FigJam.

## Mechanic 3: Collaboration

- Permissions (S2, S8): `can edit` — add/move/edit/delete objects, start timers, add music, run voting sessions, use Community stickers/libraries/widgets. `can view` — explicit official list: open/view files, pan and zoom, add/reply/resolve comments, send emotes, use cursor chat, high-five, **copy and export objects**, share the board (view access only), follow spotlight, join audio calls (with captions), open link previews, view timer and hear music, view version history (and duplicate or share links to specific versions).
- Cursor chat (S10): `/` (with nothing selected), right-click menu, or toolbar; a speech bubble anchored to the cursor; **live typing — others see text as you type, no send action; the message displays for five seconds after you stop typing**; Return clears it for a new message; **Figma keeps no log — cleared messages "disappear forever"** (official guidance: use comments for permanence); exits on Esc/click/tool switch/menu; auto-fades back to select tool after inactivity. Pan and pinch-zoom don't exit cursor chat.
- Stamps and emotes (S1, S2): E opens the stamp wheel — curated stamps placed on board or objects; emote wheel = temporary emoji bursts (click-hold for a stream); emote mode auto-fades to select after inactivity; Esc exits.
- High fives (S2): hold H, wave cursor, bring it next to someone else's cursor.
- Audio (S1): audio conversations from the toolbar; active conversation shown by a green outline; viewers can join with captions (S2).
- Voting (S1, S8): voting sessions hide each participant's choices while voting; responses and final tally revealed to all when the session ends; participants see their own votes during.
- Comments/mentions (S1): C to comment; @ to tag a person while editing text.
- Multiplayer presence: avatars in the right sidebar show everyone currently on the board (S9).
- Visitors/guests: Figma permission/seat model referenced but not fetched in detail — [U] (S8 notes seat type determines edit ability).

## Mechanic 4: Spotlight (presentation-adjacent; no slide-deck mode in FigJam)

- (S9, all plans): Spotlight me (hover avatar → Spotlight me) notifies everyone currently viewing; **they have a few seconds to click "Not now" before automatically being shown your view**; the presenter sees follower count and gets a dashed-border avatar; Stop ends it.
- Share/take (S9): anyone can take the spotlight anytime (everyone gets notified); Ask to spotlight requests someone else take it (they accept/reject); the presenter can click another avatar to follow that person's view while keeping the spotlight.
- Follow (S9): clicking any avatar follows that user's view; Stop following exits.
- Named slide presentation mode: not present in FigJam docs — Figma Slides is a separate product (S13 lists it separately); treating FigJam presentation as spotlight + sections. Slide-mode absence is an observation from official docs structure — stated as observed, edge cases [U].

## Mechanic 5: Export

- (S3, S4; any team/plan; **anyone with `can edit` can export**; note contrast: viewers can "copy and export objects" per S2 — export of selections is viewer-possible, full-board export path documented under File menu):
  - Whole board: File > Export as → PNG/JPG/PDF image of the entire board.
  - Selection: right-click → Export selection (or Cmd/Ctrl+Shift+E) → PNG/JPG/PDF.
  - CSV: sticky notes or tables (whole table or selected cells/rows/columns) via the same export modal, choosing Stickies or Tables.
- Background style matrix (S3): PNG — transparent/solid/grid; JPG — solid/grid (no transparent); PDF — solid only.
- Quality option for JPG/PDF (S3).
- **SVG not supported from FigJam** (S3) — official workaround: copy objects into a Figma Design file and export SVG there.
- Import (S1, S4): direct board import from Google Jamboard, Miro, Mural, Lucid (migration guide); CSV → tables; images; paste from Figma Design.

## Mechanic 6: Templates

- Figma-made templates (S5): template picker in file (right sidebar / bottom toolbar / new-file picker), searchable; adding a template inserts its content onto the board as movable objects; per-section template insertion; examples: Daily standup (pre-created columns), Prioritization matrix; categories under "Whiteboarding" in Templates and tools; picker can be turned off in Preferences ("Show templates for new files").
- Community templates (S5, S7): FigJam files published to Figma Community act as templates via **Duplicate** — "anyone who duplicates the file gets a new copy, without any updates, version history or comments from the original file"; publishing takes a snapshot; updates must be republished and don't touch existing duplicates; Community-published FigJam files are NOT included in the in-file template picker or file browser templates — duplication is the only path. Publish metadata: name, description, category, up to five tags (custom tags ≤25 chars), additional contributors, comments toggle, support contact; paid Community files exist for approved creators; licenses vary by free/paid.
- Custom team templates (S6): **paid plans only; Professional limited to publishing five templates per team**; any org member with `can edit` can publish; publish via Share → Publish template (drafts must move to a folder); name/description/thumbnail; publish to organization or current team; editing happens in the source file and **published changes apply only to new files made from the template**; update details via Share → Update template; unpublish removes it; Org/Enterprise admins can disable template publishing entirely (previously created templates hidden, restored on re-enable).
- Plan gating for internal resources (S13): Professional — FigJam templates yes, private plugins/widgets no; Organization/Enterprise — yes to both.

## Mechanic 7 (coverage type 13): Bilingual / i18n mechanics — observed product behavior and official contracts

- UI languages (S11): **English, Japanese, Korean, French, German, Spanish (Spain and Latin America), Portuguese (Brazil)** — 7 languages/8 variants, identical across browser, desktop, and mobile app. **Arabic is NOT supported.** Change via file/file-browser menu or account settings; changing refreshes the current tab — other open tabs need manual refresh. Mobile: follows device language, or per-app preferred language on iOS.
- Official workaround for unsupported languages (S11, S12): Google Chrome machine translation of the UI, with documented caveats — imperfect/possibly wrong translations; Chrome-only (not desktop app); the translation context menu works **only from the Figma toolbar right-click** because Figma overrides right-click elsewhere; Chrome doesn't translate the whole page immediately — new UI elements (opening menus) translate with delay.
- RTL: absent by evidence (no RTL language supported; no RTL documentation found).
- Content translation: no FigJam board-content translation feature found in official docs (contrast with Miro AI board translations, chunk 3 — verified against held chunk) — **[U]** whether Figma AI features offer any translation.
- Arabic search, Hijri, translation memory/glossary, locale fallback chain: no official evidence — **[U]**.
- Observed Arabic/RTL on pages: fetched help pages English (one Spanish article fetched, S12); Arabic unsupported by official statement.

---

## Proposed place in our app — DESIGN ONLY (not sourced behavior, not built)

- Screen: lightweight meeting/room board mechanics worth adopting engine-agnostic: cursor chat (ephemeral, cursor-anchored, 5-second linger, no log) for in-session talk without comment clutter; stamp/emote wheels for fast feedback; high-five-style ambient interactions; spotlight with a few-second opt-out window and Ask-to-spotlight handoff for tutor-led sessions; voting with hidden ballots until reveal for classroom decisions.
- Data model: pages > sections > objects hierarchy for recurring sessions; stickies carry author attribution by default (toggleable); point-text vs area-text as two text object modes; tables with a hard cell cap and stickies conversion; template publish = immutable snapshot + duplicate-to-use (decouples templates from live files; updates only reach new files).
- API: export endpoints mirroring the format matrix (PNG transparent/solid/grid, JPG solid/grid, PDF solid, CSV for stickies/tables incl. partial-table selection); import path from rival board formats as a migration feature; template scopes (team/org) with admin kill-switch.
- i18n: FigJam's Chrome-MT workaround is the anti-pattern to avoid for Arabic — official docs admit imperfect translations and delayed menu translation; a native Arabic locale with proper RTL (per chunk 1/2 designs, verified against held chunks) is the differentiator.

## Acceptance criteria — UNEXECUTED (not tested; for the implementing lane)

1. Pages and sections organize a board; section creation from selection wraps exactly the selected objects.
2. New stickies show the author's name by default and honor the off toggle.
3. Connectors re-attach to another object or another side of the same object by dragging endpoints.
4. Point text grows horizontally; area text wraps at fixed width and grows vertically.
5. CSV import maps cells to a table; a 501+ cell CSV imports exactly 500 cells and no more.
6. Cursor chat: text visible to others while typing, no send step, message lingers ~5 seconds, Return clears, nothing is logged server-side.
7. Voting: ballots hidden from others until the session ends, then full tally revealed.
8. Spotlight: followers auto-join after the ignore window unless they click Not now; Ask to spotlight is accept/reject; taking the spotlight notifies everyone.
9. Export: PNG transparent/solid/grid, JPG solid/grid, PDF solid; SVG absent from FigJam-style export; viewers can export selections but the board-level export requires edit access.
10. Templates: duplicating a Community template yields no comments/history from the original; template edits publish only to future uses; org-level disable hides and restores existing templates.
11. i18n: switching language refreshes only the current tab; unsupported locales get machine translation only with its documented caveats — or our own Arabic locale per the design section.

## Gaps / unknowns (explicit)

- Canvas/zoom numeric limits: [U]. FigJam seat/visitor model details: [U]. AI-translation capability in Figma AI: [U].
- Plugin/widget API node types for FigJam (STICKY, CONNECTOR, TABLE, etc.): exist in Figma plugin docs (figma.com/plugin-docs) but not fetched — [U]; worth a follow-up chunk if the peer wants API-level FigJam detail.
- Cross-product claims: verified against held chunks 1–3 only.
