# 33.05 Expressive writing and the worry dump

**Status:** reachable - `apps/web/app/journal/page.tsx` exists and the import graph reaches it; `apps/web/tests/journal-history.test.ts` imports it; not driven in a browser.

Header: code read on branch docs/product-spec-1 (head 001cacf429b46026bbbd65e1d39731d27d6fb31a), plus the current `main` branch for the saved-day history view, which is not on the spec branch. Template: `../00-entry-template.md`. Prefix JRA. The worry dump is the third text field of a journal entry. The code comments describe it as the outlet for exam anxiety (the validator's comment cites expressive-writing research); this file describes what the product does with the text, not the research. Privacy rules for the field are partly owned by JRN-002 in `../13-settings-i18n/76-journal-settings-depth.md` and PLN-253 in `../19-study-planning/16-session-review-and-journal.md`; where shipped code differs, the entry says so.

### JRA-501 What the worry dump is and is not today

- **Parent / sub-features:** area 33. Siblings JRA-502, JRA-503, JRA-504.
- **What it does:** The daily view has a third text area, "Worry dump", with the placeholder "Worry dump, exam expressive writing empties working memory". It is free text saved with the day's entry. The product adds no timer, no structure and no exam link around it.
- **Rules and edge cases:**
  - 1. The field is optional. An entry with only a worry dump is valid, because `validateJournalEntry` accepts any one of the three text fields.
  - 2. The text is trimmed on save and blank becomes `null` (JRA-102).
  - 3. The MCP tool caps the worry dump at 4,000 characters. The web route has no cap, and the CLI `--worry` flag has none.
  - 4. Writing it pays nothing extra. The 15 XP is for the first write of the day, whichever field was used.
  - 5. Nothing links a worry dump to an exam date, a deck or a session, and the field has no prompt text beyond the placeholder.
  - 6. The text is read by the weekly coach count (`worryDumps`), by journal search, and by the AI reflection when a provider is configured (JRA-502).
  - 7. Clearing the box and saving sets the field to `null`, so a person can erase a worry the same way they wrote it, within that day's row.
- **Data:** `journal_entries.worry_dump`, nullable text.
- **API and events:** `worryDump` in `POST /api/journal`; `--worry` on the CLI; `worryDump` on `journal_write`.
- **UI:** third text area, `min-h-16`, in the daily view.
- **Repo placement:** `apps/web/app/journal/page.tsx`, `packages/core/src/journal.ts`, `packages/db/src/schema.ts`.
- **Dependencies:** JRA-101, JRN-002, PLN-253.
- **Acceptance:**
  - [ ] A day with only a worry dump saves and reads back unchanged.
  - [ ] The web route and the MCP tool apply the same maximum length.
  - [ ] Clearing the field and saving stores `null`.
- **Test plan:** a handler test for a worry-only body; a length test through the route; the existing validator test already covers worry-only validity.
- **Sources:** `apps/web/app/journal/page.tsx` (verified), `packages/core/src/journal.ts` (verified), `apps/mcp/src/tools/lifestyle.ts` (verified), `apps/cli/src/commands/lifestyle.ts` (verified), `packages/core/tests/motivation.test.ts` (verified).
- **Baseline:** `[x]` the field ships: `apps/web/app/journal/page.tsx`. `[ ]` no structure, timer or exam link.
- **Arabic and RTL:** the text area has no `dir` attribute, so the browser default applies. A person writing in Arabic should get automatic direction per paragraph (`dir="auto"`); the page does not set it.

### JRA-502 Worry text and the configured AI provider

- **Parent / sub-features:** JRA-501, JRA-603.
- **What it does:** AS-BUILT: when an AI provider other than none is configured, "AI coach reflection" sends the last seven days of entries, including each day's worry dump and gratitude text, to that provider. This diverges from PLN-253 rule 4 (an entry is not sent to any model or third party) and from the privacy line in STS-004 in `../08-ambient-focus/02-stats-and-journal.md`. The divergence stays open for reconciliation.
- **Rules and edge cases:**
  - 1. The route builds one line per day: date, mood out of 5, small wins, gratitude and worries, using a dash for an empty field, and sends it as the prompt with a fixed coach instruction.
  - 2. With provider `none`, nothing is sent. The route stores a locally built reflection instead (JRA-603).
  - 3. There is no per-field exclusion and no preview of what will be sent. The button label is the same for each field set.
  - 4. The provider's error text is not returned to the page. `aiErrorResponse` keeps base URLs and model names on the server.
  - 5. The generated insight is stored on the day's row and appears again through `GET /api/journal/ai` without calling the provider.
  - 6. The separate coach branch in the AI transport route sends counts and an average only, not the text, so the two paths differ in what leaves the device.
  - 7. A request that finds no entries in the window returns `ok: false` with a message and never calls the provider.
- **Data:** `journal_entries.ai_insight` holds the result.
- **API and events:** `POST /api/journal/ai`, `GET /api/journal/ai`.
- **UI:** the "AI coach reflection" button and result box in the daily view.
- **Repo placement:** `apps/web/src/server/handlers/journal/ai/route.ts`, `apps/web/src/server/handlers/ai/transport/route.ts`, `apps/web/app/journal/page.tsx`.
- **Dependencies:** JRA-501, JRA-603, PLN-253.
- **Acceptance:**
  - [ ] Before the first send the page states which fields go to which provider and asks once.
  - [ ] A person can exclude the worry dump from what is sent.
  - [ ] With provider none, no network request leaves the route.
- **Test plan:** a handler test with a fake client that records the prompt and asserts the worry text is absent when excluded; the existing smoke test covers the upsert of the insight.
- **Sources:** `apps/web/src/server/handlers/journal/ai/route.ts` (verified), `apps/web/src/server/handlers/ai/transport/route.ts` (verified), `apps/web/tests/routes-smoke.test.ts` (verified), `../08-ambient-focus/02-stats-and-journal.md` (verified).
- **Baseline:** `[x]` the send path ships: `apps/web/src/server/handlers/journal/ai/route.ts`. `[ ]` no consent step and no field exclusion.
- **Arabic and RTL:** the coach instruction is English and nothing asks the model to answer in the entry's language; Arabic entries may get English replies.

### JRA-503 Worry text in search and the embedding index

- **Parent / sub-features:** JRA-501.
- **What it does:** AS-BUILT: the worry dump is included in the global search index, the plain-text fallback search, the MCP journal search and the on-device embedding index. This diverges from JRN-002 rule 1 (journal entries are excluded from global search unless opted in) and PLN-253 rule 3. The divergence stays open for reconciliation.
- **Rules and edge cases:**
  - 1. Migration `018-fts-omni.ts` builds `fts_journal` over date, small wins, gratitude, worry dump and AI insight, and keeps it current with triggers.
  - 2. The global search in `packages/db/src/repos/search.ts` has a `journal` kind whose fallback query matches small wins, gratitude and worry dump with `LIKE`, titles the hit "Journal" plus the date, and links to `/journal`.
  - 3. `searchJournalEntries` in the journal repo lowercases the query and matches the same three fields plus `aiInsight`, in memory over all rows.
  - 4. The MCP tool `journal_search` returns whole rows, including the worry dump and the insight, to any connected client.
  - 5. `BODY_SQL.journal` in `packages/db/src/repos/power-tools.ts` embeds small wins, gratitude and worry dump. The Semantic Index panel states the model runs on the device and nothing leaves the machine.
  - 6. A search hit title shows only the date, but the matching itself confirms to anyone with the search box that a word occurs in the worry text.
- **Data:** `fts_journal` virtual table; rows in `embeddings` with kind `journal`.
- **API and events:** global search route, `journal_search` MCP tool.
- **UI:** the search page and its journal results.
- **Repo placement:** `packages/db/src/migrations/018-fts-omni.ts`, `packages/db/src/repos/search.ts`, `packages/db/src/repos/power-tools.ts`, `apps/mcp/src/tools/lifestyle.ts`.
- **Dependencies:** JRN-002, SRH-001, PLN-253.
- **Acceptance:**
  - [ ] A worry-only entry is absent from global search unless the person opts in.
  - [ ] The MCP search can leave out the worry dump.
  - [ ] The embedding index skips the worry dump when search is off for the journal.
- **Test plan:** `packages/db/tests/search.test.ts` already touches journal rows; add a case that a worry-only entry is not returned by the global search under the default setting.
- **Sources:** `packages/db/src/migrations/018-fts-omni.ts` (verified), `packages/db/src/repos/search.ts` (verified), `packages/db/src/repos/power-tools.ts` (verified), `apps/mcp/src/tools/lifestyle.ts` (verified), `apps/web/src/components/SemanticIndexPanel.tsx` (verified).
- **Baseline:** `[x]` journal text is excluded from global search, the embedding index and MCP search by default; the owner opts in with `POST /api/journal/privacy` or Settings, Privacy. `[ ]` the FTS table itself is still built over journal text, the gate is applied at query time; Arabic letter folding is unchanged.
- **Arabic and RTL:** `LIKE` and `toLowerCase` do not fold Arabic letter forms or remove diacritics, so a search for a word with a different hamza or tashkeel misses the entry. Folding belongs to the Arabic search lane.

### JRA-504 Hiding worry text in the saved-day view

- **Parent / sub-features:** JRA-501, JRA-503.
- **What it does:** MAIN ONLY: this behavior exists on `main` (files present at commit 68c2538) and is not in the docs-target code at docs/product-spec-1 (commit 001cacf429b46026bbbd65e1d39731d27d6fb31a, where every file named here returns 404). On `main`, a History tab lets a person read a past month, pick a day and see small wins and gratitude. The worry text sits behind a Reveal worry text button and is hidden each time a day is selected.
- **Rules and edge cases:**
  - 1. The component `JournalHistoryEntry` holds `showWorry` state, starts it false, and is keyed by entry so the reveal never follows the selection to another day.
  - 2. The page states the hiding is for display only, not encryption or access control, and that month search includes the worry field.
  - 3. History is read-only: it does not prefill today's form, award XP or call the save, AI or card routes.
  - 4. Search matches only the loaded month and searches small wins, gratitude and worry text, never the AI insight.
  - 5. The loaded response still contains the worry text, so browser tools can read it before the button is pressed.
  - 6. A missing mood shows "Not recorded", never zero.
  - 7. Months after the current one are not offered, and invalid months clamp to the current month.
- **Data:** none new; month ranges use the existing `GET /api/journal?from&to`.
- **API and events:** no new route; one range request per month.
- **UI:** History tab with previous and next month, a month picker, a loaded-month search box, a day list and the entry panel with states for loading, failed load with retry, empty month and no matches.
- **Repo placement:** `apps/web/src/components/journal/JournalHistoryEntry.tsx`, `apps/web/src/components/journal/JournalHistoryPanel.tsx`, `apps/web/src/lib/journal-history.ts` (all on `main`); `docs/journal-history.md`.
- **Dependencies:** JRA-501, JRN-005.
- **Acceptance:**
  - [ ] The worry text is not in the DOM until revealed, or the page keeps its "display only" statement.
  - [ ] Selecting another day hides the worry text again.
  - [ ] Browsing history sends no write request.
- **Test plan:** `apps/web/tests/journal-history.test.ts` covers month bounds, clamping, in-month search and selection; `apps/web/tests/ui/journal-history.spec.ts` covers the browser flows (both on `main`).
- **Sources:** `apps/web/src/components/journal/JournalHistoryEntry.tsx` (read on main, present at 68c2538, absent at 001cacf429b46026bbbd65e1d39731d27d6fb31a), `apps/web/src/lib/journal-history.ts` (same), `docs/journal-history.md` (same), `apps/web/tests/journal-history.test.ts` (same).
- **Baseline:** `[ ]` at the docs head docs/product-spec-1 (`apps/web/app/journal/page.tsx` there has three tabs and no history). `[x]` on `main` only: `apps/web/src/components/journal/JournalHistoryPanel.tsx`.
- **Arabic and RTL:** the month picker is a native `type="month"` input, which follows the browser locale. The entry text uses `whitespace-pre-wrap` with no `dir` attribute, so mixed Arabic and Latin text relies on the browser default.
