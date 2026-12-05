# 14.9 Form analytics and custom domains

**Status:** reachable - `apps/web/src/server/pinned-fetch-node.ts` exists and the import graph reaches it; `apps/web/tests/pinned-fetch-node.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `d6d8ca46` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the two surfaces that sit on top of a published form or site: the response analytics a form owner reads, and the custom domain a published site can be served from. The form itself is `02-form-builder-and-fields.md` and `03-form-publishing-and-responses.md`; publishing and hosting is `04-public-sites-and-wikis.md`.

Read in the tree before writing:

- `packages/core/src/share-channels/host-policy.ts` holds the host policy with `MAX_REDIRECT_HOPS = 3` and its own written note about the SSRF limitation, which is the closest existing hostname safety work and is reused rather than reinvented here.
- `packages/core/src/share-channels/engine.ts` issues `lh2.` tokens, and `bounded-body.ts` caps a fetched body; both are the existing pattern for a bounded outbound fetch.
- `packages/web/src/server/onlinesigning.ts`, `bounded-fetch.ts`, `pinned-fetch-node.ts` and `net.ts` exist in the server and are the existing outbound request layer.
- `packages/core/src/a11y/wcag.ts` holds the accessibility checks a published page must pass.
- No form, response, site or domain table exists in `packages/db/src/schema.ts`; these entries are all `[ ]` new with migration placeholders.
- `../research/typeform-inventory-01-forms.md` and `../research/google-forms-inventory-02.md` cover analytics as comparisons only; no vendor metric is adopted.

### FAN-001 Analytics count responses and completion, never people

- **Parent / sub-features:** root of 14.9. Children FAN-002 (drop-off), FAN-003 (export).
- **What it does:** A form owner sees response count, completion rate, time to complete and per-question answer distribution, computed from submitted responses, and no visitor-level tracking exists.
- **Rules and edge cases:**
  - 1. The counts come from submitted responses only; a page view or a started form is not a response and is shown separately as a start.
  - 2. Completion rate is completed submissions divided by starts, and both numbers are shown, because a rate without its denominator hides the traffic.
  - 3. No cookie, fingerprint or IP-based visitor identity is created for analytics; a returning respondent is not recognised.
  - 4. Time to complete is measured from the form's first interaction to submit, and a submission with no recorded start is excluded from that average and counted separately.
  - 5. Per-question distribution shows counts per option and per value bucket for a number field, and never shows a single respondent's answer next to an identity.
  - 6. A question added after responses exist shows its own start date, so a low count is explained rather than read as a drop.
  - 7. A free-text question shows a word cloud only from a stated minimum number of responses, so a single answer is not highlighted.
  - 8. An owner sees analytics for their own form; a shared editor sees them only with the stated capability (PRM-003).
  - 9. The screen states the period and the timezone used for day grouping.
  - 10. A test builds a fixed set of responses and asserts every headline number.
- **Data:** `form_responses(id, form_id, started_at, submitted_at, status, answers JSON)` and a `form_starts` counter (`new`), migration number placeholder.
- **API and events:** `GET /api/forms/:id/analytics` (`new`). Events `form.response.submitted`.
- **UI:** the form analytics tab.
- **Repo placement:** core `packages/core/src/forms/analytics.ts` (`new`), handler (`new`), tests (`new`).
- **Dependencies:** FRS-002, PRM-003, FAN-002.
- **Acceptance:**
  - [ ] A start is not counted as a response.
  - [ ] Completion rate is shown with both numbers.
  - [ ] No visitor identity is created.
  - [ ] A submission without a start is excluded from the time average and counted.
  - [ ] A word cloud needs the minimum response count.
  - [ ] Every headline number is pinned by a fixed fixture.
- **Test plan:** a fixture analytics test; a no-identity test over stored rows; a minimum-count test; a period-boundary test.
- **Sources:** our design; the research files are comparisons only.
- **Baseline:** `[ ]` no form or response table exists.
- **Arabic and RTL:** The analytics screen mirrors; dates use the reader's locale and percentages the reader's digits.

### FAN-002 Drop-off is per question and honest about what it cannot know

- **Parent / sub-features:** FAN-001. Children FAN-002.1 (measure), FAN-002.2 (limits).
- **What it does:** A form owner sees where respondents stop, measured per question from recorded progress, and the screen states that an abandoned form cannot be attributed to a reason.
- **Rules and edge cases:**
  - 1. Progress is recorded as the last question reached before submit, per response, and drop-off is the count of responses that stopped there.
  - 2. A form with a single page records only the last field reached, and the screen says so rather than implying per-question precision.
  - 3. A required field that blocks submission is distinguishable from an abandoned form by the recorded validation events, and the two are shown separately.
  - 4. Drop-off is not attributed to a cause; the screen offers the question and the count, not a theory.
  - 5. A question that was edited after responses exist is marked, so its drop-off is not compared across the edit.
  - 6. A response that stopped at a question and later resumed is counted once, at the point it finally stopped or submitted.
  - 7. A drop-off under a stated number of responses is shown as too few to read, not as a percentage.
  - 8. The measurement is disclosed on the published form in one line, so a respondent knows progress is recorded.
  - 9. A form owner can turn the measurement off, and the screen then says drop-off is unavailable rather than showing zeros.
  - 10. A test pins drop-off for a fixed set of partial responses, including a resumed one and a validation-blocked one.
- **Data:** progress fields on `form_responses` (`new`).
- **API and events:** part of the analytics route. Events `form.progress.recorded`.
- **UI:** the drop-off chart per question with the too-few label.
- **Repo placement:** core `packages/core/src/forms/dropoff.ts` (`new`), tests (`new`).
- **Dependencies:** FAN-001, FRS-003.
- **Acceptance:**
  - [ ] A single-page form says its precision is limited.
  - [ ] A validation block is shown separately from an abandonment.
  - [ ] A resumed response is counted once.
  - [ ] Too few responses are labeled, not turned into a percentage.
  - [ ] Turning measurement off shows unavailable, not zero.
- **Test plan:** a partial-response fixture test; a resumed test; a validation-block test; an off-state test.
- **Sources:** our design.
- **Baseline:** `[ ]` no progress recording exists.
- **Arabic and RTL:** The chart mirrors; question labels keep their own direction.

### FAN-003 Responses leave as data, in the same formats as everything else

- **Parent / sub-features:** FAN-001. Children FAN-003.1 (format), FAN-003.2 (scope).
- **What it does:** A form owner exports responses as CSV with one row per response and one column per question, using the same encoding and naming rules as every other export.
- **Rules and edge cases:**
  - 1. CSV is UTF-8 with a byte-order mark, quoted per RFC 4180, and uses the same rules as XAR-002 and XAR-004.
  - 2. The header row uses the question labels at export time, and a second row carries the stable question ids, so a renamed question can still be matched to old data.
  - 3. A multi-value answer is written in one cell with a stated separator, and the separator is documented in the export's README.
  - 4. An attachment answer exports as a reference and a separate file in the same download, never as a base64 blob inside a CSV cell.
  - 5. The export is scoped to the form and the period the owner chose, and the file name carries both (XAR-004).
  - 6. An export respects roles: an editor without the export capability is refused (PRM-003).
  - 7. A partial response is excluded from the CSV and counted in the export summary, so a row always means a submitted answer.
  - 8. A large export runs as a job with an expiring link, using the same job as XAR-003.
  - 9. The export records who exported and when, in the audit log, because responses are other people's data.
  - 10. A test opens the CSV with an Arabic answer and asserts the text survives unchanged.
- **Data:** reads `form_responses`.
- **API and events:** `GET /api/forms/:id/responses.csv` (`new`). Events `form.responses.exported`.
- **UI:** the export button with the period choice.
- **Repo placement:** core `packages/core/src/forms/export.ts` (`new`), tests (`new`).
- **Dependencies:** FAN-001, XAR-002, XAR-004, XAR-003, PRM-040.
- **Acceptance:**
  - [ ] The CSV carries a BOM and a label row plus an id row.
  - [ ] A multi-value answer uses a documented separator.
  - [ ] An attachment is a reference plus a file, not a blob in a cell.
  - [ ] A partial response is excluded and counted.
  - [ ] The export is audited.
  - [ ] Arabic survives the round trip.
- **Test plan:** an Arabic round-trip test; a multi-value test; an attachment test; a role test.
- **Sources:** our design; the encoding and naming rules are XAR-002 and XAR-004.
- **Baseline:** `[ ]` no response export exists.
- **Arabic and RTL:** Arabic answers and Arabic question labels are the test case, not an afterthought.

### SDO-001 A custom domain is verified by DNS before it serves anything

- **Parent / sub-features:** root of 14.9 domains. Children SDO-002 (TLS), SDO-003 (safety).
- **What it does:** A published site can be served on the owner's own domain once a DNS record proves control, and nothing is served on that hostname before the check passes.
- **Rules and edge cases:**
  - 1. Verification is a TXT record we generate per domain, checked by a resolver, with the expected value shown in the UI.
  - 2. The check is retried on a schedule with a stated interval and stops after a stated number of attempts, and the UI shows the last check time and result.
  - 3. A CNAME or A record is required for serving, and the UI states the exact record for the chosen setup, with copy buttons for the name and the value separately so a copy is not concatenated wrongly.
  - 4. Nothing is served on the hostname until both the TXT proof and the serving record resolve.
  - 5. A domain already claimed by another workspace is refused with a message that does not reveal the other workspace.
  - 6. A domain that stops resolving is marked as failing and keeps serving from the last known state for a stated grace period, then stops, and the owner is told.
  - 7. A verification is rechecked periodically, and a domain whose TXT record disappears is unverified and stops serving at the end of the grace period.
  - 8. Removing a domain frees it immediately for another workspace after the DNS no longer points at us.
  - 9. Every verification attempt is logged with the resolver's answer, so a support conversation has evidence.
  - 10. A test drives the state machine with a fake resolver through pending, verified, failing and removed.
- **Data:** `custom_domains(id, workspace_id, site_id, hostname, verify_token, status, last_checked_at, verified_at)` (`new`), migration number placeholder.
- **API and events:** `POST /api/sites/:id/domains`, `POST /api/domains/:id/verify`, `DELETE /api/domains/:id` (`new`). Events `domain.pending`, `domain.verified`, `domain.failed`.
- **UI:** the domain screen with the records, the status and the last check.
- **Repo placement:** core `packages/core/src/sites/domains.ts` (`new`), a verification job in `apps/worker/src/` (`new`), tests (`new`).
- **Dependencies:** SIT-002, SDO-002, SDO-003.
- **Acceptance:**
  - [ ] Nothing serves before both records resolve.
  - [ ] A claimed domain is refused without naming the other workspace.
  - [ ] A failing domain keeps serving through the grace period, then stops.
  - [ ] Removing a domain frees it.
  - [ ] The state machine test covers all four states.
- **Test plan:** a fake-resolver state machine test; a claimed-domain test; a grace-period clock test; a removal test.
- **Sources:** our design; the existing host policy and share-channel token code are the pattern for a verified hostname.
- **Baseline:** `[ ]` no domain handling exists.
- **Arabic and RTL:** The record values are Latin and left to right; the instructions around them are translated and mirror. An internationalised domain name is shown in its Unicode form with the ASCII form available, and the ASCII form is what is verified.

### SDO-002 Certificates are issued and renewed without the owner acting

- **Parent / sub-features:** SDO-001. Children SDO-002.1 (issue), SDO-002.2 (renew), SDO-002.3 (failure).
- **What it does:** A verified domain gets a certificate automatically, it renews before expiry, and a renewal failure is visible to the owner before the site breaks.
- **Rules and edge cases:**
  - 1. A certificate is requested only after verification passes, so a failed verification cannot consume an issuance attempt.
  - 2. Renewal starts a stated number of days before expiry and is retried with a backoff, and the UI shows the expiry date.
  - 3. A renewal failure notifies the owner and keeps the current certificate serving until it expires.
  - 4. An expired certificate stops serving with a clear page rather than a browser warning, and the owner is told what to check.
  - 5. HTTP is redirected to HTTPS once a certificate exists, and the redirect is a single hop.
  - 6. The certificate is per hostname, so removing one domain does not disturb another on the same site.
  - 7. A certificate issuance that fails repeatedly is reported with the resolver's answer, because the usual cause is a DNS record that changed.
  - 8. No private key is stored in the application database; the issuing component holds it, and the app stores only the status and the expiry.
  - 9. A test covers issue, renew, renew-failure and expiry with a fake issuer.
  - 10. The owner sees one line per domain: status, expiry and the last check.
- **Data:** `custom_domains.cert_status`, `cert_expires_at` (`new`).
- **API and events:** part of the domain routes. Events `domain.cert.issued`, `domain.cert.failed`.
- **UI:** the status line per domain.
- **Repo placement:** core `packages/core/src/sites/tls.ts` (`new`), worker job (`new`), tests (`new`).
- **Dependencies:** SDO-001.
- **Acceptance:**
  - [ ] No certificate is requested before verification.
  - [ ] Renewal starts before expiry with a stated window.
  - [ ] A renewal failure notifies and keeps serving until expiry.
  - [ ] An expired certificate serves a clear page.
  - [ ] No private key is stored in the database.
- **Test plan:** a fake-issuer lifecycle test; a renewal-failure test; a key-absence check on stored rows; a redirect-hop test.
- **Sources:** our design.
- **Baseline:** `[ ]` no certificate handling exists.
- **Arabic and RTL:** The expiry line is translated; the hostname stays Latin and left to right.

### SDO-003 A hostname is never fetched without the host policy

- **Parent / sub-features:** SDO-001. Children SDO-003.1 (policy), SDO-003.2 (redirects), SDO-003.3 (body).
- **What it does:** Any request we make to a user-supplied hostname goes through the existing host policy, with the redirect and body limits it already sets, so a custom domain cannot turn into a request to an internal address.
- **Rules and edge cases:**
  - 1. `host-policy.ts` is the single decision point, with `MAX_REDIRECT_HOPS = 3`, and the file's own note about its SSRF limitation stays accurate and is not treated as solved by this entry.
  - 2. A hostname that resolves to a private or loopback address is refused before a connection, and the refusal is logged with the resolved address.
  - 3. A redirect chain longer than the hop limit is refused, and the refusal names the last host it reached.
  - 4. The body is read through `bounded-body.ts` with its cap, so a slow or huge response cannot exhaust memory.
  - 5. Verification and certificate issuance use the same policy, so one path cannot be looser than the other.
  - 6. A hostname that resolves differently between the check and the connection is not re-resolved by a different resolver; the connection uses the address that was checked, which is why the server has `pinned-fetch-node.ts`.
  - 7. A refused hostname is reported to the owner as a DNS or hosting problem, without exposing internal addresses in the message.
  - 8. The policy's limits are configurable in one place, and a change is audited.
  - 9. A test covers a private address, a loopback address, a long redirect chain and a body over the cap.
  - 10. This entry names the limitation rather than claiming the policy is complete, because the source file says it is not.
- **Data:** none new.
- **API and events:** internal; used by SDO-001 and SDO-002.
- **UI:** the owner-facing message for a refused host.
- **Repo placement:** `packages/core/src/share-channels/host-policy.ts`, `bounded-body.ts` (exist), `apps/web/src/server/pinned-fetch-node.ts`, `bounded-fetch.ts` (exist), tests (`new` for the four cases).
- **Dependencies:** SDO-001, SDO-002, SDO-003.
- **Acceptance:**
  - [ ] A private or loopback address is refused before connection.
  - [ ] A chain over three hops is refused with the last host named.
  - [ ] An oversized body is cut at the cap.
  - [ ] The connection uses the checked address, not a fresh lookup.
  - [ ] The policy's own limitation is stated, not claimed solved.
- **Test plan:** four refusal cases; a pinning test; a body-cap test.
- **Sources:** the existing policy and its limitation note, `MAX_REDIRECT_HOPS = 3`, and `pinned-fetch-node.ts` are read in the tree.
- **Baseline:** `[~]` the host policy, the bounded body and the pinned fetch exist for share channels; no domain verification uses them yet.
- **Arabic and RTL:** The owner message is translated; hostnames and addresses are Latin and left to right.
