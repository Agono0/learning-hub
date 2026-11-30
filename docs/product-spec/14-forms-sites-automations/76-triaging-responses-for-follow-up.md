# 14.76 Triaging responses for follow-up

Header: repo read at branch head `52520c40` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the inbox's working states: which responses are new, which are handled, and who is on them. The inbox is FRS-002's family; response notifications are FRS-003; archiving is `75-archiving-old-responses.md` (RAR-001's family).

Read in the tree before writing:

- FRS-002 owns the inbox list; nothing owns its working states. Archiving (75's file) is storage hygiene; triage is work tracking, and the two states must not blur.

### FLW-001 Every response carries a triage state - new, seen or handled - set by stated acts, shown on the row

- **Parent / sub-features:** root of 14.76. Children FLW-002 (assigning to a person), FLW-003 (the counts and the filters).
- **What it does:** A response starts as new, becomes seen when a member opens it, and becomes handled by an explicit act; the state shows on the row and filters the inbox.
- **Rules and edge cases:**
  - 1. "Seen" is set by opening the response, never by a bulk import of eyeballs, and "handled" is always an explicit act with an actor, because a state that means nothing precise will soon mean nothing at all.
  - 2. The state is per response, shared across the workspace's members, because a lead inbox is a shared workload and per-person read flags fragment it into n private inboxes.
  - 3. The state changes nothing about storage, export or archiving: an exported file carries the state as a stated column (FRS-007's family), and archived rows keep theirs (RAR-001's family), because the state is work metadata, not a hiding place.
  - 4. Reopening is one click: handled to seen, with the actor recorded, because "handled" gets clicked too early on every real inbox and the way back must be boring.
  - 5. A test opens a response and asserts new to seen; marks handled and un-handles, with actors recorded.
  - 6. A test exports and asserts the state column.
- **Data:** `responses.triage_state, responses.triage_actor, responses.triage_at` (`new` columns, migration placeholder).
- **API and events:** the responses write path. Event `form.response.triaged`.
- **UI:** the state marker on the row and the handled action.
- **Repo placement:** the inbox beside FRS-002's family (`new`), tests (`new`).
- **Dependencies:** FRS-002, FRS-007, RAR-001.
- **Acceptance:**
  - [ ] Three states with precise triggers.
  - [ ] Shared across members.
  - [ ] Boring reversibility.
- **Test plan:** a state test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no triage state exists.
- **Arabic and RTL:** The state words are translated and the markers mirror.

### FLW-002 A response can be assigned to one member, and the assignment is a fact on the row, not a notification campaign

- **Parent / sub-features:** FLW-001. Children FLW-002.1 (the assignment), FLW-002.2 (the quiet rule).
- **What it does:** Any member can assign a response to one member including themselves; the row shows the assignee, and the assignee sees their assigned filter.
- **Rules and edge cases:**
  - 1. One assignee at a time, reassignment by any member, with actor and time recorded, because shared work needs a name on the row and musical chairs needs a trail.
  - 2. Assignment sends no mail and no push by itself; the assignee's "assigned to me" filter is the notification, because a form inbox that mails on every assignment is a notification firehose attached to a spreadsheet (`proposal`).
  - 3. Unassigning is explicit and recorded, because a response that silently loses its person is a dropped ball with no sound.
  - 4. Assignment never changes the triage state by itself, because "yours" and "handled" are different facts and conflating them is how rows end up owned and forgotten.
  - 5. A test assigns, reassigns and unassigns, and asserts the recorded facts and the filter.
  - 6. A test asserts no mail is sent on assignment.
- **Data:** `responses.assignee` (`new` column, nullable, migration placeholder).
- **API and events:** the responses write path. Events `form.response.assigned`, `form.response.unassigned`.
- **UI:** the assignee on the row, the assign action and the "assigned to me" filter.
- **Repo placement:** the inbox beside FRS-002's family (`new`), tests (`new`).
- **Dependencies:** FLW-001, FRS-002.
- **Acceptance:**
  - [ ] One assignee, recorded acts.
  - [ ] Filter, not mail.
  - [ ] State untouched by assignment.
- **Test plan:** an assignment test; a no-mail test.
- **Sources:** our design.
- **Baseline:** `[ ]` no assignment exists.
- **Arabic and RTL:** The actions and filter labels are translated.

### FLW-003 The inbox header counts the work: new, assigned-to-me, handled, and the filters match the counts

- **Parent / sub-features:** FLW-001. Children FLW-003.1 (the counts), FLW-003.2 (the honest empty states).
- **What it does:** The inbox header shows live counts for each triage state plus assigned-to-me for the viewer; every count is a filter that shows exactly those rows.
- **Rules and edge cases:**
  - 1. Each count is a click target that filters to exactly its rows, because a number you cannot inspect is a rumor.
  - 2. The counts respect the inbox's other filters (RAR-002's archive state, search), and the header says which scope it counts, because a "12 new" that ignores the current filter lies by omission.
  - 3. An empty filtered state says so in words - "nothing new" - never a bare blank, per the inbox's honesty discipline, because an empty inbox reads as a broken one without a sentence to say otherwise.
  - 4. Counts update on the same events the list does, with no separate refresh, because a header and a list that disagree are two sources of truth and one of them is lying.
  - 5. A test changes states and asserts the counts and the filtered lists agree.
  - 6. A test asserts the empty state's words.
- **Data:** no new storage; counts derive from the triage columns.
- **API and events:** the inbox read path.
- **UI:** the header counts and the empty states.
- **Repo placement:** the inbox beside FRS-002's family (`new`), tests (`new`).
- **Dependencies:** FLW-001, FLW-002, RAR-002, FRS-002.
- **Acceptance:**
  - [ ] Clickable, scope-honest counts.
  - [ ] Worded empty states.
  - [ ] Header and list always agree.
- **Test plan:** an agreement test; an empty-state test.
- **Sources:** our design.
- **Baseline:** `[ ]` no triage counts exist.
- **Arabic and RTL:** The counts and empty states are translated with localized numerals.
