# Member seats: per-seat study state (design record, no code)

Status: draft for approval. Nothing here is written, migrated or merged.
Scope: what it takes for a member seat to get its own correct study data, and what that costs.
Evidence base: 359-endpoint sweep against main `cf2d6991e`, per-handler scoping reads, and a
schema audit over 82 study-related tables in `packages/db/src/schema/`.

## What a member seat is today

**A participant, not a learner.** It can be in a workspace, see shared content, leagues,
collaborative rooms and the online library, and it cannot study, because nothing in the study spine
knows who it is.

Part 1's nav gating (`#6795`, ten gated destinations) is the honest expression of that, not a
workaround for it, and it does not need apologising for: the nav was offering 136 destinations whose
own reads answer `403 not_owner`, and hiding them states the truth.

## The finding

Member seats are a role, a session, a capability set and a nav. There is no study surface behind
any of it.

- 8 of 359 swept endpoints answer a member with a 2xx: `/api/me`, `/api/chunks`, `/api/resurface`,
  `/api/collaborative`, `/api/leagues`, `/api/online/library`, `/api/online/rooms`,
  `/api/verify/certificate`.
- Three of those return a member's own data: `/api/me` (identity), `/api/chunks` and
  `/api/resurface`, both through `requireLearner(req)` into `readStudyState(principal.actorId, ...)`
  (`apps/web/src/server/study-state.ts`), a JSON blob keyed by actor.
- The other five are workspace-shared or public.
- `requireLearner` has three working callers (chunks, resurface, resurface/notes). Two more files
  mention it only to say it is deliberately not used: `/api/review` line 427 and `/api/review/undo`.

## Size

**4 of 82 study-related tables carry `actor_id`**: `user_sessions` (auth), `room_code_attempts`,
`gradebook_exports`, `learner_study_state`. None of the study spine does:

| table | actor | workspace | notes |
| --- | --- | --- | --- |
| `cards` | no | nullable | FSRS state on the row: due, stability, difficulty, elapsedDays, scheduledDays, reps, lapses, state, lastReview, learningStep |
| `revlog` | no | nullable | append-only review log: card_id, rating, state, times, zone offset. No reviewer |
| `revlog_undos` | no | nullable | undo tombstones |
| `streaks`, `streak_pauses`, `xp_events` | no | no | installation-wide |
| `mastery` | no | no | per-skill mastery, single learner |
| `elo_events`, `league_elo_events` | no | no | single learner |
| `exposure_events`, `study_days`, `study_plans` | no | no | single learner |
| `srl_sessions`, `practice_studio_sessions`, `practice_studio_attempts` | no | no | session records |
| `skill_graph_nodes`, `skill_graph_edges`, `skills`, `skill_edges` | no | no | curriculum |
| `learner_study_state` | yes | no | the only per-seat store |

Derivation, not independence: everything above is derived from `cards` and `revlog`, and neither
records who did the work. So there is nothing to derive a seat from. This is a project, not a
conversion: five families (cards/revlog, streak, XP, mastery, Elo) each need an expand-contract
migration, and `executeReview` writes all five in one transaction.

## Where per-seat state lives

New table `card_seat_state`, primary key `(card_id, actor_id)`, carrying exactly the FSRS-6 set
that is on `cards` today, indexed `(actor_id, due)` and `(actor_id, state)` because the queue is
"due for this seat, ordered".

Not `learner_study_state`: a JSON blob per (actor, surface) is right for one reading plan and wrong
for "cards due now", which needs a sorted index and a join.

## The revlog question, settled

Hard Rule #8 says `revlog` is never DELETEd or UPDATEd; undo writes a tombstone row instead.

**Decision: historical revlog rows stay NULL. No backfill.** A migration that rewrites every row of
an append-only evidence table makes recorded history indistinguishable from history that was never
recorded, which is the thing the rule exists to prevent. A migration is still a write; "one-off" is
a schedule, not an exemption. `actor_id` is added nullable and only new reviews carry an actor.

Consequences, to be written into the code where they bite:

- A NULL `actor_id` means "recorded before seats existed". It is not unknown data; it is the
  installation owner's, by inference, and only by inference.
- The owner reading their own history sees NULL rows as theirs. That inference lives in one
  function, named as an inference, and is used by the queue, the heatmap and the retention views.
- The skill graph treats NULL as the owner's. It must not drop unattributable rows, or the owner's
  own graph empties on the day this ships.
- For any member other than the owner, NULL rows are excluded. A member's history starts at the
  migration, and the UI should say so rather than show an empty graph with no explanation.

## Dated assumption (not a step)

**As of 2026-12-07, every existing review belongs to the installation owner.** That is true today
because there is no other possible author: `/api/review` and `/api/review/undo` refuse any non-owner
session, and `revlog` has no actor column to disagree with. It stops being true the moment a member
can grade. After that date the assumption is historical, and the NULL rows it covers are bounded by
it. The backfill of `card_seat_state` from `cards` for the owner rests on the same assumption.

## Migration order

1. Expand: create `card_seat_state`; copy every card's FSRS row into it for the owner's actor id;
   add `revlog.actor_id` nullable, no backfill.
2. Dual write, **conditional on the acting seat**: `executeReview` takes the acting `actorId`,
   always writes the seat row, and always writes `revlog.actor_id`. It writes `cards.*` **only when
   the acting actor is the installation owner.** A member's grade never touches the card row.
   The condition is temporary and exists only so that readers still on `cards.*` (this list, step 3)
   keep working for the owner while they are migrated; step 3 removes the last such reader and step
   4 removes the columns, and with them the condition. Written unconditionally, the member path
   works and the owner's FSRS schedule quietly follows every member review - which is the bug this
   project exists to remove, reintroduced by the migration itself.
3. Read switch: `/api/review` GET joins `card_seat_state` on `(card_id, actor_id = principal.actorId)`
   and stops reading the card-row FSRS columns. Same for heatmap, workload, metacognition,
   delayed-feedback corrections and skill-graph.
4. Contract: make `revlog.actor_id` mandatory **in the database, not by convention**, with a
   CHECK the schema can actually hold:

   ```sql
   ALTER TABLE revlog ADD CONSTRAINT revlog_actor_required
     CHECK (actor_id IS NOT NULL OR id < 1796686400000);
   ```

   `1796686400000` is the migration timestamp (2026-12-08T00:00:00Z as epoch ms) and `revlog.id`
   is already epoch ms of the review, so the constraint reads: history passes, every new row is
   refused at the database. The same number goes into the migration file and into this record, so
   the two cannot drift. "NOT NULL enforced by the write path" would mean the next write path
   someone adds can insert a NULL and the only thing stopping it is that everyone remembers -
   which is how we got here. Then drop the FSRS columns from `cards`, which is also what removes
   the step 2 condition.

Streak, XP, mastery and Elo repeat steps 1-4 each. They are smaller: one row per day or per skill
rather than one per card, and they have no append-only rule to work around.

Tenancy is not a blocker: the seat key is the card, not the workspace, so `cards.workspaceId`
staying nullable does not gate this.

## What the read path filters on

`actor_id = principal.actorId` on the seat table; `suspended = false` on the card; deck and course
ids as today; `cards.workspaceId` once tenancy is backfilled.

## The test that fails before and passes after

One workspace, two members, one shared deck, three cards. Member A grades card 1 Good.

1. Member B's queue still contains card 1 as due.
2. Member B's heatmap, workload and streak are empty.
3. Member A's due moved; A's revlog holds one row attributed to A; B's revlog holds none.
4. **The owner's queue, due counts, streak and XP are unchanged by any of it.** A conversion that
   only checks the member path would not notice the owner's schedule moving, and that is the
   likelier mistake of the two.

Today it fails at (1): both members read `cards.due`.

## What I followed and what I did not

Handler-level reference counts, not proof of the whole read path:

- Followed into the repo layer: `/api/review` (read the GET body: filters are `suspended = false`
  plus deck/course ids; the one `principal.actorId` use is the teaching profile, not the card
  query), `/api/cards`, `/api/chunks`, `/api/resurface`, `/api/review/undo`, `/api/reading` (the
  `allowMember` in that file is on the DELETE at line 254, not the GET).
- Not followed into the repo layer: `/api/planner/workload`, `/api/planner/week-suggestions`,
  `/api/planner/rebalance`, `/api/skill-graph`, `/api/srl/sessions`,
  `/api/practice-studio/sessions`, `/api/notes`, `/api/notes/import`, `/api/sites`. For those,
  "no direct evidence of seat scoping in the handler" is the honest statement; a handler that
  delegates to a filtering repo is not the same as one that reads the table raw.
- Not read at all: `apps/web/src/server/handlers/resurface/notes/route.ts` (counted as a
  `requireLearner` caller from the import, not from its body).

## Sequencing, and what would make it urgent

**After the current backlog pressure is off, not before.** Nothing here is on fire: a member cannot
study today, and no member has asked to. The change is five expand-contract migrations against the
table the whole product reads, and `executeReview` is the single transaction where all five meet
(cards UPDATE + revlog append + xp_events + streak + Elo/BKT mastery), so a rushed version breaks
the owner's own study loop rather than a member's.

Written to be picked up cold in two weeks, by someone who is not the author of this record.

It becomes urgent on either of two facts, and no sooner:

- a real member who wants to study - not a member who could in principle, but one who asks, or who
  is being told to by whoever runs the workspace;
- a workspace where the owner is not the only learner, i.e. someone else is already being asked to
  keep their study somewhere outside this app because the app would credit it to the owner.

Until one of those is true, this record is the deliverable.

## The two-member test, before the schema

The cheapest thing in the project and it is not the schema. It can be written against today's code,
and it fails today.

**Decision: write it now as a characterisation test that asserts the current broken behaviour
explicitly**, named so nobody mistakes it for a specification - `member seat: member B sees member
A's cards (known gap, see the seat design record)` - with the assertions inverted from the target
list above: B's queue contains A's graded card, B's revlog view shows A's review, and the owner's
counts move when a member grades. That is a true statement about the code as it stands, not a lie in
the suite, and it does the one job a document cannot: it makes an accidental `allowMember`
conversion fail loudly with a message that points at the fix.

The seat PR then flips it to the target assertions (B sees only their own, owner unchanged) and
renames it. The record carries both lists so the flip is mechanical.

## How a baseline row says a member is served

`scripts/seat-surface-baseline.json` records one row per member-serving route in `routeRows`, and the
row says which mechanism lets a member in:

- `builtinMember` - every capability the guard names is held by a built-in member role (`editor`,
  `commenter` or `viewer`), so a member whose role carries it reaches the route. **A two-member case
  is required for these, and only these**: the row is the claim, the case is the proof. The row
  carries a `case` field - the id of the case that proves it, or `pending` while it is owed -
  because a claim without its test should be visible in the artefact rather than in a paragraph.
  `pending` passes the default run and fails under `node scripts/check-seat-surface.mjs --strict`;
  the runner does not pass `--strict` yet, and turning it on is one flag in `package.json` once the
  cases land.
- `customRoleOnly` - the guard names a capability no built-in member role holds (`billing.view`,
  `members.read`, `audit.read`, `study.state`). A member passes the member arm and is refused
  `capability_missing` on the next line, so the arm serves nobody until a custom role is granted the
  capability. The row names that capability, which is what such a role would have to hold. **Do not
  delete the arm to tidy the built-in role**: the arm is live for that custom role today, and
  removing it would break the role to make the built-in set look smaller.
- `handlerChecked` - the guard names no capability and the handler decides for itself: `pageScope`,
  `databaseScope`, `courseActor`, `seatActor`, `requireRaidSeat`, `requireWorkspaceMember`,
  `memberActions`, `hasCapability`, `seatRead`, or `self` for a route that only ever reaches rows
  keyed on `principal.actorId`. The row names the mechanism so a reader can go and read it.

The rule this replaces said "member-serving routes need a two-member case before they are added
here". That is right for the first kind and wrong for the other two: a two-member case for a route a
built-in role cannot reach proves nothing, and refusing the row would have deleted the record of a
route that serves a custom role today. `--write` marks a route nobody has classified `unreviewed`,
and the check fails on that, so a new member route still cannot land without a person reading it.

## What this means for part 1

`#6795` (ten gated destinations, an honest nav) is the right thing to have landed either way. It
is a placeholder over an unbuilt feature, not a fix to a working one, and the issue text should say
so: a member seat is offered no study surface because none exists yet, not because a flag is wrong.
