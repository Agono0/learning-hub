# 10.52 A deck's change log

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the answer to "what happened to this deck": a per-deck, learner-facing history of imports, source updates, moves, resets and bulk edits. The workspace audit log is `19-audit-log.md` in area 15 (PRM-040); this file is not that: AUD answers who did what across the workspace, CHS answers what changed in one deck, in the deck's own words, for the person who studies it.

Read in the tree before writing:

- The events already exist on the bus: imports (IMP-001's family), source updates (`28-deck-updates-from-a-source.md`), moves and copies (MVC-001, MVC-002), resets (RST-001), bulk browser edits (CBR-001). The log projects them per deck; no new event kinds are invented here.
- The projection table is `[ ]` new, migration number placeholder, because rebuilding from the bus on every view is not how the app reads its own screens.
- Retention of the log follows RET-001's schedule like everything else, stated in CHS-003.

### CHS-001 Every deck keeps a dated list of what changed it, written in plain words

- **Parent / sub-features:** root of 10.52. Children CHS-002 (what gets a line and what never does), CHS-003 (retention and the empty deck).
- **What it does:** The deck screen offers a history view: one line per change, newest first, each with the date, the kind and the count it touched.
- **Rules and edge cases:**
  - 1. A line is written for: an import into the deck, a source update applied, cards moved in or out, a copy made, a reset, a bulk edit from the browser, a rename and a settings change that affects scheduling.
  - 2. Each line is plain: "182 cards imported from biology.apkg", "31 cards moved to Chemistry", never an event name, because the reader is a learner, not an operator.
  - 3. The line names the actor where the workspace has more than one member, and omits the actor column entirely for a solo learner, per the spec's rule against performing surveillance for an audience of one.
  - 4. Individual reviews, grades and single-card edits never appear; the log is about the deck's shape, not the learner's work, and CHS-002 states the boundary.
  - 5. The view loads from the projection table and paginates by the shared cursor contract (PAPI-006's family), so an old deck's log does not arrive as one endless page.
  - 6. A test performs each change kind and asserts its plain-words line with date and count.
  - 7. A test asserts the actor column appears only in multi-member workspaces.
  - 8. A test reviews cards and asserts no line is written.
- **Data:** `deck_change_log(id, deck_id, kind, summary, count, actor_id, created_at)` (`new`), migration number placeholder.
- **API and events:** `GET /api/decks/:id/history` (`new`). No new event kinds; the projection consumes existing ones.
- **UI:** the history view on the deck screen.
- **Repo placement:** core `packages/core/src/decks/change-log.ts` (`new`), handler (`new`), tests (`new`).
- **Dependencies:** DKC-001, IMP-001, MVC-001, RST-001, PRM-040.
- **Acceptance:**
  - [ ] One plain-words line per change kind, dated and counted.
  - [ ] Actor shown only with real members.
  - [ ] Reviews never write lines.
  - [ ] Cursor pagination.
- **Test plan:** a per-kind test; an actor-visibility test; a no-review-lines test.
- **Sources:** our design; the event vocabulary was read from the cited files.
- **Baseline:** `[ ]` no deck history exists.
- **Arabic and RTL:** The line templates are translated with plural forms; dates use the locale's format.

### CHS-002 The log never becomes a watching tool, and its boundaries are stated

- **Parent / sub-features:** CHS-001. Children CHS-002.1 (the exclusions), CHS-002.2 (who can read it).
- **What it does:** The log covers changes to the deck's shape and nothing about anyone's study behavior; its read access follows the deck's own access.
- **Rules and edge cases:**
  - 1. Excluded by rule: reviews, grades, streaks, time spent, per-card state changes from studying, and anything derived from them; the list is stated in the entry so a later feature cannot sneak one in.
  - 2. The log answers what changed in the deck, never who studied what; that question belongs to nobody, per rule 8, and the log refuses to be a path to it.
  - 3. Read access follows the deck: whoever can open the deck can read its history, and there is no separate permission to manage.
  - 4. The log feeds no analytics surface, no digest and no report (RPT-002's family), stated where the projection is built.
  - 5. The audit log (PRM-040) remains the compliance surface; the deck log links to it for members with audit rights and says so, so the two are never confused.
  - 6. A test asserts the exclusion list holds over fixture events.
  - 7. A test asserts read access matches deck access and no analytic consumes the table.
- **Data:** the projection table (CHS-001).
- **API and events:** part of CHS-001's route. No new events.
- **UI:** the audit-log link for entitled members.
- **Repo placement:** core `packages/core/src/decks/change-log.ts` (`new`), tests (`new`).
- **Dependencies:** CHS-001, PRM-040, RPT-002.
- **Acceptance:**
  - [ ] The exclusion list is stated and enforced.
  - [ ] Access follows the deck.
  - [ ] No analytic or digest reads it.
  - [ ] The audit link is entitlement-gated.
- **Test plan:** an exclusion test; an access test.
- **Sources:** our design.
- **Baseline:** `[ ]` no log exists to bound.
- **Arabic and RTL:** The link label is translated.

### CHS-003 The log ages with retention, and an imported deck's log starts honest

- **Parent / sub-features:** CHS-001. Children CHS-003.1 (retention), CHS-003.2 (imports and copies).
- **What it does:** Log rows follow the workspace retention schedule; a deck created by import or copy opens its log with the line that made it, never with a fabricated past.
- **Rules and edge cases:**
  - 1. Retention prunes the log on RET-001's schedule with the other operational records, and the pruning is stated in the view's footer, because a history that silently truncates is a history that lies.
  - 2. A deck from an import (IMP-001's family) opens with its import line; a deck from a copy (DUP-001) opens with its "duplicated from" line; a fresh deck opens empty, and all three are the honest first page.
  - 3. A shared deck's history never travels with the share (DKC-007's rule applied to the log): the receiving deck starts its own log with the import line.
  - 4. Deck deletion takes the log with it (cascade), and an export (XAR-001's family) includes the log only in the lossless archive, never in the readable formats, because the readable export is for studying, not for provenance.
  - 5. A test prunes by the schedule and asserts the footer statement.
  - 6. A test asserts each origin's first line.
  - 7. A test shares and asserts the receiving log starts fresh.
- **Data:** the projection table (CHS-001).
- **API and events:** part of CHS-001's route. No new events.
- **UI:** the footer note.
- **Repo placement:** core `packages/core/src/decks/change-log.ts` (`new`), tests (`new`).
- **Dependencies:** CHS-001, RET-001, DKC-007, XAR-001.
- **Acceptance:**
  - [ ] Retention prunes with a stated footer.
  - [ ] Each origin opens with its honest first line.
  - [ ] Shares never carry history.
  - [ ] Deletion cascades; exports scope it to the archive.
- **Test plan:** a pruning test; an origin test; a share test.
- **Sources:** our design.
- **Baseline:** `[ ]` no log lifecycle exists.
- **Arabic and RTL:** The footer and first-line templates are translated.
