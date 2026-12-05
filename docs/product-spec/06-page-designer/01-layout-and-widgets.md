# 06.01 Page designer: layout engine and widgets

Goal from the product owner: users design their own dashboard and notes pages, Notion style, with blocks, layouts and widgets. This area is the layout and widget layer on top of the block model (`../02-editor-blocks/`) and databases (`../03-databases/`).

## What exists

- The Today dashboard renders from a widget registry in `apps/web/src/components/dashboard/widgets.tsx`. Widgets register in one list, the learner can reorder them (order saved in localStorage), plugin widgets are declarative (title, optional link, optional data URL returning items) and never render untrusted HTML. Motion uses transform and opacity only, with a reduced-motion path.
- Widgets in the folder: Timer, Daily loop, Next up, Analytics glimpse, Today hero, profile-tuned banner.
- There is no user-built layout, no resize, no per-page layouts, no widget settings, and no designer mode. Notes pages are text (`../01-existing-baseline.md`).

The designer extends that registry instead of replacing it. Existing widget ids and the saved order keep working.

## Principles

1. A design is data (JSON), never code. It can be shared and imported (`../07-design-marketplace/`) safely.
2. Layout is separate from content. A dashboard is a grid of widget placements. A notes page is a block tree whose layout blocks (columns, tabs, cards) come from the editor.
3. Every placement works at every width. The designer stores a layout per breakpoint and falls back deterministically.
4. Edit mode is explicit. Reading a page never moves things by accident.
5. The same widgets work on the dashboard and inside notes pages, as blocks (`widget` block, DSG-040).

### DSG-001 [ ] Layout document format

Source: Notion (page layout, dashboards by linked views), AppFlowy (customizable workspace pages; idea only), Wonderspace (draggable widgets over a scene; idea only, unverified detail)
Priority: P0 Effort: L Depends on: BLK-001
Existing code: widget order in localStorage (dashboard)
Summary: A `LayoutDoc` describes a surface (dashboard or page template) as a versioned JSON document: grid settings, placements per breakpoint, widget instance configs, and a theme override reference.
Data model:

```
LayoutDoc {
  v: 1, id, name, surface: 'dashboard' | 'page',
  grid: { columns: 12, rowHeight: 24, gap: 12 },
  breakpoints: { sm: 0, md: 720, lg: 1100 },
  items: Placement[],
  themeRef?: ThemeRef            // see MKT
}
Placement { id, widget: WidgetTypeId, config: JSON,
  pos: { sm: Box, md: Box, lg: Box }, lock?: boolean, hidden?: boolean }
Box { x, y, w, h }   // grid units
```

Validation: zod schema, widget `config` validated by the widget's own schema, unknown widgets kept as `unsupported` placeholders (same rule as BLK-001).
UX: invisible; the user sees pages that keep their design across devices.
Acceptance:

- A document with 200 placements validates in under 20 ms.
- Overlaps are resolved on load by pushing items down (deterministic order by y then x then id).
- A document from a newer version loads with unknown fields preserved on save.
- The existing dashboard order migrates to a `LayoutDoc` once, without changing what the user sees.
  Sub-features:
- [ ] DSG-001.1 Schema and validators in `packages/core/src/designer/`.
- [ ] DSG-001.2 Overlap resolution and compaction (vertical compaction like a grid layout engine, our own implementation).
- [ ] DSG-001.3 Migration of the stored dashboard order.
- [ ] DSG-001.4 Storage: `layouts` table (migration 044), synced.
- [ ] DSG-001.5 Size limits: 300 placements, 64 KB config per widget, 1 MB per document.

### DSG-002 [ ] Grid renderer and responsive breakpoints

Source: Notion (responsive columns), common dashboard builders
Priority: P0 Effort: L Depends on: DSG-001
Existing code: `HoverLiftSection` and stagger helpers in `lib/motion.tsx`
Summary: A CSS grid renderer that places widgets from the document. Three breakpoints with their own positions. Missing positions for a breakpoint are derived from the larger one by stacking in reading order.
UX: on a phone widgets stack in one column in the order of lg reading order (top to bottom, then start to end). RTL mirrors x positions.
Acceptance:

- No layout shift after first paint for built-in widgets (reserved heights).
- In RTL, a widget at the left in LTR appears at the right and the reading order is preserved.
- Tab order follows reading order, not DOM insertion order.
- The renderer handles 100 widgets without dropping below 55 fps scrolling.
  Sub-features:
- [ ] DSG-002.1 Grid renderer.
- [ ] DSG-002.2 Derived small-screen layout when `sm` is empty.
- [ ] DSG-002.3 RTL mirroring.
- [ ] DSG-002.4 Lazy mount for off-screen widgets.

### DSG-003 [ ] Designer mode (edit mode)

Source: Notion (edit page layout), widget dashboards in general
Priority: P0 Effort: L Depends on: DSG-002
Existing code: dashboard reorder UI
Summary: A toggle "Customize" turns the surface into an editor: drag to move, handles to resize, a side panel to add widgets and edit their settings, undo and redo, and a Save and Discard bar.
UX: grid lines appear while dragging, a ghost shows the drop position, items push others down. Keyboard: select a widget with Tab, `Enter` to pick it up, arrows move by one cell, `Shift+arrows` resize, `Enter` drops, `Esc` cancels, with live announcements.
Acceptance:

- Every drag and resize can be done by keyboard alone.
- Discard restores the saved layout exactly.
- Edit mode never saves automatically while open, except a recoverable draft stored locally.
- Undo and redo cover add, remove, move, resize, config change.
  Sub-features:
- [ ] DSG-003.1 Toggle, bar and draft autosave.
- [ ] DSG-003.2 Drag with `@dnd-kit` or pointer events and a ghost.
- [ ] DSG-003.3 Resize handles on all corners with min and max sizes per widget.
- [ ] DSG-003.4 Keyboard move and resize with announcements.
- [ ] DSG-003.5 Undo and redo stack.
- [ ] DSG-003.6 Snap, alignment guides, and a "tidy up" action.

### DSG-004 [ ] Widget catalog panel

Source: Notion (add block menu), Wonderspace (add widgets to the scene; idea only)
Priority: P0 Effort: M Depends on: DSG-003
Existing code: widget registry
Summary: A searchable side panel of widgets by group (Learning, Focus, Data, Content, Decor), each with a live preview thumbnail and a short description. Drag from the panel to the grid or press Enter to add at the first free slot.
Acceptance:

- Search matches names and keywords in English and Arabic.
- Widgets that need data the user does not have (no decks yet) show an honest empty state when added, not a broken box.
- Plugin widgets appear under their own group.
  Sub-features:
- [ ] DSG-004.1 Catalog UI and search.
- [ ] DSG-004.2 Previews rendered with sample data.
- [ ] DSG-004.3 Add by drag and by keyboard.

### DSG-005 [ ] Widget contract (registry v2)

Source: Learning HUB (extends `widgets.tsx`), AppFlowy (extension points are compile-time only, per the research; ours add a declarative path)
Priority: P0 Effort: M Depends on: DSG-001
Existing code: `components/dashboard/widgets.tsx`
Summary: One registration object per widget: `{ id, title, group, icon, keywords, configSchema, defaultConfig, minSize, maxSize, defaultSize, render(config, ctx), settingsPanel?, dataDeps }`. First-party widgets use React. Plugin widgets are declarative descriptors with a fixed set of renderers (list, stat, chart, progress, text), never HTML.
Acceptance:

- Every existing dashboard widget is re-registered under the new contract with no visible change.
- A plugin widget with a bad config schema is rejected at load with a logged reason and does not break the page.
- A widget that throws renders an error card with a retry, and other widgets are unaffected (error boundary per widget).
  Sub-features:
- [ ] DSG-005.1 Contract types and registry.
- [ ] DSG-005.2 Port existing widgets.
- [ ] DSG-005.3 Declarative renderer set for plugins (list, stat, chart, progress, text, button).
- [ ] DSG-005.4 Per-widget error boundary.
- [ ] DSG-005.5 `dataDeps` so widgets refetch only when their data changes.

### DSG-006 [ ] Widget settings panel

Source: Notion (block settings)
Priority: P1 Effort: M Depends on: DSG-005
Summary: A generated form from `configSchema` (toggle, number, select, text, color token, property picker, database picker, view picker, date range). Widgets can supply a custom panel for complex settings.
Acceptance: invalid input shows inline errors and never saves; changes preview live; reset to defaults.
Sub-features:

- [ ] DSG-006.1 Schema to form generator.
- [ ] DSG-006.2 Pickers for databases, views and properties.
- [ ] DSG-006.3 Live preview and reset.

### DSG-007 [ ] Multiple layouts, switching and defaults

Source: Notion (multiple views), Wonderspace (several scenes; idea only)
Priority: P1 Effort: M Depends on: DSG-001
Summary: A user can keep several dashboards ("Morning", "Exam week", "Deep work"), switch between them from the header, and set rules to auto-switch (by time of day, weekday, or an active exam countdown).
Acceptance: switching is instant; the rules are evaluated locally; the active layout is remembered per device.
Sub-features:

- [ ] DSG-007.1 Layout list and switcher.
- [ ] DSG-007.2 Auto-switch rules (time, weekday, mode: focus, exam).
- [ ] DSG-007.3 Duplicate, rename, delete, reorder.

### DSG-008 [ ] Layout templates and reset

Source: Notion (templates), Learning HUB
Priority: P1 Effort: M Depends on: DSG-001
Summary: Starter layouts: Minimal, Focus, Exam prep, Reading, Gamer, Planner. "Reset to default" restores the shipped dashboard. Templates are plain `LayoutDoc` and share the format of marketplace layouts.
Acceptance: applying a template never deletes the user's other layouts; it creates a new one.
Sub-features:

- [ ] DSG-008.1 Built-in templates.
- [ ] DSG-008.2 Apply as new layout.
- [ ] DSG-008.3 Reset to default.

## First-party widgets for the catalog

### DSG-010 [ ] Learning widgets

Source: Learning HUB
Priority: P0 Effort: L Depends on: DSG-005
Existing code: `DailyLoopWidget`, `NextUpCard`, `QuickReviewWidget`, readiness and retention components
Summary: Due cards and quick review, streak and XP, weak topics, exam countdown, readiness gauge, retention forecast, today's plan, upcoming reviews heat map, learning-technique of the day.
Sub-features:

- [ ] DSG-010.1 Due cards and quick review.
- [ ] DSG-010.2 Streak and XP.
- [ ] DSG-010.3 Exam countdown and readiness.
- [ ] DSG-010.4 Weak topics and remedial links.
- [ ] DSG-010.5 Retention forecast chart.
- [ ] DSG-010.6 Review heat map.
      Acceptance (for all): each shows a skeleton while loading, an empty state with a next action, and updates when underlying data changes within 2 seconds.

### DSG-011 [ ] Focus widgets

Source: Learning HUB, Wonderspace (timer and soundscape on the main screen; idea only)
Priority: P1 Effort: M Depends on: DSG-005, AMB area
Existing code: `TimerWidget`, `SoundscapeBar`
Summary: Timer with presets, ambient mixer, task of the moment, session history, Max Focus entry.
Sub-features:

- [ ] DSG-011.1 Timer (configurable presets).
- [ ] DSG-011.2 Mixer (AMB-020).
- [ ] DSG-011.3 Current task.
- [ ] DSG-011.4 Session log.

### DSG-012 [ ] Data widgets

Source: Notion (linked database views on dashboards)
Priority: P0 Effort: L Depends on: DBS-003
Summary: A widget that shows a database view: table, board, list, gallery, calendar or chart, with its own filters, bound to a database chosen in settings. Plus stat cards (a single aggregate with trend), progress bars and rollup displays.
Acceptance: embedded views edit the source data; filters set on the widget do not change the source view; "me" and "today" values work.
Sub-features:

- [ ] DSG-012.1 Database view widget (reuses `db_view` block component).
- [ ] DSG-012.2 Stat card with comparison to previous period.
- [ ] DSG-012.3 Progress and goal widget.
- [ ] DSG-012.4 Mini calendar and agenda from calendar feeds.

### DSG-013 [ ] Content widgets

Source: Notion (blocks anywhere), Wonderspace (notes and todo on screen; idea only)
Priority: P1 Effort: M Depends on: BLK-001
Summary: A pinned note (a page's blocks rendered in place), quick capture box (adds a row or a block), quote of the day (existing `quotes.ts`), link list, image, countdown to a date, greeting with name.
Sub-features:

- [ ] DSG-013.1 Pinned page widget.
- [ ] DSG-013.2 Quick capture to inbox page or database.
- [ ] DSG-013.3 Quote.
- [ ] DSG-013.4 Links, image, countdown, greeting.

### DSG-014 [ ] Decor widgets

Source: Wonderspace (aesthetic widgets over backgrounds; idea only), Notion (covers, icons)
Priority: P3 Effort: M Depends on: DSG-005
Summary: Clock (analog and digital, Arabic digits option), date, weather-free ambient scenes, divider, spacer, sticker from the bundled set, frame.
Acceptance: decor widgets are purely visual, hidden from screen readers when decorative, and respect reduced motion.
Sub-features:

- [ ] DSG-014.1 Clocks.
- [ ] DSG-014.2 Stickers and frames (original assets only).
- [ ] DSG-014.3 Spacer and divider.

## Page-level design

### DSG-020 [ ] Page layouts for notes pages

Source: Notion (full width, small text, page templates), AppFlowy (document width setting, RTL mode, page lock; verified)
Priority: P1 Effort: M Depends on: BLK-001
Summary: Page-level options: width (narrow, normal, wide, full), font family (display serif, sans, mono), text size, line spacing, direction (auto, LTR, RTL), cover with position, icon, header style, properties placement (top, side), and a sidebar outline.
Acceptance: options apply instantly and persist per page; defaults can be set per workspace; Arabic pages default to RTL by language detection with an override.
Sub-features:

- [ ] DSG-020.1 Page style options and storage.
- [ ] DSG-020.2 Cover and reposition (drag, saved framing).
- [ ] DSG-020.3 Direction auto-detect with override.
- [ ] DSG-020.4 Workspace defaults.

### DSG-021 [ ] Page templates with layout

Source: Notion (page templates), AppFlowy (template gallery, copy into workspace; verified for gallery)
Priority: P1 Effort: M Depends on: DSG-020, PGS templates
Summary: A page template is a block tree plus page style plus optional `LayoutDoc` header region. Applying one creates a page. Variables in templates (`{{date}}`, `{{title}}`, `{{course}}`) fill on creation.
Acceptance: templates that include learning blocks create their cards only after the user confirms; variables escape properly.
Sub-features:

- [ ] DSG-021.1 Template model and variables.
- [ ] DSG-021.2 Apply flow with preview.
- [ ] DSG-021.3 Built-in set: Cornell notes, lecture, book notes, exam sheet, weekly review, project, reading log.

### DSG-022 [ ] Header regions (hybrid pages)

Source: Notion (page header with linked views), Learning HUB
Priority: P2 Effort: L Depends on: DSG-002, BLK-001
Summary: A notes page can have a designed header region (a small grid of widgets above the body) such as a course page with progress, next review and resources.
Acceptance: the header is part of the page, exports as a table of key values in Markdown, and collapses to a toolbar on small screens.
Sub-features:

- [ ] DSG-022.1 Header grid on pages.
- [ ] DSG-022.2 Export fallback.
- [ ] DSG-022.3 Collapse behavior.

### DSG-040 [ ] Widget block (widgets inside notes)

Source: Notion (embedded views and blocks), Learning HUB
Priority: P1 Effort: M Depends on: DSG-005, BLK-003
Summary: Any widget can be inserted into a page body through the slash menu as a `widget` block holding `{ widget, config }`.
Acceptance: widget blocks resize with the column they sit in; their data stays live; exporting a page with widget blocks writes a short text description.
Sub-features:

- [ ] DSG-040.1 Block and render.
- [ ] DSG-040.2 Slash menu group "Widgets".
- [ ] DSG-040.3 Export fallback.

### DSG-050 [ ] Theme overrides per layout

Source: Learning HUB (design marketplace link)
Priority: P2 Effort: M Depends on: MKT-001
Summary: A layout or page may pin a theme (palette, density, radius, font pairing) different from the app theme, so an "Exam week" dashboard can be dark and quiet.
Acceptance: the override applies via scoped CSS variables on the surface root only, and leaves the rest of the app untouched; contrast checks run on the override.
Sub-features:

- [ ] DSG-050.1 Scoped token application.
- [ ] DSG-050.2 Contrast gate for overrides.

### DSG-060 [ ] Sharing and exporting designs

Source: Learning HUB (marketplace)
Priority: P1 Effort: M Depends on: DSG-001, MKT-010
Summary: Export a layout as a `.lhlayout` JSON file or a share string, and import one. Imported layouts are validated, widgets they use that the user lacks are shown as placeholders with an explanation, and data bindings (database ids) are stripped and re-bound through a mapping dialog.
Acceptance:

- Import never executes code and never binds to a database the user did not choose.
- A layout that references a plugin widget the user has not installed shows a clear placeholder.
- A share string round trips exactly.
  Sub-features:
- [ ] DSG-060.1 Export file and share string.
- [ ] DSG-060.2 Import with validation and preview.
- [ ] DSG-060.3 Data binding mapping dialog.
- [ ] DSG-060.4 Missing widget placeholders.

Research input: `../research/heptabase-inventory-01-core-model.md` and `../research/heptabase-inventory-02-ai-pricing-portability.md` (whiteboard and card model; the 100-card figure is advice, not a limit, and the shutdown pledge is not recovery proof).
