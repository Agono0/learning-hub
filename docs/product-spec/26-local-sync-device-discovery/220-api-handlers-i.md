# Device sync: API handlers I (goals by id, knowledge graph, habits by id, hud capture, ideas by id)

Grounded in `apps/web/src/server/handlers/{goals/[id]/route.ts,graph/route.ts,habits/[id]/route.ts,hud/capture/route.ts,ideas/[id]/route.ts}` (read this session).

### DISC-971 Goal by id route contract

- **What it does:** goals/[id]/route.ts (84 lines) reads, patches, or deletes one goal.
- **Repo placement:** `apps/web/src/server/handlers/goals/[id]/route.ts`.
- **Rules:**
  - PATCH validates a zod schema covering wish, outcome, obstacle, ifThenPlan, structured implementation-intention fields `ifCondition` and `thenAction` (each capped at `MAX_IF_THEN_CHARS`), and dueDate; the header comment cites Gollwitzer and Sheeran 2006 with effect size 0.65, recorded descriptively.
  - WOOP validation runs through `validateWoopGoal` from core; mutations go through `getGoal`, `updateGoal`, `deleteGoal` in `@learning-hub/db`, with eventBus emission.
- **Acceptance:**
  - [ ] if-then fields over the char cap are rejected.
  - [ ] Patches revalidate the WOOP structure.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/goals/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` goals repo; core WOOP validation.
- **Notes:** Structured if-then fields pair with PLAT-1407.

### DISC-972 Knowledge graph route contract

- **What it does:** graph/route.ts (207 lines) is `/api/graph`: the knowledge graph of notes, ideas, skills, and sampled cards as nodes with typed edges.
- **Repo placement:** `apps/web/src/server/handlers/graph/route.ts`.
- **Rules:**
  - Edges come from note_links, idea_links, skill_edges, and note-to-card links; cards are sampled rather than exhaustively included.
  - `?courseId=N` scopes the graph to one course instead: course to units to lessons to the course's skills, with prerequisite edges between those skills, forming the course mind map (the header references the repo's M5 milestone label, recorded descriptively).
- **Acceptance:**
  - [ ] The unscoped query returns the global typed-edge graph.
  - [ ] A courseId scope returns the course prerequisite map.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/graph/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` graph queries; `@/lib/query-params`.
- **Notes:** Client side is the interactive mindmap studio (PLAT-1396).

### DISC-973 Habit by id route contract

- **What it does:** habits/[id]/route.ts (57 lines) reads, patches, or deletes one habit.
- **Repo placement:** `apps/web/src/server/handlers/habits/[id]/route.ts`.
- **Rules:**
  - PATCH validates a zod schema covering name, cue, cueType, craving, response, reward, anchor, order (int), and archived (boolean); mutations go through `getHabit`, `updateHabit`, `deleteHabit` in `@learning-hub/db`.
- **Acceptance:**
  - [ ] Archiving is a flag, not a delete.
  - [ ] Unknown fields are rejected by the schema.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/habits/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` habits repo.
- **Notes:** Habit loop fields mirror the cue-craving-response-reward model.

### DISC-974 HUD capture route contract

- **What it does:** hud/capture/route.ts (70 lines) is `/api/hud/capture`: quick capture of thoughts, notes, and external URLs from the global HUD.
- **Repo placement:** `apps/web/src/server/handlers/hud/capture/route.ts`.
- **Rules:**
  - Capture bodies validate with zod: text (minimum 1 char) and an optional sourceUrl (valid URL or empty string).
  - Storage goes through `createQuickCapture`, `listQuickCaptures`, `markQuickCaptureProcessed`, and `deleteQuickCapture` in `@learning-hub/db`, with query-param helpers for id and limit.
- **Acceptance:**
  - [ ] Empty text is rejected.
  - [ ] A capture can be marked processed and listed.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/hud/capture/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` quick-capture repo; `@/lib/query-params`.
- **Notes:** Capture inbox processing happens elsewhere; this route only stores.

### DISC-975 Idea by id route contract

- **What it does:** ideas/[id]/route.ts (41 lines) reads (with links), updates (stage, promote-to-project, incubator resurface), or deletes one idea.
- **Repo placement:** `apps/web/src/server/handlers/ideas/[id]/route.ts`.
- **Rules:**
  - PATCH validates a zod schema covering title, content, stage (seed, growing, validated, project), tags, and the `resurface` and `promote` action flags; mutations go through `getIdeaDetail`, `updateIdea`, `deleteIdea` in `@learning-hub/db`.
- **Acceptance:**
  - [ ] Stage transitions follow the seed-to-project enum.
  - [ ] Promote and resurface are explicit flags, not implied edits.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/ideas/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` ideas repo.
- **Notes:** Ideas surface in the knowledge graph (DISC-972).
