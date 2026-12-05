# 10.111 A saved custom selection

Header: repo read at branch head `d02cd67d` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the named, kept version of a custom session: a selection the learner saves once and re-runs, whose membership is recomputed each time. The one-off session is `107-building-a-custom-session.md` (CSM-001's family), whose builder, count-first and practice rules this file reuses; reviewing ahead is `61-reviewing-ahead-of-schedule.md`.

Read in the tree before writing:

- `107-building-a-custom-session.md` (the session a saved selection opens)
- `../research/anki-inventory-01-core-model-studying.md` section 2.5 (Anki's filtered decks: gather outside normal limits for cramming, tag focus, catch-up; cards keep a home deck and return to it)

### FDK-001 A custom session can be saved by name and re-run, with membership recomputed at open

- **Parent / sub-features:** CSM-001's family.
- **What it does:** The custom-session builder offers "save this selection"; a saved selection keeps its source, filter, size and order, appears in the deck list's own section, and opening it builds a fresh session over whatever cards match now.
- **Rules and edge cases:**
  - 1. Membership is recomputed at every open, never frozen at save, because the selection is a query ("due cards tagged verb"), and a frozen copy is a snapshot wearing a query's name; the open-time count is shown exactly as CSM-001's preview does.
  - 2. Cards never move: a saved selection is a view, not a container, so a card's deck, scheduling state and history stay exactly where they are (Anki's home-deck rule, adopted as ours: the card always lives at home).
  - 3. A selection whose query now matches zero cards says so and offers to edit or delete itself, never opening an empty session (CSM-001 rule 4, inherited).
  - 4. The session a selection opens is CSM-001's session: same grading choice (CSM-002), same undo, same summary, because the saved part is the choosing, not the answering.
  - 5. A selection is personal and per workspace: it never travels with a shared deck (DKC-007's rule), never appears to an admin (LPM-001's stance) and deletes with the account under ACD-001's cascade.
  - 6. Renaming, editing and deleting a selection are ordinary acts with no ceremony, because a saved query is a convenience, not a commitment.
  - 7. A test covers recompute-at-open, the zero-match state and the never-moved card's scheduling state.
- **Data:** a new migration `0115_saved_selections`: `savedSelections` (id, userId, workspaceId, name, sourceJson, filterJson, sizeLimit, order, createdAt, updatedAt).
- **API and events:** `POST /api/selections`, `PATCH`, `DELETE`, `POST /api/selections/:id/run` (`new`); event `selection.run`.
- **UI:** the builder's save action; the selections section in the deck list with counts at open.
- **Repo placement:** the routes (`apps/web`, `new`), the recompute query beside CSM-001's selection query (`packages/core/src/study-session/`, `new`), the migration with the others.
- **Dependencies:** CSM-001; CSM-002; DKC-007's family; LPM-001; ACD-001.
- **Acceptance:**
  - [ ] Open recomputes; cards never move; zero-match reads honestly; runs land in CSM-001's session.
- **Test plan:** the three cases.
- **Sources:** `../research/anki-inventory-01-core-model-studying.md` section 2.5 (filtered decks, home-deck return) and our design.
- **Baseline:** [ ] no saved selection exists; only one-off sessions.
- **Arabic and RTL:** the section and editor mirror; names keep the author's direction.

### FDK-002 A selection's description tells the learner what it will gather, in words

- **Parent / sub-features:** FDK-001.
- **What it does:** Each saved selection shows a one-line generated description of its query - "due and new cards tagged verb, up to 30, shuffled" - so a stale selection is understandable months later.
- **Rules and edge cases:**
  - 1. The line is generated from the stored query, never the learner's free text, because prose drifts from the query and the query is the truth (the generated-copy discipline CRQ-002 uses).
  - 2. When an edit changes the query, the line changes with it in the same save, because two versions of one query on one screen is a confusion factory.
  - 3. A test covers the generated line against a stored query and its update.
- **Data:** none.
- **API and events:** none.
- **UI:** the description line under the selection's name.
- **Repo placement:** with FDK-001.
- **Dependencies:** FDK-001.
- **Acceptance:**
  - [ ] The line always matches the stored query.
- **Test plan:** the generation test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the line localizes.
