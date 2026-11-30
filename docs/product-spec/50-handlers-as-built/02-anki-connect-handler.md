# 50.2 AnkiConnect handler (AS-BUILT)

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: read at origin/main `fbc23572355a94d67dc050de080681caf2c50f0c`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/anki/connect/route.ts` (re-exported by `apps/web/app/api/anki/connect/route.ts`), `packages/core/src/anki-connect/index.ts`, `packages/db/src/repos/knowledge-graph.ts` and the `anki_sync_mappings` table in `packages/db/src/schema.ts`. The inventory entry for this route is in `26-local-sync-device-discovery/215-api-handlers-a.md`; these entries state what that entry leaves out. Nothing here was run; every rule was read in code.

### ANK-101 Connection test: a configuration answer, not a probe

- **Parent / sub-features:** ANK (AnkiConnect handler). Children: ANK-102, ANK-103.
- **What it does:** The settings page has a "test connection" button for the Live Anki Sync section. It posts the action `test_connection` and shows a green or red status line. The server never contacts Anki on this path, so the answer says the app is set up for the loopback address, not that Anki is running.
- **Rules and edge cases:**
  1. `POST /api/anki/connect` with `{ "action": "test_connection" }` builds the AnkiConnect version request (`action: 'version'`, `version: 6`) with `buildAnkiVersionRequest` and returns it with the fixed loopback address `http://127.0.0.1:8765` and `status: 'ready'`. No `fetch`, socket or timeout exists in the handler or in the core module.
  2. The response is always `ok: true` for a valid body. The `else` branch in the settings page that says "Could not reach AnkiConnect on 127.0.0.1:8765" can only run if `ok` is false, which this route never returns.
  3. The red message "AnkiConnect loopback unreachable. Ensure Anki is running with AnkiConnect add-on (2055492159)." appears only when the request itself throws, for example when the app server is down or the body fails validation. It does not mean Anki is down.
  4. The green message reads "AnkiConnect ready on {loopbackUrl} (v6 API configured)." The wording says configured, which is accurate; a learner can still read it as a live check.
  5. `syncMode` is accepted with the request (default `live_loopback`) and validated, but the test action ignores it.
  6. An unknown `action` value fails the Zod enum in `readJson` and returns 400 before any branch runs.
  7. The address is a constant in the handler. Nothing reads a configured port or host, so a learner who moved AnkiConnect to another port cannot test it through this route.
- **Data:** none stored; the response carries `{ ok, loopbackUrl, requestPayload, status }`.
- **API and events:** `POST /api/anki/connect`, action `test_connection`. No events.
- **UI:** `apps/web/app/settings/page.tsx` lines 1753 to 1782 (`testConnection` is defined at line 1753), shown while `isTesting`, with the status line under the button.
- **Repo placement:** handler branch at `apps/web/src/server/handlers/anki/connect/route.ts` lines 29 to 38; `buildAnkiVersionRequest` in `packages/core/src/anki-connect/index.ts` line 91.
- **Dependencies:** the Anki sync-mode setting kept in the browser (settings page `lh-anki-mode`, device local); ANK-102.
- **Acceptance:**
  - [ ] `test_connection` returns 200 with `status: 'ready'` and the version payload while no Anki process is running (documents the present state).
  - [ ] The settings page never shows the green line unless `ok` is true.
  - [ ] A body with an unknown action returns 400.
  - [ ] A real reachability probe is a new rule and needs its own entry before it is built.
- **Test plan:** handler test for the other outcomes above (the smoke step covers the happy path); component test that mocks `ok: false` to cover the red path that the route cannot produce today.
- **Sources:** the three files above (read); `apps/web/app/settings/page.tsx` lines 1446, 1499 to 1502, 1744 to 1782 (read).
- **Baseline:** [~] the endpoint and UI ship; the check is a stub, and the only test is one smoke step in `apps/web/tests/routes-smoke.test.ts` (lines 1516 to 1522) that asserts status 200, `ok` true and the 8765 address.
- **Arabic and RTL:** the status strings are English; the loopback address is Latin digits in any locale.

### ANK-102 Saving a card mapping

- **Parent / sub-features:** ANK. Parent ANK-101.
- **What it does:** The action `sync_card` records which Anki note, and optionally which Anki card, matches a Learning HUB card, and stamps the time. It records the link only. It does not send the card to Anki, does not read anything back, and does not change the card.
- **Rules and edge cases:**
  1. The body needs `cardId` and `ankiNoteId`, both positive integers by schema. If either is absent the handler returns `400` with `{ ok: false, error: 'cardId and ankiNoteId required' }` before any write. Zod already rejects zero, negatives and non-integers on those fields through `readJson`.
  2. `ankiCardId` is optional. When it is absent the stored value becomes null, so a second call without it erases a previously stored Anki card id.
  3. `syncMode` defaults to `live_loopback` and is stored as sent. The three values `live_loopback`, `apkg_export` and `mirror_readonly` all produce the same write and the same response; the route does not branch on the mode.
  4. The write is an upsert keyed on `cardId` (one mapping per card). A second call for the same card replaces the note id, card id, mode and timestamp. Two cards may point at the same Anki note, because only `anki_note_id` has a plain index, not a unique one.
  5. `lastSyncAt` is set to the server clock on every call. It means "last time a mapping was saved", not "last time data moved".
  6. The response is `{ ok: true, cardId, ankiNoteId }` and omits the stored mode and timestamp.
  7. No check runs that the card exists. The table has a foreign key from `card_id` to `cards.id` with cascade delete, so a deleted card removes its mapping, but an id that never existed makes the insert violate the key. The route has no catch for that, and `withRoute` maps a plain database error to a 500 "Internal error" (`apps/web/src/lib/api.ts` lines 229 to 234). This path was read, not run.
  8. No Anki call, no AnkiConnect `addNote` (the core module builds that payload in `buildAddNoteRequest`, but no route sends it) and no event follow the write.
- **Data:** table `anki_sync_mappings`: `card_id` (integer primary key, FK to `cards` with cascade delete), `anki_note_id` (integer, not null), `anki_card_id` (integer, nullable), `sync_mode` (text, default `live_loopback`), `last_sync_at` (ISO text, default now); index `anki_mappings_note_idx` on `anki_note_id`.
- **API and events:** `POST /api/anki/connect`, action `sync_card`. No events.
- **UI:** no caller of `sync_card` in `apps/web/app` or `apps/web/src`; the only call found is the smoke test above. The settings page only reads the count.
- **Repo placement:** handler lines 40 to 55; `upsertAnkiMapping` in `packages/db/src/repos/knowledge-graph.ts` lines 113 to 138; schema in `packages/db/src/schema.ts` lines 1754 to 1771; migration `packages/db/src/migrations/014-knowledge-graph.ts`.
- **Dependencies:** ANK-103 for reading the rows back; the Anki export and import code in `packages/core/src` (`anki-export.ts`, `anki-import`) is a separate entry point and is not used here.
- **Acceptance:**
  - [ ] A call without `cardId` or `ankiNoteId` writes nothing.
  - [ ] Two calls for one card leave one row with the newer values.
  - [ ] A call with no `ankiCardId` after one with it stores null.
  - [ ] An unknown `cardId` returns a 4xx instead of the present 500 (target; as built it follows the unhandled path in rule 7).
- **Test plan:** repo test for the upsert and the null overwrite; handler test for the 400 and for an unknown card id (decide the target status first). The smoke test in `apps/web/tests/routes-smoke.test.ts` (lines 1524 to 1533) saves one mapping for card 1 and asserts 200 only.
- **Sources:** the files above (read).
- **Baseline:** [~] the mapping write works; nothing consumes the mapping to move data, so the feature as named is only the bookkeeping half.
- **Arabic and RTL:** no direction-specific behavior; ids are numbers.

### ANK-103 Listing mappings: GET, the fall-through action and the cap

- **Parent / sub-features:** ANK. Parent ANK-102.
- **What it does:** Two reads return the saved mappings, newest first, up to 50. `GET` is used by the settings page to show a count; `POST` with the action `list_mappings` returns the same rows in a slightly different shape.
- **Rules and edge cases:**
  1. `GET /api/anki/connect` returns `{ ok: true, mappings, count }` where `count` is the length of the returned array, not the number of rows in the table. With 80 mappings the page shows "50 mapped cards synchronized".
  2. The query orders by `last_sync_at` descending and limits to 50. The handler passes 50 to `listAnkiMappings`; `rowLimit` clamps any caller value to 0 through 10000 and uses 50 for a negative or non-finite value.
  3. `POST` with `list_mappings` returns `{ ok: true, mappings }` with no `count`. It is the last statement of the handler, reached by fall-through, not by an explicit check, so any future action added to the enum without its own branch would also return the list.
  4. The two reads share the cap and have no paging, filter by card, or filter by mode. A client cannot reach row 51 or later through this route.
  5. Rows carry `cardId`, `ankiNoteId`, `ankiCardId` (null or number), `syncMode` and `lastSyncAt`. The settings page types them in `AnkiMappingsResponse`.
  6. Reads are not tied to a signed-in learner or a deck in the handler; the route returns whatever the local database holds.
  7. A mapping removed by deleting its card (cascade) drops out of both reads on the next call. There is no handler action to delete a mapping directly.
- **Data:** the same table as ANK-102; the response objects are plain rows.
- **API and events:** `GET /api/anki/connect`; `POST /api/anki/connect` with `list_mappings`. No events.
- **UI:** `apps/web/app/settings/page.tsx` line 1750 (query key `anki-mappings`) and line 1831 (`{count} mapped cards synchronized`), with 0 shown while loading or on error.
- **Repo placement:** handler lines 17 to 24 and 55 to 58; `listAnkiMappings` in `packages/db/src/repos/knowledge-graph.ts` lines 145 to 153; `rowLimit` in `packages/db/src/limits.ts`.
- **Dependencies:** ANK-102; `packages/db/src/limits.ts` (row-limit guard, covered at contract level elsewhere).
- **Acceptance:**
  - [ ] With 51 or more mappings both reads return exactly 50, newest first.
  - [ ] The page count equals the returned length (documents the present state; a true total would be a new rule).
  - [ ] `list_mappings` and `GET` return the same rows in the same order.
  - [ ] A negative limit passed to the repo returns 50 rows, not the whole table.
- **Test plan:** repo test with 60 rows asserting the cap and order; handler test comparing the two reads (the smoke test covers `GET` with one row); unit test of `rowLimit` for negative, NaN and over-max input.
- **Sources:** the files above (read); `packages/db/src/limits.ts` (read).
- **Baseline:** [x] works as described; the smoke test reads `count` greater than 0 only, and the count label understates large libraries.
- **Arabic and RTL:** the settings label is English; the count is a plain number.
