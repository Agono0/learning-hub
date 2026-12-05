# 22.20 The worker: what it accepts, what it refuses and what it writes down

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-1401..1408 (notification reliability), REL-1501..1508 (support and access review) and REL-401..408 (release). Grounded in `apps/worker/src/index.ts` (the worker serves live study rooms, boss raids, a community deck and course library, and opt-in engagement, with `PUBLISH_MAX_BYTES` of 512KB for a publish body), `apps/worker/src/signed-request.ts` (the four authentication outcomes: anonymous with no credential, 401 for a malformed or stale one, 403 for a valid signature from an unregistered key, and identity taken from the `users` row rather than the request; `EXPECTED_HOST` fails closed with 503 when unset and the `Host` header is never trusted as the audience), `apps/worker/src/telemetry.ts` (the crash schema, `CRASH_LIMITS` including a 64KB streamed body cap, `sanitizeText`, `normalizeMessage` replacing UUIDs, hex addresses, entity ids and standalone numbers with placeholders, `computeCrashFingerprint` as SHA-256 over name plus normalized message, and per-IP rate limits), `apps/worker/src/body.ts` (`readBytesCapped`), and the Durable Object classes `StudyRoom`, `BossRaid` and `LeagueRoom`. This file is about the worker's own behaviour, not about the rooms it hosts.

### REL-2201 A request with no credential is anonymous, and one with a bad credential is refused

- **Parent / sub-features:** REL-1401, area 22. Children REL-2202 (host binding), REL-2204 (bodies).
- **What it does:** The worker treats an unauthenticated caller as anonymous and never downgrades a caller who tried to authenticate and failed.
- **Rules and edge cases:**
  - 1. A request with no credential header is anonymous, and the routes that need identity refuse it with a stated code rather than treating it as a user.
  - 2. A credential that is malformed, stale or does not verify is refused with 401, and no route falls back to anonymous for that request.
  - 3. A valid signature from a key not registered in `users` is refused with 403 and the register-required reason, because a signature is a key and not an identity.
  - 4. A valid signature from a registered key yields the id and alias from the `users` row, never from the request body or a header.
  - 5. The refusal codes are distinct and stable, so a client can tell "sign in again" from "register first".
  - 6. No route accepts an identity claim in a query parameter or a body field, and a test sends one and asserts it is ignored.
  - 7. A refused request writes one log line with the outcome and no credential material.
  - 8. A test sends each of the four cases and asserts the four outcomes, including that the malformed case never reaches a route handler.
- **Data:** none.
- **API and events:** the worker's request path. Events: none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/signed-request.ts` (exists).
- **Dependencies:** REL-1401.
- **Acceptance:**
  - [ ] No credential means anonymous, not refused silently.
  - [ ] A bad credential is refused with 401 and never downgraded.
  - [ ] An unregistered key is 403 with its own reason.
  - [ ] Identity comes from the `users` row.
- **Test plan:** the four-case test; a body-identity-claim test; a refusal-log test.
- **Sources:** `apps/worker/src/signed-request.ts:1` (the four semantics in the module comment).
- **Baseline:** `[x]` the semantics are implemented and documented.
- **Arabic and RTL:** Not applicable; refusals carry codes and the client renders its own text.

### REL-2202 The audience is the worker's own host, and it fails closed

- **Parent / sub-features:** REL-2201. Children REL-2203.
- **What it does:** A signed request is bound to the worker's configured host, and a worker without that configuration refuses credentialed work rather than trusting a header.
- **Rules and edge cases:**
  - 1. `EXPECTED_HOST` is the trusted host, and when it is unset every credentialed operation fails closed with 503.
  - 2. The request's `Host` header is never used as the audience, because it is caller-controlled.
  - 3. A signed request for another host is refused, and the refusal does not echo the expected host.
  - 4. The join assertion for a study room is bound to the same host, so a token for one deployment does not work on another.
  - 5. The 503 path is distinguishable from a 401, so an operator sees a misconfiguration rather than a user error.
  - 6. A misconfigured deployment is caught by a test that runs the handler with the variable unset and asserts 503 for every credentialed route.
  - 7. The refusal is logged once per deployment start rather than per request, so a misconfiguration does not flood the log.
  - 8. A test sets the variable to one host, signs for another, and asserts a refusal with no host echoed.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/signed-request.ts` (exists).
- **Dependencies:** REL-2201.
- **Acceptance:**
  - [ ] An unset host fails closed with 503.
  - [ ] The `Host` header is never the audience.
  - [ ] A cross-deployment token is refused.
  - [ ] The misconfiguration is logged once, not per request.
- **Test plan:** the unset-variable test; a cross-host refusal test; a log-count test.
- **Sources:** `apps/worker/src/signed-request.ts:16` (`EXPECTED_HOST` comment).
- **Baseline:** `[x]` implemented; the once-per-start log line is not.
- **Arabic and RTL:** Not applicable.

### REL-2203 A publish body and its limit, measured before decoding

- **Parent / sub-features:** REL-2202, REL-2204.
- **What it does:** A publish body is capped before it is parsed, so a large payload is refused without being read into memory.
- **Rules and edge cases:**
  - 1. The publish body cap is 512KB, and the limit is a named constant rather than a number in a handler.
  - 2. The body is counted in streamed bytes by `readBytesCapped` before decoding, so a compressed or chunked payload cannot exceed the cap by being small on the wire.
  - 3. A body over the cap is refused with a stated code and no partial parse.
  - 4. The crash telemetry body has its own 64KB cap, per `CRASH_LIMITS.bodyBytes`, and the two caps are separate constants.
  - 5. A body that is under the cap but fails its schema is refused with the field named, not with a generic bad request.
  - 6. The share string inside a publish is validated against `communityItemSchema` before anything is stored.
  - 7. A refused body writes no row and no object, and a test asserts the store is unchanged after a refusal.
  - 8. A test sends a body one byte over each cap and asserts both refusals, and a test sends a chunked body over the cap and asserts the same refusal.
- **Data:** none.
- **API and events:** the publish and telemetry routes.
- **UI:** none.
- **Repo placement:** `apps/worker/src/index.ts` (`PUBLISH_MAX_BYTES`, exists), `apps/worker/src/body.ts` (exists).
- **Dependencies:** REL-2202.
- **Acceptance:**
  - [ ] The cap is counted before decoding.
  - [ ] Both caps are named constants and separate.
  - [ ] A schema failure names the field.
  - [ ] A refused body leaves the store unchanged.
- **Test plan:** the one-byte-over test for each cap; a chunked-over-cap test; a store-unchanged test.
- **Sources:** `apps/worker/src/index.ts:17` (`PUBLISH_MAX_BYTES`), `apps/worker/src/telemetry.ts:14` (`CRASH_LIMITS`), `apps/worker/src/body.ts` (`readBytesCapped`).
- **Baseline:** `[x]` implemented; the store-unchanged test is not written.
- **Arabic and RTL:** Not applicable.

### REL-2204 A crash report that carries no identifier

- **Parent / sub-features:** REL-2201, REL-1501.
- **What it does:** A crash report from a client is stripped of identifiers before it is used, and the file states exactly what is replaced.
- **Rules and edge cases:**
  - 1. UUIDs, hex addresses, entity ids matching the `usr_`, `item_`, `raid_`, `room_`, `req_`, `job_` and `task_` prefixes, and standalone numbers are replaced with placeholders before anything is stored or sent.
  - 2. The message is lowercased and whitespace-collapsed after replacement, so the same crash from two devices groups together.
  - 3. The fingerprint is SHA-256 over the error name and the normalized message, and it is deterministic, so the same crash maps to the same issue.
  - 4. The stack is bounded at 16000 characters and the message at 2000, per `CRASH_LIMITS`, and an over-long field is refused rather than truncated silently.
  - 5. Breadcrumbs are bounded at 50 entries of 500 characters each.
  - 6. A report carries the platform, the app version and a timestamp, and no account id, no email and no device identifier beyond the ABI.
  - 7. The replacement rules are tested against a string containing each identifier shape, and the test asserts the output has no digits left outside placeholders.
  - 8. A test normalizes the same crash message with different ids and line numbers and asserts one fingerprint.
- **Data:** none stored by the worker beyond the issue it creates or comments on.
- **API and events:** the crash telemetry route. Events: none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/telemetry.ts` (exists).
- **Dependencies:** REL-2201, REL-1501.
- **Acceptance:**
  - [ ] Identifiers are replaced before storage.
  - [ ] The fingerprint is deterministic.
  - [ ] Over-long fields are refused, not truncated.
  - [ ] Two ids in the same message give one fingerprint.
- **Test plan:** the each-identifier-shape test; a one-fingerprint test; an over-long-field test.
- **Sources:** `apps/worker/src/telemetry.ts:186` (`normalizeMessage`), `:14` (`CRASH_LIMITS`), `:209` (`computeCrashFingerprint`).
- **Baseline:** `[x]` implemented and commented; the digit-free assertion test is not written.
- **Arabic and RTL:** Not applicable; the normalized message is lowercased Latin and the issue text is English.

### REL-2205 A crash report that turns into an issue, and the rate limit in front of it

- **Parent / sub-features:** REL-2204. Children REL-2206.
- **What it does:** A crash report creates one issue or comments on an existing one, and a flood from one address is limited rather than forwarded.
- **Rules and edge cases:**
  - 1. The first report for a fingerprint creates an issue; a later report comments on it rather than creating a duplicate.
  - 2. The comment carries the app version and the platform, so a reader can tell whether the crash persists after an update.
  - 3. The rate limit is per IP address, and a limited request is refused with a stated code and no issue write.
  - 4. The limit is stated as a number per window, and the window is named.
  - 5. A limited request is counted in the worker's own log, so a flood is visible without reading issues.
  - 6. The issue title is the fingerprint's short form plus the error name, and it contains no message text, so a person's path cannot appear in a title.
  - 7. A report that cannot create an issue because of a token problem is refused and logged, and the client is told the report was not recorded rather than being told it succeeded.
  - 8. A test sends the same crash twice and asserts one issue and one comment, and a test sends over the limit and asserts the refusal code.
- **Data:** none in the app database; issues live in the repository.
- **API and events:** the telemetry route. Events: none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/telemetry.ts` (exists).
- **Dependencies:** REL-2204.
- **Acceptance:**
  - [ ] One issue per fingerprint, later reports as comments.
  - [ ] The limit is stated and enforced with a code.
  - [ ] A limited request is logged.
  - [ ] A failed write is reported as a failure.
- **Test plan:** the twice-sent test; an over-limit test; a token-failure test.
- **Sources:** `apps/worker/src/telemetry.ts:1` (the proxy's stated job: sanitize, fingerprint, rate limit, create or comment).
- **Baseline:** `[x]` implemented; the token-failure path is unverified here and marked as such.
- **Arabic and RTL:** Not applicable.

### REL-2206 A room's state lives in one object, and what that means for a restart

- **Parent / sub-features:** REL-2205, SOC-1307.
- **What it does:** A live room, raid or league is held by one Durable Object, and the file states what survives a restart and what does not.
- **Rules and edge cases:**
  - 1. `StudyRoom`, `BossRaid` and `LeagueRoom` are separate object classes, and a room's messages and membership live with its object rather than in the app database.
  - 2. An object that restarts loses in-memory state and reloads what it persisted; the file states which fields are persisted and which are not, and the list is read from the class rather than assumed.
  - 3. A room code is generated by `makeRoomCode` from an alphabet without `0`, `1`, `I`, `L` and `O`, and a code is never reused for a different room while its object exists.
  - 4. Content posted into a room is filtered by `filterContentSafety` before it is accepted, per SOC-1305.
  - 5. A room that nobody joins closes on its own schedule, per SOC-1307, and the object is not kept alive by a health check.
  - 6. An object error is logged with the room code and no message content, per REL-2207.
  - 7. The file states that a room's history is not in the app database and therefore is not in the backup from REL-2103, which is a real limit a person should not discover later.
  - 8. A test restarts an object mid-room and asserts membership and the last stated state reload, and asserts a message that was not persisted is gone.
- **Data:** the Durable Object storage (exists); no app table.
- **API and events:** the room routes. Events: none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/study-room.ts`, `boss-raid.ts`, `league-room.ts` (exist).
- **Dependencies:** REL-2205, SOC-1307.
- **Acceptance:**
  - [ ] Persisted and in-memory fields are listed.
  - [ ] Codes are never reused while the object exists.
  - [ ] Room history is stated as outside the backup.
  - [ ] A restart test asserts what survives.
- **Test plan:** the restart test; a code-reuse test; a safety-filter test.
- **Sources:** `apps/worker/src/index.ts:1` (the object classes it exports), `packages/core/src/online/index.ts` (the room code alphabet and the safety filter).
- **Baseline:** `[~]` the objects exist; the persisted-field list and the backup limit are not stated.
- **Arabic and RTL:** Not applicable to storage; room text direction follows SOC-1305.

### REL-2207 What the worker logs, and what it never logs

- **Parent / sub-features:** REL-2206, REL-1504.
- **What it does:** The worker's log holds outcomes and counts, never message content and never a credential.
- **Rules and edge cases:**
  - 1. A log line carries the route, the outcome code, the room code where relevant, and the time; it carries no message text.
  - 2. No credential, signature, token or cookie value is logged, including in a refusal.
  - 3. A crash report's raw message is not logged before normalization, and the normalized form is what appears if it appears at all.
  - 4. A publish refusal logs the code and the size, not the body.
  - 5. Logs are kept for a stated period (`proposal`: 14 days) and the worker's platform retention is named as the real limit rather than claimed to be ours.
  - 6. The access review in REL-1504 covers who can read the worker's logs, and the file states that this is the platform's console rather than an app screen.
  - 7. A test sends a request with a distinctive string in the body and a credential header and asserts neither appears in the captured log.
  - 8. A test asserts every refusal code appears in a log line at least once across the four authentication outcomes.
- **Data:** the platform's log store, not an app table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/` (exists).
- **Dependencies:** REL-2206, REL-1504.
- **Acceptance:**
  - [ ] No message text and no credential in a log line.
  - [ ] A raw crash message is never logged.
  - [ ] Retention is stated as the platform's.
  - [ ] The body-and-credential test passes.
- **Test plan:** the distinctive-string test; a refusal-code-coverage test; a retention statement review.
- **Sources:** `apps/worker/src/telemetry.ts` (normalization before any write), REL-1504.
- **Baseline:** `[ ]` no stated log policy.
- **Arabic and RTL:** Not applicable.

### REL-2208 What the worker does not do, stated plainly

- **Parent / sub-features:** REL-2207.
- **What it does:** The file lists the things a reader might assume a worker does, so nobody builds on a guarantee that is not there.
- **Rules and edge cases:**
  - 1. The worker runs no scheduled job, and nothing in it retries a failed side effect on a timer.
  - 2. It stores no personal record beyond what a room's object holds for its lifetime, per REL-2206.
  - 3. It is not a backup destination and holds nothing the app database needs to restore, per REL-2103.
  - 4. It does not authenticate with a password or an email; identity is a signature and a registered key, per REL-2201.
  - 5. It does not translate, summarise or moderate with a model, and `filterContentSafety` is a fixed rule set rather than a classifier it calls out to.
  - 6. It does not serve the app's own pages, and a request for one is not routed here.
  - 7. It does not keep a room alive for a person who is not in it, per SOC-1307.
  - 8. A test asserts no scheduled handler is exported, and a test asserts no route in the worker writes to the app database tables.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/index.ts` (exists).
- **Dependencies:** REL-2207.
- **Acceptance:**
  - [ ] No scheduled handler exists.
  - [ ] The worker is not a backup destination.
  - [ ] Identity is signature-based only.
  - [ ] No model call is made from the worker.
- **Test plan:** the no-scheduled-handler test; a route-writes-app-tables test; a no-model-call test.
- **Sources:** `apps/worker/src/index.ts` (the exported handlers), `apps/worker/src/signed-request.ts`.
- **Baseline:** `[~]` the absences hold in the code; they are not stated in the product.
- **Arabic and RTL:** Not applicable.
