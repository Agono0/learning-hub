# 11.7 Threat notes for sharing and imports

**Status:** reachable - `apps/web/app/settings/security/page.tsx` exists and the import graph reaches it; `apps/web/tests/local-log.test.ts` imports it; not driven in a browser.

Every input that crosses a trust boundary is treated as hostile: a share envelope from a stranger, a channel manifest from a host we do not control, an imported HTML file, a pasted link. Paths checked at branch head `472d86fa`.

### PRM-070 A share import is hostile input

- **Parent / sub-features:** children PRM-070.1 (size caps), PRM-070.2 (host policy), PRM-070.3 (schema first)
- **What it does:** An imported envelope or channel manifest is validated against a schema and a size budget before any of it is stored or rendered. A failure names the rule that refused it and stores nothing.
- **Rules and edge cases:**
  - 1. `bounded-body.ts` caps a manifest at 16 MiB (`MAX_MANIFEST_BODY_BYTES`), an item at 1 MiB (`MAX_ITEM_CONTENT_BYTES`), 200 versions per manifest, 10,000 items per version, content depth 32 and 100,000 nodes.
  - 2. `host-policy.ts` checks the host before a fetch, refuses private address ranges through `classifyIp`, and allows at most 3 redirect hops (`MAX_REDIRECT_HOPS`).
  - 3. A redirect is never followed automatically: the importer re-checks the new host with the same policy and counts the hop.
  - 4. Validation order is: size, then schema, then references, then content. A refusal at any step stores nothing and leaves no partial row.
  - 5. A manifest with an unknown field fails strict validation rather than dropping the field silently.
  - 6. Every refusal has a stable error code from `codeForStatus` in `transport.ts` plus a reason string that names the cap that was hit.
- **Data:** no new table; caps live as constants in `packages/core/src/share-channels/bounded-body.ts`.
- **API and events:** import routes under `apps/web/src/server/handlers/share/import/` and `apps/server/src/routes/share-channels.ts`. Event `import.refused` with the code, sampled once per hour per principal.
- **UI:** Import dialog shows the refusal reason in words (`This file is larger than 16 MB`) and keeps the file picker open for another try.
- **Repo placement:** core `packages/core/src/share-channels/bounded-body.ts`, `host-policy.ts`, `transport.ts`, handler `apps/web/src/server/handlers/share/import/route.ts` (extend), tests `packages/core/tests/share-channels-caps.test.ts` (new).
- **Dependencies:** PRM-025, PRM-072, 14.
- **Acceptance:**
  - [ ] Every cap in `bounded-body.ts` has a test that hits it.
  - [ ] A redirect is re-checked and counted.
  - [ ] Private address ranges are refused.
  - [ ] A refusal stores nothing.
- **Test plan:** unit (cap boundaries at limit and limit plus one), handler (import a 20 MiB manifest), UI (reason copy), manual script (import from a host that redirects to a private address).
- **Sources:** our design; the caps and `MAX_REDIRECT_HOPS` are read from `packages/core/src/share-channels/bounded-body.ts` and `host-policy.ts`.
- **Baseline:** `[x]` the caps and host policy exist; `[~]` redirects are returned as 3xx by the pinned fetch and the importer's re-check is not asserted by a test.
- **Arabic and RTL:** Size reasons use locale digits and the unit name in Arabic; the file name keeps its original script inside the sentence.

### PRM-071 Imported HTML is never rendered as live HTML

- **Parent / sub-features:** children PRM-071.1 (scanner role), PRM-071.2 (sanitizer boundary), PRM-071.3 (render path)
- **What it does:** HTML that comes from an import is reduced to text and a small set of block structure before it reaches a renderer. The scanner in core is a linear-time element finder, not a sanitizer, and the spec does not pretend otherwise.
- **Rules and edge cases:**
  - 1. `packages/core/src/html-scan.ts` finds and replaces elements in linear time; its header states it is not a sanitizer and not an HTML parser, so no entry may rely on it for safety.
  - 2. Sanitizing happens in one module that produces a typed block list, and the renderer accepts only that list.
  - 3. Scripts, styles, iframes, objects, embeds and form controls never survive the conversion; a unit test feeds a fixture with each and asserts they are gone.
  - 4. A URL inside imported content is kept only when its scheme is `https`; every other scheme becomes plain text.
  - 5. Import size caps apply before conversion: 4 MiB for a chapter (`MAX_CHAPTER_HTML_CHARS`) and 8 MiB for an article (`MAX_ARTICLE_HTML_CHARS`), with `HtmlTooLargeError` refusing rather than truncating.
  - 6. The renderer never uses `dangerouslySetInnerHTML` on imported content, and a lint rule bans that call in the import package.
- **Data:** no table; the typed block list is the boundary type.
- **API and events:** import handlers call the converter; refusal code `html_too_large`.
- **UI:** Import preview shows the converted blocks, so a person sees what will be stored before saving.
- **Repo placement:** core `packages/core/src/html-scan.ts` (unchanged), new `packages/core/src/import/sanitize.ts`, handler `apps/web/src/server/handlers/share/import/route.ts`, tests `packages/core/tests/import-sanitize.test.ts` (new).
- **Dependencies:** PRM-070, 17, 18.
- **Acceptance:**
  - [ ] The scanner is never described as a sanitizer.
  - [ ] One module produces the block list and the renderer accepts only it.
  - [ ] Scripts, iframes, objects and form controls are removed.
  - [ ] Non-https URLs become text.
  - [ ] Size caps refuse rather than truncate.
- **Test plan:** unit (fixture per removed element, scheme filter, size caps), handler (import a 9 MiB article), UI (preview), manual script (import a page with a script tag).
- **Sources:** our design; the header of `packages/core/src/html-scan.ts` says plainly that it is not a sanitizer, which corrects an earlier draft line in this folder that proposed documenting which tags it removes.
- **Baseline:** `[x]` `html-scan.ts` exists with the caps and the linear-time scan; `[ ]` no sanitizer module exists.
- **Arabic and RTL:** Converted blocks keep the source language's direction per block, so an Arabic paragraph inside an English article renders right to left without flipping the whole page.

### PRM-072 A link preview never fetches with credentials

- **Parent / sub-features:** children PRM-072.1 (no cookies), PRM-072.2 (fetch limits), PRM-072.3 (failure state)
- **What it does:** A pasted URL is previewed by a fetch that carries no cookies, no authorization header and no referrer, from a network path that cannot reach private addresses.
- **Rules and edge cases:**
  - 1. The preview fetch sets `credentials: 'omit'` and sends no `Cookie`, `Authorization` or `Referer` header.
  - 2. The host is checked with `checkHostUrl` before the request and after each redirect, with `MAX_REDIRECT_HOPS` enforced.
  - 3. The response body is read through `readBoundedText` with a 256 KiB cap for a preview (`proposal`).
  - 4. Only `title`, `description`, `site_name` and a square image under 1 MiB are kept; the rest is discarded without being stored.
  - 5. A refused preview shows the URL as plain text with no card and no retry loop.
  - 6. The preview never runs on the client, so a page cannot learn the viewer's address or cookies.
- **Data:** `link_previews(url_hash, title, description, site_name, image_blob_id, fetched_at)`, migration `065`.
- **API and events:** `POST /api/link-preview` with `{ url }`. Event `link_preview.refused` with the reason code.
- **UI:** The card renders a fallback state with the bare URL and a `Could not preview` line.
- **Repo placement:** core `packages/core/src/permissions/link-preview.ts` (new), handler `apps/web/src/server/handlers/link-preview/route.ts` (new), tests `packages/core/tests/link-preview.test.ts` (new).
- **Dependencies:** PRM-070, PRM-071.
- **Acceptance:**
  - [ ] The fetch carries no credentials and no referrer.
  - [ ] Host checks run before and after redirects.
  - [ ] The body cap is enforced.
  - [ ] A refusal renders the bare URL with no retry.
- **Test plan:** unit (header set, host checks), handler (preview a private address, expect refusal), UI (fallback card), manual script (paste a URL that requires a login).
- **Sources:** our design; `checkHostUrl`, `classifyIp` and `readBoundedText` already exist in `packages/core/src/share-channels/`.
- **Baseline:** `[~]` the host policy and bounded read exist for channel fetches; no link preview endpoint exists.
- **Arabic and RTL:** The fallback card isolates the URL so an Arabic title next to a Latin URL keeps its order.

### PRM-073 Uploaded files are treated as hostile

- **Parent / sub-features:** children PRM-073.1 (type sniffing), PRM-073.2 (size caps), PRM-073.3 (storage isolation)
- **What it does:** An uploaded image, audio file or document is checked by content, not by its extension, is capped in size, and is stored outside the content tables so a crafted file cannot be read as content.
- **Rules and edge cases:**
  - 1. The type is detected from the first bytes; a file whose detected type differs from its extension is refused with `type_mismatch`.
  - 2. Allowed types are an explicit allowlist: PNG, JPEG, WebP, MP3, M4A, WAV, PDF and plain text. Anything else is refused, including SVG.
  - 3. Caps: 20 MiB per file (`proposal`), 200 MiB per workspace per day (`proposal`).
  - 4. A stored file is served with `Content-Type` from the detected type and `Content-Disposition: attachment` unless it is an image rendered in an image context.
  - 5. An image is re-encoded before storage, which strips metadata including GPS tags.
  - 6. Files are addressed by content hash, so the same bytes uploaded twice take one row and a delete removes the row only when no other reference exists.
- **Data:** `blobs(id, hash, detected_type, byte_size, created_at)`, `blob_refs(blob_id, owner_type, owner_id)`, migration `066`.
- **API and events:** `POST /api/files` (multipart), `GET /api/files/:id`. Events `file.uploaded`, `file.refused`.
- **UI:** Upload field with an inline refusal reason and a per-file size hint before the picker opens.
- **Repo placement:** core `packages/core/src/permissions/uploads.ts` (new), handler `apps/web/src/server/handlers/files/route.ts` (new), tests `packages/core/tests/uploads.test.ts` (new).
- **Dependencies:** PRM-069, PRM-072, 17.
- **Acceptance:**
  - [ ] Type is detected from bytes and compared with the extension.
  - [ ] SVG and other non-listed types are refused.
  - [ ] Images are re-encoded and metadata stripped.
  - [ ] Deletes respect references.
- **Test plan:** unit (sniffing table, caps), handler (upload a renamed executable), UI (refusal copy), manual script (upload a photo with GPS data, inspect the stored copy).
- **Sources:** our design.
- **Baseline:** `[ ]` no upload endpoint; `packages/db/src/repos/images.ts` stores image rows without sniffing.
- **Arabic and RTL:** File names may be Arabic; the refusal sentence names the detected type in an LTR code span and the file name in its own direction.

### PRM-074 No remote code in shared designs and themes

- **Parent / sub-features:** children PRM-074.1 (data only), PRM-074.2 (token schema), PRM-074.3 (import check)
- **What it does:** A shared theme, design system or template is a data document. It cannot carry script, a remote stylesheet or an expression that executes, and importing one cannot change app behavior beyond appearance.
- **Rules and edge cases:**
  - 1. A design document is validated against a strict schema of tokens: colors, spacing, radii, font families from a bundled list, and layout variables.
  - 2. A `font_family` outside the bundled list is refused; a remote font URL is refused with `remote_asset_not_allowed`.
  - 3. No field accepts HTML, a `url()` value or a CSS `@import`.
  - 4. An imported design cannot set a component's behavior, only its appearance; behavior flags in the document are ignored and reported.
  - 5. The contrast test that runs on built-in palettes also runs on an imported palette, and a failing palette is refused rather than applied with a warning.
  - 6. A design is stored as data and rendered by our own token pipeline, never injected as a stylesheet string.
- **Data:** `designs(id, workspace_id, tokens_json, created_by)`, migration `067`.
- **API and events:** `POST /api/designs/import`, `POST /api/designs/:id/apply`. Events `design.imported`, `design.refused`.
- **UI:** Import preview shows the palette and the contrast result before the apply action enables.
- **Repo placement:** core `packages/core/src/permissions/design-import.ts` (new), handler `apps/web/src/server/handlers/designs/route.ts` (new), tests `packages/core/tests/design-import.test.ts` (new).
- **Dependencies:** PRM-071, 07.
- **Acceptance:**
  - [ ] Only token fields are accepted.
  - [ ] Remote fonts and `url()` values are refused.
  - [ ] Behavior flags are ignored and reported.
  - [ ] A failing contrast palette is refused.
- **Test plan:** unit (schema and refusal cases), handler (import a design with a script field), UI (preview and contrast), manual script (import a dark palette with low contrast).
- **Sources:** our design; `packages/core/src/design-tokens/` holds the token pipeline this entry feeds.
- **Baseline:** `[~]` `packages/core/src/design-tokens/` exists; there is no import path or schema.
- **Arabic and RTL:** A design document carries no direction flag; the app applies direction from the content language, so an imported theme cannot force LTR on Arabic text.

### PRM-075 Session security

- **Parent / sub-features:** children PRM-075.1 (cookie flags), PRM-075.2 (idle timeout), PRM-075.3 (rotation)
- **What it does:** A session cookie is httpOnly, Secure and SameSite=Lax, expires after 30 days, and is rotated on sign-in and on privilege change.
- **Rules and edge cases:**
  - 1. Cookie flags are set on every environment except local development, where the insecure flag is allowed only when the host is `localhost`.
  - 2. The session id is rotated on sign-in, on a role change (PRM-102) and on a password change.
  - 3. Idle timeout is 30 days with a rolling refresh on activity; an absolute cap of 90 days forces a new sign-in.
  - 4. Signing out everywhere deletes all sessions for the principal and writes `session.revoked_all`.
  - 5. A session bound to a device identity (27) is refused when the device key no longer verifies.
  - 6. A session list in settings shows device label, last seen time and a revoke action per session.
- **Data:** `sessions(id, principal_id, token_hash, device_label, created_at, last_seen_at, revoked_at)`, migration `068`.
- **API and events:** `POST /api/auth/signout-all`, `GET /api/auth/sessions`, `DELETE /api/auth/sessions/:id`. Events `session.created`, `session.revoked`, `session.revoked_all`.
- **UI:** Settings, Security, `Active sessions` table with a revoke action and a `Sign out everywhere` button.
- **Repo placement:** core `packages/core/src/permissions/sessions.ts` (new), handler `apps/web/src/server/handlers/auth/sessions/route.ts` (new), page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** PRM-040, PRM-102, ENC-020.
- **Acceptance:**
  - [ ] Cookie flags are asserted by a handler test.
  - [ ] The session id rotates on the three events.
  - [ ] Idle and absolute timeouts are both enforced.
  - [ ] A session list can revoke one session.
- **Test plan:** unit (timeout math), handler (cookie header, rotation), UI (session table), manual script (revoke one session, keep the other).
- **Sources:** our design.
- **Baseline:** `[ ]` no session table; `online_identity` in `packages/db/src/schema.ts` is a device identity, not a session.
- **Arabic and RTL:** Device labels may be Arabic; the last-seen time uses a relative format from 13 and the table mirrors.

### PRM-076 Signed request replay protection

- **Parent / sub-features:** children PRM-076.1 (window), PRM-076.2 (nonce ledger), PRM-076.3 (clock skew)
- **What it does:** A signed request is accepted only inside a five minute window and only once. The nonce ledger is what makes "only once" true.
- **Rules and edge cases:**
  - 1. `SIGNED_REQUEST_WINDOW_MS` is 5 minutes in `packages/core/src/identity-crypto.ts`; a timestamp outside the window is refused with `stale_signature`.
  - 2. A join assertion uses `JOIN_ASSERTION_MAX_TTL_MS`, also 5 minutes, and is single use.
  - 3. The nonce ledger keeps accepted nonces for twice the window, so an expired nonce cannot be replayed after cleanup.
  - 4. A request whose timestamp is in the future beyond 60 seconds is refused with `clock_skew`.
  - 5. The ledger is per principal and pruned by a worker job; pruning never removes an entry younger than twice the window.
  - 6. The payload that is signed is built by `requestSigningPayload`, so a field added to the request without being added to the payload fails verification.
- **Data:** `signed_nonces(principal_id, nonce, seen_at)` with a unique index on `(principal_id, nonce)`, migration `069`.
- **API and events:** verification happens in the route guard; refusal codes as above.
- **UI:** A refused request shows `Your device clock may be off` when the code is `clock_skew` and a retry action otherwise.
- **Repo placement:** core `packages/core/src/identity-crypto.ts` (existing), new `packages/core/src/permissions/nonce-ledger.ts`, handler `apps/web/src/server/handlers/auth/verify/route.ts` (new), worker `apps/worker/src/nonce-prune.ts` (new).
- **Dependencies:** PRM-075, ENC-020, PRM-073.
- **Acceptance:**
  - [ ] The 5 minute window is enforced in both directions.
  - [ ] A nonce is accepted once.
  - [ ] The ledger keeps entries for twice the window.
  - [ ] A new request field not in the signing payload fails verification.
- **Test plan:** unit (window edges, skew), handler (replay the same request), worker test (prune boundaries), UI (clock skew message).
- **Sources:** our design; `SIGNED_REQUEST_WINDOW_MS` and `JOIN_ASSERTION_MAX_TTL_MS` are read from `packages/core/src/identity-crypto.ts`.
- **Baseline:** `[x]` the windows and `requestSigningPayload` exist; `[ ]` no nonce ledger exists.
- **Arabic and RTL:** The clock skew sentence is translated and never includes the raw timestamp, which stays in the audit event only.

### PRM-077 Device identity key storage

- **Parent / sub-features:** children PRM-077.1 (private key locality), PRM-077.2 (backup exclusion), PRM-077.3 (loss path)
- **What it does:** The device signing key is generated on the device, never leaves it, is excluded from backup and sync, and a lost key has a documented recovery path that does not hand out a copy of the old one.
- **Rules and edge cases:**
  - 1. `online_identity` holds `priv_key` and is listed in `DEVICE_LOCAL_TABLES`, so `backupAll` exports it empty and `restoreAll` ignores incoming rows.
  - 2. The key is generated with `generateIdentityKeyPair` (ECDSA P-256) and stored as base64 in the device database.
  - 3. A restored backup on a new device has no key, so the device registers a new one and the old device row is marked replaced.
  - 4. Losing the key does not lose content, because content is not encrypted with it; it loses the ability to sign as the old device.
  - 5. The settings screen shows the device key fingerprint (first 8 bytes of the SHA-256 of the public key) so a person can compare devices.
  - 6. The private key is never rendered in any UI, log or error message; a lint rule bans reading `priv_key` outside the crypto module.
- **Data:** `online_identity` per `packages/db/src/schema.ts`; no migration.
- **API and events:** `POST /api/devices/register` with a signed assertion. Events `device.registered`, `device.replaced`.
- **UI:** Settings, Security, `This device` with the fingerprint and a `Replace device key` action behind a confirmation.
- **Repo placement:** core `packages/core/src/identity-crypto.ts`, db `packages/db/src/backup.ts`, page `apps/web/app/settings/security/page.tsx`.
- **Dependencies:** PRM-076, PRM-051, ENC-020.
- **Acceptance:**
  - [ ] The key never appears in a backup or sync payload.
  - [ ] A restore on a new device produces a new key.
  - [ ] The fingerprint is shown and stable.
  - [ ] No UI, log or error path reads the private key.
- **Test plan:** unit (backup projection, fingerprint), handler (register and replace), UI (fingerprint), manual script (backup, restore on a second device, compare fingerprints).
- **Sources:** our design; `online_identity` and `DEVICE_LOCAL_TABLES` in `packages/db/src/schema.ts` and `packages/db/src/backup.ts` are the proof.
- **Baseline:** `[x]` the key pair, the device-local table rule and the backup exclusion exist; `[ ]` no fingerprint UI.
- **Arabic and RTL:** The fingerprint is a hex string in an LTR monospace span; the surrounding sentence is translated and the action label sits at the leading edge in RTL.

### PRM-078 Secrets never reach logs or error messages

- **Parent / sub-features:** children PRM-078.1 (redaction list), PRM-078.2 (error boundary), PRM-078.3 (test guard)
- **What it does:** A token, key, session id or passphrase never appears in a log line, an error message or a crash report. Redaction runs at the logging boundary, not at each call site.
- **Rules and edge cases:**
  - 1. The redaction list covers: `authorization`, `cookie`, `set-cookie`, `token`, `api_key`, `secret`, `password`, `passphrase`, `priv_key`, `session`.
  - 2. Redaction applies to headers, query strings and JSON bodies before serialization.
  - 3. An error thrown from a handler is converted to a typed error with a code and a message from a fixed catalog; the original message is logged only after redaction.
  - 4. A stack trace in a crash report has absolute paths replaced with file names (PRM-058).
  - 5. A test logs a fixture object containing every redaction key and asserts none of the values appear in the output.
  - 6. The audit log stores ids, not secrets, and PRM-009 already forbids a token secret in an event.
- **Data:** no table; redaction lives in one module.
- **API and events:** applied in the error boundary and the logger.
- **UI:** An error screen shows the code and a short sentence, never the raw message.
- **Repo placement:** core `packages/core/src/permissions/redact.ts` (new, shared with PRM-058), applied at the log boundary in `apps/web/src/lib/log.ts`, test `apps/web/tests/redact.test.ts`.
- **Dependencies:** PRM-058, PRM-009, PRM-040.
- **Acceptance:**
  - [x] Every listed key is redacted in headers, query and body (`redactHeaders`, `redactQueryString`, `redactValue`).
  - [x] Errors reach the client as a code and a catalog sentence (`safeError`; the route error screen already shows a digest and a fixed sentence).
  - [x] The fixture test covers all keys.
  - [x] Stack traces carry no absolute paths (`stripAbsolutePaths`).
- **Test plan:** unit (fixture with all keys), handler (throw from a route, read the response and the log), UI (error screen), manual script (trigger a 500 with a token in the query string).
- **Sources:** our design.
- **Baseline:** AS-BUILT: the redaction pass exists and runs at the local diagnostics log, which refuses a secret-shaped field name and stores `[redacted]` instead. The route error screen already shows a code (digest) and a fixed sentence, never the raw message. Still to do: the server handlers build their own `{ error, detail }` envelopes, so a handler that echoes a detail has to pass it through `redactValue` before responding.
- **Arabic and RTL:** Error sentences come from the catalog in both languages; the code stays LTR and is selectable for support.

### PRM-079 Security review of new dependencies

- **Parent / sub-features:** children PRM-079.1 (review trigger), PRM-079.2 (license check), PRM-079.3 (record)
- **What it does:** A new package that parses untrusted input, handles crypto or runs on the server needs a short review before it is merged: what it does, its license, its maintenance state and its failure mode.
- **Rules and edge cases:**
  - 1. The review is triggered by a dependency that: parses HTML, PDF, archives or images; implements crypto; opens a network listener; or runs in the worker.
  - 2. The license must be permissive or weak copyleft for a dependency; a strong copyleft dependency is ideas only, matching the project rule that AGPL and GPL code is not copied.
  - 3. The review records the version pinned, the last release date and the open advisory count at review time.
  - 4. A dependency with no release in 24 months is flagged, not banned, and the note says why it was accepted.
  - 5. A paid API or paid plan is never a dependency, per the project rule; a paid-only library is not adopted.
  - 6. The record lives beside the dependency list so a reviewer sees it in the same pull request.
- **Data:** `docs/product-spec/11-permissions-security/dependency-reviews.md` (new file) rather than a table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** the review file above, checked in review checklists under `.github/` (unknown whether a checklist file exists at `472d86fa`).
- **Dependencies:** PRM-074, PRM-071.
- **Acceptance:**
  - [ ] Every dependency in the four trigger categories has a review record.
  - [ ] License class is recorded.
  - [ ] Advisory count and last release are recorded.
  - [ ] A paid-only dependency is refused.
- **Test plan:** review checklist run on the current dependency list, manual script (add a test dependency and confirm the review is required).
- **Sources:** our design; the project rules in `docs/product-spec/00-README.md` on licensing and paid dependencies.
- **Baseline:** `[ ]` no review record exists; `.github/` checklists are `unknown` at this commit.
- **Arabic and RTL:** No interface text; the record file is English only, like the rest of the spec.

# 11.8 Enforcement rules

These are the rules a handler must satisfy, written as acceptance criteria. They are tests for our design, not claims about any vendor. The repo has no enforcement layer today: handlers in `apps/web/src/server/handlers/` take no principal.

### PRM-080 Deny by default

- **Parent / sub-features:** children PRM-080.1 (missing grant), PRM-080.2 (unknown route), PRM-080.3 (test matrix)
- **What it does:** A principal with no grant gets nothing. A missing rule never means allow, and a route that forgot to declare a capability refuses instead of serving.
- **Rules and edge cases:**
  - 1. The guard requires a declared capability per route; an undeclared route is denied at startup by a route inventory check (PRM-087).
  - 2. `effectiveRole` returning `none` maps to 403 for a known target and 404 for an unknown one.
  - 3. A capability id that is not in the table is denied for every role.
  - 4. A route that reads a workspace id from the body still resolves the workspace from the principal's memberships; a body workspace id that the principal does not belong to is ignored.
  - 5. A test enumerates every route with an anonymous principal and expects a refusal.
  - 6. A new route without a capability declaration fails the inventory test, not production.
- **Data:** no table; the route inventory is a typed constant.
- **API and events:** the guard wraps every handler under `apps/web/src/server/handlers/`.
- **UI:** A denied page renders the same body as a missing page (PRM-005).
- **Repo placement:** core `packages/core/src/permissions/guard.ts` (new), server `apps/web/src/server/handlers/guard.ts` (new), test `apps/web/tests/route-access.test.ts` (new).
- **Dependencies:** PRM-003, PRM-005, PRM-087.
- **Acceptance:**
  - [~] Every route declares a capability: not yet. 423 routes are in an explicit, counted backlog and the test fails if a new one arrives undeclared.
  - [~] An undeclared route fails the route-access test (`apps/web/tests/route-access.test.ts`), not startup.
  - [~] Anonymous access is refused by `decideAccess`; the handlers do not call it yet, so this is the rule, not the wiring.
  - [ ] A foreign workspace id in the body is ignored.
- **Test plan:** unit (guard decisions), route matrix test, handler (anonymous request), manual script (add a route without a declaration and watch the test fail).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 13 (`[proposal]` deny-by-default and locking honesty) as an idea.
- **Baseline:** AS-BUILT: `packages/core/src/permissions/guard.ts` holds the decision (`decideAccess`, `resolveWorkspace`), the public-route list (the three public form routes) and the route-access test with its counted backlog of 423 undeclared routes. The guard is not wired into the handlers yet, which is the remaining work on this item.
- **Arabic and RTL:** The denied body is a translated sentence with no page title, so the wording cannot differ between languages in a way that leaks existence.

### PRM-081 Every check runs on the server

- **Parent / sub-features:** children PRM-081.1 (client hides), PRM-081.2 (mutating routes), PRM-081.3 (batch routes)
- **What it does:** The client may hide a control, but the server decides. A viewer token against a mutating route returns 403 and changes nothing.
- **Rules and edge cases:**
  - 1. Every mutating handler resolves the effective role before it reads the body.
  - 2. A refused request writes no row; the test asserts the table count is unchanged.
  - 3. A batch route checks each item and returns a per-item result, never a partial success that skipped a check.
  - 4. A route that returns data shaped by the client's own claim of role is refused in review; the role comes from the session.
  - 5. The client's `Can` component is a convenience only, and a test renders a page as a viewer and asserts the control is absent while the API still refuses.
  - 6. A webhook or worker path that mutates on behalf of a principal uses the same guard with the principal id from the job record.
- **Data:** no table.
- **API and events:** refusal code `forbidden`; audit row per PRM-047 for sensitive actions.
- **UI:** Hidden controls plus a 403 handler that shows `You do not have access to do that`.
- **Repo placement:** core `packages/core/src/permissions/guard.ts`, UI `apps/web/src/ui/Can.tsx` (new), test `apps/web/tests/route-access.test.ts`.
- **Dependencies:** PRM-080, PRM-003, PRM-102.
- **Acceptance:**
  - [ ] Every mutating route checks before reading the body.
  - [ ] A refusal changes no row.
  - [ ] Batch routes report per item.
  - [ ] Worker paths use the same guard.
- **Test plan:** unit (guard order), handler (viewer token against each mutating route), UI (hidden control), manual script (replay a request with a downgraded token).
- **Sources:** our design.
- **Baseline:** `[ ]` no guard.
- **Arabic and RTL:** The refusal toast is translated and appears without naming the resource, matching the server body.

### PRM-082 One precedence rule, tested

- **Parent / sub-features:** children PRM-082.1 (order), PRM-082.2 (deny), PRM-082.3 (table test)
- **What it does:** Precedence is written once: page deny, page allow, tree deny, tree allow, workspace allow, default deny. Every read path uses it and one table test covers the combinations.
- **Rules and edge cases:**
  - 1. The order is a single exported array used by `effectiveRole`; a second implementation fails a lint rule.
  - 2. A narrower allow beats a broader deny only when the deny is at the same or broader scope, which the order already encodes.
  - 3. A group grant counts as a direct grant at its scope, and a direct deny beats it (PRM-008).
  - 4. An expired grant is removed before the order is applied.
  - 5. The table test covers 6 combinations of scope and effect for one principal, plus the group and expired cases.
  - 6. A change to the order requires updating the test in the same commit; the test lists the order literally.
- **Data:** no table.
- **API and events:** none beyond PRM-005.
- **UI:** The share dialog's source labels follow the same order (PRM-028).
- **Repo placement:** core `packages/core/src/permissions/effective-role.ts`, test `packages/core/tests/permissions-precedence.test.ts` (new).
- **Dependencies:** PRM-004, PRM-005, PRM-006, PRM-008.
- **Acceptance:**
  - [ ] The order exists once.
  - [ ] The table test covers scope and effect combinations.
  - [ ] Group grants resolve at their scope.
  - [ ] Expired grants are removed first.
- **Test plan:** unit (precedence table), lint (single implementation), manual script (walk the six cases in the UI).
- **Sources:** our design.
- **Baseline:** `[ ]` no precedence implementation.
- **Arabic and RTL:** No interface text beyond the source labels in PRM-028.

### PRM-083 Locks are not security

- **Parent / sub-features:** children PRM-083.1 (lock scope), PRM-083.2 (wording), PRM-083.3 (API parity)
- **What it does:** A page lock stops accidental edits by people who can already edit. It never hides content and never claims to. The API behaves the same as the UI, so a lock is not a boundary.
- **Rules and edge cases:**
  - 1. A lock is stored as `pages.locked_by` and `pages.locked_at`, and the unlock action requires `page.edit`.
  - 2. The lock dialog states `This stops accidental edits. It does not change who can read or edit.`
  - 3. The API applies the lock to editors other than the locker and returns `locked` with the locker's display name.
  - 4. An admin can unlock any page, and the audit log records who unlocked it.
  - 5. A lock never appears in the share dialog as an access control.
  - 6. Export, search and rollups ignore the lock, because it is not a grant.
- **Data:** `pages.locked_by`, `pages.locked_at`, migration `070`.
- **API and events:** `POST /api/pages/:id/lock`, `DELETE /api/pages/:id/lock`. Events `page.locked`, `page.unlocked`.
- **UI:** A lock chip in the page header with the locker's name and an unlock action for admins.
- **Repo placement:** core `packages/core/src/permissions/locks.ts` (new), handler `apps/web/src/server/handlers/pages/lock/route.ts` (new), component `apps/web/src/components/LockChip.tsx` (new).
- **Dependencies:** PRM-003, PRM-028, PRM-035.
- **Acceptance:**
  - [ ] The dialog carries the honesty sentence.
  - [ ] The API applies the lock to other editors.
  - [ ] Admins can unlock and the action is audited.
  - [ ] Export and search ignore the lock.
- **Test plan:** unit (lock decision), handler (edit while locked), UI (chip and dialog), manual script (lock a page, export it).
- **Sources:** our design; research `../research/gap1-permissions-roles-audit-logs.md` section 4 (`[V]` Coda documents that locking is not a security feature) as the honesty pattern.
- **Baseline:** `[ ]` no lock columns.
- **Arabic and RTL:** The honesty sentence is authored in Arabic and the locker's name keeps its direction inside it.

### PRM-084 Inheritance limits are stated in the dialog

- **Parent / sub-features:** children PRM-084.1 (narrowing), PRM-084.2 (source line), PRM-084.3 (conflict state)
- **What it does:** A child page can narrow access within what PRM-004 allows, and the dialog says where each effective permission came from. A grant that would widen beyond the parent is refused with an explanation.
- **Rules and edge cases:**
  - 1. Narrowing at a child is allowed down to viewer; widening above the parent's role is refused with `above_parent`.
  - 2. The refusal names the parent role and links to the parent share dialog.
  - 3. The source line is one of the three labels in PRM-028.
  - 4. A conflicting grant (parent deny, child allow) is refused and the dialog shows both rows so the admin can fix the parent.
  - 5. The rule applies to trees as well as pages: a tree grant cannot exceed its root's inherited role.
  - 6. A test covers the four combinations of parent role and child request direction.
- **Data:** no table.
- **API and events:** refusal codes `above_parent` and `conflicts_with_parent`.
- **UI:** Share dialog error line under the role select, with the parent link.
- **Repo placement:** core `packages/core/src/permissions/effective-role.ts`, component `apps/web/src/components/ShareDialog.tsx`, test `packages/core/tests/permissions-inheritance.test.ts` (new).
- **Dependencies:** PRM-004, PRM-006, PRM-028.
- **Acceptance:**
  - [ ] Narrowing is allowed and widening is refused.
  - [ ] The refusal names the parent role.
  - [ ] Conflicts show both rows.
  - [ ] The four combinations are tested.
- **Test plan:** unit (four combinations), handler (refusal codes), UI (error line), manual script (try to widen a child grant).
- **Sources:** our design.
- **Baseline:** `[ ]` no grant model.
- **Arabic and RTL:** The error line is translated and the parent title is a link that keeps its own direction.

### PRM-085 A denial never confirms that a target exists

- **Parent / sub-features:** children PRM-085.1 (404 policy), PRM-085.2 (timing), PRM-085.3 (list endpoints)
- **What it does:** A refusal for a target the principal cannot read returns the same status and body as a target that does not exist, so a probe cannot map the workspace by status codes or by response time.
- **Rules and edge cases:**
  - 1. Read routes return 404 with a fixed body for both cases.
  - 2. Write routes return 403 for a target that exists and is readable but the action is not allowed, and 404 when the target is not readable; the distinction is only about the action, never about existence.
  - 3. Response time for both cases stays within 50 ms of each other in a benchmark test (`proposal`), because a fast 404 and a slow 404 are a leak.
  - 4. List endpoints return an empty list rather than an error when nothing is readable.
  - 5. An id that is malformed returns 400 before any lookup, which is not an existence signal.
  - 6. Error bodies carry a code from a fixed catalog and no title, no owner name and no timestamp.
- **Data:** no table.
- **API and events:** the fixed body is a constant; refusals are not audited except for the sensitive actions in PRM-047.
- **UI:** The denied page and the missing page render the same component.
- **Repo placement:** core `packages/core/src/permissions/refusal.ts` (new), server `apps/web/src/server/handlers/guard.ts`, test `apps/web/tests/refusal-parity.test.ts` (new).
- **Dependencies:** PRM-005, PRM-080, PRM-081.
- **Acceptance:**
  - [ ] Read refusals and missing targets are identical.
  - [ ] Timing difference stays within the budget.
  - [ ] List endpoints return empty lists.
  - [ ] Error bodies carry no metadata.
- **Test plan:** unit (body constant), handler (compare both cases), benchmark test (timing), manual script (probe ten ids).
- **Sources:** our design.
- **Baseline:** `[ ]` no refusal layer.
- **Arabic and RTL:** The shared body is one translated sentence, identical for both cases in both languages.

### PRM-086 Guard order inside a handler

- **Parent / sub-features:** children PRM-086.1 (authentication), PRM-086.2 (authorization), PRM-086.3 (validation)
- **What it does:** A handler authenticates, then authorizes, then validates the body. A malformed body from an unauthorized principal returns 403, not 422, so validation errors cannot be used to learn the schema.
- **Rules and edge cases:**
  - 1. The order is fixed and implemented in one wrapper, not per handler.
  - 2. An unauthenticated request returns 401 before any body parse.
  - 3. An authorized-but-wrong-role request returns 403 before validation.
  - 4. Validation runs on a parsed body with a size cap applied before parsing.
  - 5. A rate limit check runs after authentication so a limit is per principal, not per IP only.
  - 6. A test sends a malformed body with each of the three principals and asserts 401, 403 and 422 in that order.
- **Data:** no table.
- **API and events:** the wrapper lives in one file and is applied by the route inventory.
- **UI:** The client maps the three statuses to three messages.
- **Repo placement:** server `apps/web/src/server/handlers/guard.ts`, core `packages/core/src/permissions/guard.ts`, test `apps/web/tests/guard-order.test.ts` (new).
- **Dependencies:** PRM-080, PRM-081, PRM-085.
- **Acceptance:**
  - [ ] The order is implemented once.
  - [ ] Malformed bodies do not reach validation before authorization.
  - [ ] Rate limits are per principal after authentication.
  - [ ] The three status test passes.
- **Test plan:** unit (wrapper order), handler (three principals with malformed bodies), UI (three messages), manual script (send a 10 MB body to a viewer).
- **Sources:** our design.
- **Baseline:** `[ ]` no wrapper.
- **Arabic and RTL:** The three client messages are translated with distinct wording, so a person can tell a sign-in problem from an access problem.

### PRM-087 Route inventory covers every handler

- **Parent / sub-features:** children PRM-087.1 (declaration), PRM-087.2 (coverage test), PRM-087.3 (new route workflow)
- **What it does:** Every route declares its capability, whether it is public, and whether it mutates. A test compares the file tree with the inventory and fails on any route that is missing or declared twice.
- **Rules and edge cases:**
  - 1. The inventory is a typed map keyed by route path and method.
  - 2. A public route is listed explicitly as `public: true` with a reason string; an accidental public route cannot exist without that entry.
  - 3. The coverage test walks `apps/web/src/server/handlers/**/route.ts` and `apps/server/src/routes/` and compares the sets in both directions.
  - 4. A route that exists in the tree and not in the inventory fails with its path in the message.
  - 5. An inventory entry with no matching file also fails, so a deleted route cannot leave a stale capability.
  - 6. The test runs in the static CI job that already exists, not in a new job.
- **Data:** inventory constant in `packages/core/src/permissions/route-inventory.ts` (new).
- **API and events:** none.
- **UI:** none.
- **Repo placement:** core `packages/core/src/permissions/route-inventory.ts` (new), test `apps/web/tests/route-inventory.test.ts` (new), CI job in `.github/workflows/` (existing static job).
- **Dependencies:** PRM-080, PRM-081.
- **Acceptance:**
  - [ ] Every handler file appears in the inventory.
  - [ ] Public routes carry a reason.
  - [ ] The comparison is bidirectional.
  - [ ] The test runs in the existing static job.
- **Test plan:** unit (set comparison), CI dry run, manual script (add a route file without an entry).
- **Sources:** our design.
- **Baseline:** `[ ]` no inventory; `apps/web/src/server/handlers/` has many route files and no capability declaration.
- **Arabic and RTL:** No interface text.

### PRM-088 Typed denial codes

- **Parent / sub-features:** children PRM-088.1 (code list), PRM-088.2 (client mapping), PRM-088.3 (no free text)
- **What it does:** Every refusal carries a stable code from a closed list, and the client maps codes to sentences. A handler cannot invent a message, which keeps wording consistent and translation complete.
- **Rules and edge cases:**
  - 1. Codes: `unauthenticated`, `forbidden`, `not_found`, `limit_reached`, `grant_ceiling`, `above_parent`, `conflicts_with_parent`, `link_expired`, `link_revoked`, `rate_limited`, `locked`, `audit_required`, `property_masking_not_supported`.
  - 2. Each code has one English and one Arabic sentence in the i18n catalog; a missing Arabic string fails the catalog completeness test.
  - 3. A handler returns the code and no message; the boundary fills the message.
  - 4. A code that is not in the list fails the type check.
  - 5. `rate_limited` carries `retryAfterSeconds` as a separate field, not inside the sentence.
  - 6. The client never shows a code alone; a code with no mapping falls back to `Something went wrong` and logs once.
- **Data:** no table.
- **API and events:** the refusal body is `{ code, retryAfterSeconds? }`.
- **UI:** One mapping function used by every screen.
- **Repo placement:** core `packages/core/src/permissions/refusal-codes.ts` (new), i18n catalogs, test `packages/core/tests/refusal-codes.test.ts` (new).
- **Dependencies:** PRM-085, PRM-086, 13.
- **Acceptance:**
  - [ ] The code list is closed and typed.
  - [ ] Every code has both languages.
  - [ ] Handlers return codes only.
  - [ ] An unmapped code falls back and logs once.
- **Test plan:** unit (catalog completeness), handler (each code path), UI (mapping), manual script (trigger rate_limited).
- **Sources:** our design.
- **Baseline:** `[ ]` no refusal codes; handlers return ad hoc JSON.
- **Arabic and RTL:** Arabic sentences are authored per code, and the retry time is inserted as a number with locale digits.

### PRM-089 Rollout switch for the permission model

- **Parent / sub-features:** children PRM-089.1 (flag), PRM-089.2 (dual read), PRM-089.3 (removal date)
- **What it does:** The permission model ships behind one flag per workspace. With the flag off, the workspace behaves as single-user; with it on, grants apply. The flag is read once per request and has a stated removal date.
- **Rules and edge cases:**
  - 1. The flag is `workspaces.permissions_enabled boolean not null default false` and is set by an owner.
  - 2. With the flag off, every member row is ignored and the workspace has exactly one principal, so no half-state exists.
  - 3. Turning the flag on requires the owner to confirm that existing share links will be re-evaluated; the dialog lists the count.
  - 4. Turning the flag off does not delete grants; it hides them and the dialog says they are kept.
  - 5. The removal date is written in this entry and in the settings text; after it, the flag defaults to on and the off path is deleted.
  - 6. A test runs the guard matrix twice, with the flag on and off, and asserts that the off path is single-user.
- **Data:** `workspaces.permissions_enabled`, migration `071`.
- **API and events:** `PATCH /api/workspace/settings` with `{ permissionsEnabled }`. Event `workspace.permissions_enabled` and `workspace.permissions_disabled`.
- **UI:** Settings, Members: a switch with the confirmation dialog and the grant count.
- **Repo placement:** core `packages/core/src/permissions/flag.ts` (new), handler `apps/web/src/server/handlers/workspace/settings/route.ts`, page `apps/web/app/settings/members/page.tsx`.
- **Dependencies:** PRM-080, PRM-087.
- **Acceptance:**
  - [ ] The flag is read once per request.
  - [ ] The off path is single-user and has no member rows in effect.
  - [ ] Grants are kept when the flag turns off.
  - [ ] The matrix test runs both paths.
- **Test plan:** unit (flag resolution), handler (toggle with grant count), UI (confirmation), manual script (turn on with three members).
- **Sources:** our design.
- **Baseline:** `[ ]` no flag and no members.
- **Arabic and RTL:** The confirmation dialog is translated and the grant count uses locale digits and the plural form that matches it.
