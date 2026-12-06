# 13.48 Deck settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DEK-001, DEK-002, DEK-003, DEK-004, DEK-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DEK-001 Per-deck new-card daily limit

- **Parent / sub-features:** SET-004.
- **What it does:** each deck can override the account-level daily new-card limit with its own value.
- **Rules and edge cases:**
  1. The override never exceeds the account cap (LIM rules in the plans lane set account caps; this setting only lowers).
  2. A deck at its limit shows remaining-today as 0 with a tomorrow hint in its local midnight (TWF block).
  3. The override survives deck export and import as metadata.
  4. Removing the override reverts to the account value immediately.
- **Data:** Deck override in deck settings rows.
- **API and events:** Deck routes.
- **UI:** Limit field.
- **Repo placement:** Deck settings.
- **Dependencies:** SET-004, TWF-001.
- **Acceptance:**
  - [ ] Override above account cap is refused (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (cards verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DEK-002 Per-deck review order

- **Parent / sub-features:** DEK-001.
- **What it does:** a deck chooses its review order: due date, random, or oldest-retrievability-first (`proposal`).
- **Rules and edge cases:**
  1. The default is due date, matching the verified dueQueueSelector behavior.
  2. The choice is a deck setting, not per session.
  3. The queue screen states the active order.
  4. Changing order never reschedules any card, only the presentation order of due cards.
- **Data:** Order enum in deck settings rows.
- **API and events:** Deck routes.
- **UI:** Order picker.
- **Repo placement:** Deck settings.
- **Dependencies:** DEK-001, SET-039.
- **Acceptance:**
  - [ ] Changing order touches no schedule rows (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (fsrs verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order names are catalog entries.

### DEK-003 Deck archive and unarchive

- **Parent / sub-features:** DEK-001.
- **What it does:** archiving a deck hides it from queues and home without deleting anything.
- **Rules and edge cases:**
  1. Archived decks keep all scheduling state; unarchiving resumes exactly where it stopped.
  2. Archived decks are excluded from global search (SRC block) unless a show-archived filter is on.
  3. The deck list groups archived decks collapsed at the end with counts.
  4. Exports include archived state (ANK block).
- **Data:** Archived flag with timestamp.
- **API and events:** Deck routes.
- **UI:** Archive action; archived group.
- **Repo placement:** Deck list; deck settings.
- **Dependencies:** DEK-001, SRC-001.
- **Acceptance:**
  - [ ] Unarchive restores identical schedule state (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (cards verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DEK-004 Deck description and purpose field

- **Parent / sub-features:** DEK-001.
- **What it does:** a deck carries an optional description shown on its page and in pickers, plain text only.
- **Rules and edge cases:**
  1. Descriptions strip markup (verified validateCardContent pattern applied to deck fields).
  2. The picker truncates at two lines with full text on the deck page.
  3. Descriptions sync and export with the deck.
  4. Length caps at 500 characters (`proposal`) with a counter.
- **Data:** Description column on decks.
- **API and events:** Deck routes.
- **UI:** Description field.
- **Repo placement:** Deck settings; deck page.
- **Dependencies:** DEK-001.
- **Acceptance:**
  - [ ] Markup never renders from a description (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (cards verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Descriptions render bidi-safe with dir auto.

### DEK-005 Bulk deck operations

- **Parent / sub-features:** DEK-001.
- **What it does:** the deck list supports multi-select for archive, export and tag assignment.
- **Rules and edge cases:**
  1. Destructive operations are excluded from bulk actions; delete stays per-deck with its own confirm.
  2. Bulk export produces one file per deck in a zip, respecting archive limits (verified `archive-limits.ts`).
  3. Every bulk action reports per-deck outcomes.
  4. Selection survives filtering but not navigation away.
- **Data:** None beyond deck rows.
- **API and events:** Deck routes; export route.
- **UI:** Multi-select bar.
- **Repo placement:** Deck list.
- **Dependencies:** DEK-001, DEK-003.
- **Acceptance:**
  - [ ] Bulk archive reports each deck outcome (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (archive limits verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
