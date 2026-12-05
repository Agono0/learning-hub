# 32.4 Brainwriting and merge

**Status:** reachable - `apps/web/app/ideas/page.tsx` exists and the import graph reaches it; `packages/core/tests/ai-transport.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 57ec4eb of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `apps/web/src/server/handlers/ideas/brainwrite/route.ts`, `packages/core/src/ai/prompts.ts` (BRAINWRITE_SYSTEM, brainwritePrompt), `packages/core/src/ideas.ts` (brainwritingMerge, normalizedSimilarity), and the brainwriting panel in `apps/web/app/ideas/page.tsx`.

### IDE-107 Brainwriting session with an AI partner

- **Parent / sub-features:** area 32. Child IDE-108.
- **What it does:** A brainwriting 6-3-5 style session. The user enters a topic and their own ideas; the AI partner generates six genuinely different angles (its system instruction demands remote analogies and constraint flips and forbids paraphrases), and the response comes back merged with the user's list, near-duplicates dropped. When no AI is configured, the page offers a manual envelope through TransportPanel or a paste-your-own-rounds path, and both run the same merge.
- **Rules and edge cases:**
  1. The topic is required, trimmed, and capped at 500 characters.
  2. `userIdeas` is capped at 50 entries of 1,000 characters each, because everything goes into one paid model request; blank lines are dropped before the call.
  3. The model must return a JSON object with at least one non-empty idea string, enforced by a zod schema.
  4. Provider errors go through `aiErrorResponse`, so base URLs, model ids and upstream statuses stay server-side.
  5. The response returns the raw AI list as `aiIdeas` alongside `merged` and `dropped`, so the caller can see exactly what was filtered.
  6. In manual mode the TransportPanel feature `brainwrite` (kind json, schema `{"ideas": [...]}`) validates pasted output before the merge runs.
- **Data:** none persisted; the session returns strings only.
- **API and events:** `POST /api/ideas/brainwrite { topic, userIdeas }`. No events.
- **UI:** brainwriting panel on `/ideas`: topic input, ideas textarea, Generate + merge button, merged list, and a line counting dropped near-duplicates.
- **Repo placement:** handler `apps/web/src/server/handlers/ideas/brainwrite/route.ts`; AI text `packages/core/src/ai/prompts.ts`; transport feature `packages/core/src/ai/transport.ts`; page `apps/web/app/ideas/page.tsx`.
- **Dependencies:** IDE-108; AIF-004 for the per-feature AI switch.
- **Acceptance:**
  - [ ] A topic with user ideas returns merged and dropped lists plus the raw AI ideas.
  - [ ] An over-limit topic or idea list is rejected by validation.
  - [ ] With AI unconfigured, the manual path merges pasted ideas through the same dedupe.
- **Test plan:** handler test with a stub AI client; validation tests at the caps; manual browser pass in both AI modes.
- **Sources:** repo verified at 57ec4eb: `apps/web/src/server/handlers/ideas/brainwrite/route.ts`, `packages/core/src/ai/prompts.ts`, `packages/core/src/ai/transport.ts`, `apps/web/app/ideas/page.tsx`.
- **Baseline:** [x] implemented: the route, the AI text and both page modes ship.
- **Arabic and RTL:** ideas are free text in any language; the model instruction is English. No direction-specific behavior.

### IDE-108 Paraphrase dedupe merge, human ideas keep priority

- **Parent / sub-features:** IDE-107.
- **What it does:** `brainwritingMerge` merges the user's own list with AI ideas and drops any AI idea whose bag-of-words Jaccard similarity to any user idea exceeds 0.85. User ideas always survive; only AI ideas can be dropped.
- **Rules and edge cases:**
  1. Tokenization lowercases, replaces every character that is not a Unicode letter, number or space, and drops one-character tokens.
  2. Two empty strings score 1; an empty string against a non-empty one scores 0.
  3. The comparison is strict: similarity exactly 0.85 survives, only above 0.85 is dropped.
  4. The threshold is a parameter with default 0.85; every shipped caller uses the default.
  5. Duplicates inside the user's own list are kept exactly as entered.
  6. The same function runs server-side in the brainwrite route and client-side for both manual paths, so dedupe behavior is identical across modes.
- **Data:** none persisted; pure function over strings.
- **API and events:** none directly; used by `POST /api/ideas/brainwrite` and the page's manual paths.
- **UI:** the merged list and the dropped count line in the brainwriting panel.
- **Repo placement:** core `packages/core/src/ideas.ts`; tests `packages/core/tests/ideas.test.ts`.
- **Dependencies:** none.
- **Acceptance:**
  - [ ] A paraphrase of a user idea is dropped and reported in dropped.
  - [ ] A genuinely new AI idea is merged.
  - [ ] User ideas are never dropped, even when duplicated among themselves.
- **Test plan:** unit tests in `packages/core/tests/ideas.test.ts` cover the paraphrase drop, user-keep and the similarity edge values.
- **Sources:** repo verified at 57ec4eb: `packages/core/src/ideas.ts`, `packages/core/tests/ideas.test.ts`.
- **Baseline:** [x] implemented: brainwritingMerge and normalizedSimilarity ship with tests.
- **Arabic and RTL:** tokenization is Unicode-aware, so Arabic words tokenize correctly; there is no folding of Arabic diacritics, so the same word with and without harakat scores lower than an exact repeat.
