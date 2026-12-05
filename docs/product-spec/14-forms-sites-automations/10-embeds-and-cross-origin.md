# 14.10 Embeds and cross-origin publishing

Header: repo read at branch head `3e8d2a81` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns putting a published form or site inside someone else's page: the embed snippet, the headers that decide who may frame us, the message channel back to the parent page, and what an embed may never do. Publishing itself is `04-public-sites-and-wikis.md`; the response path is `03-form-publishing-and-responses.md`.

Read in the tree before writing:

- `apps/web/next.config.ts` sets `securityHeaders` for the whole app: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'`, `Referrer-Policy: strict-origin-when-cross-origin` and `Permissions-Policy: geolocation=(), payment=(), usb=()`. The comment states the reason: clickjacking protection without restricting scripts, styles or connections.
- `apps/web/tests/security-headers.test.ts` asserts the exact `frame-ancestors 'none'` value, so any embed route must not change that test's route or the app loses its protection.
- `packages/core/src/curriculum/authoring/sanitize.ts` holds `PACKET_CSP = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"`, the single policy a self-contained authoring packet may carry, and an allow-list of `<meta>` tags that includes a `no-referrer` referrer policy. That is the model for a self-contained published page.
- `packages/core/src/share-channels/engine.ts` issues `lh2.` channel tokens, and `transport.ts` is fetch-injected and verifies schema and checksums before trusting a manifest.
- No embed, frame policy or origin allow-list table exists; these entries are `[ ]` new.

### EMB-001 Framing is opt-in per published form, and the app keeps refusing it

- **Parent / sub-features:** root of 14.10. Children EMB-002 (snippet), EMB-004 (single question).
- **What it does:** A published form can be embedded, and only the published route gets a frame policy that allows it; the app itself keeps `frame-ancestors 'none'` and `X-Frame-Options: DENY`.
- **Rules and edge cases:**
  - 1. The app's global headers in `apps/web/next.config.ts` stay exactly as they are; the existing `security-headers.test.ts` assertion is not weakened.
  - 2. Only the published-form route sets its own header, and it sets `frame-ancestors` to the origins the owner allowed plus the platform's own origin, never `*`.
  - 3. `X-Frame-Options` is not sent on the embed route, because it cannot express an allow-list and would override the policy in older browsers; the route relies on `frame-ancestors`.
  - 4. The owner chooses between "anyone may embed" and "only these origins", and the default is the restricted one.
  - 5. An empty allow-list means nobody may embed, and the embed snippet is not offered until at least one origin is listed.
  - 6. A request from an origin not on the list gets a page that says it cannot be embedded here, not a blank frame.
  - 7. Embedding is off for any form that collects a file upload, because the permission prompt inside a cross-origin frame is unreliable across browsers; the reason is shown.
  - 8. Removing embedding takes effect on the next load and the snippet screen says so.
  - 9. A test asserts the app routes still return `frame-ancestors 'none'` and the embed route returns the owner's list.
  - 10. The allow-list is stored per form and audited, because it decides who can show someone else's form.
- **Data:** `form_embeds(form_id, allowed_origins JSON, mode, created_at)` (`new`), migration number placeholder.
- **API and events:** `GET/PATCH /api/forms/:id/embed` (`new`). Events `embed.settings.changed`.
- **UI:** the embed settings with the origin list and the snippet.
- **Repo placement:** `apps/web/next.config.ts` (exists, unchanged), a published-form route (`new`), tests (`new`).
- **Dependencies:** FRS-001, PUB-001, EMB-002.
- **Acceptance:**
  - [ ] App routes still send `frame-ancestors 'none'`.
  - [ ] The embed route sends an explicit list, never `*`.
  - [ ] An empty list blocks every frame.
  - [ ] An unlisted origin sees an explanatory page.
  - [ ] A file-upload form cannot be embedded.
- **Test plan:** a header test for both route kinds; an origin-not-listed test; a file-upload refusal test; an audit test.
- **Sources:** the header values and their stated reason are read in `apps/web/next.config.ts`, and the assertion is read in `apps/web/tests/security-headers.test.ts`.
- **Baseline:** `[~]` the app refuses framing globally; no published route exists to relax it.
- **Arabic and RTL:** The embed renders the form in its own language and direction, independent of the parent page's direction.

### EMB-002 The snippet is small, responsive and copyable in parts

- **Parent / sub-features:** EMB-001. Children EMB-002.1 (snippet), EMB-002.2 (sizing).
- **What it does:** The embed code is one short block the owner can paste, it sizes itself to the container without a fixed pixel height that clips a long form, and the copy button copies the code exactly.
- **Rules and edge cases:**
  - 1. The snippet is a single `<iframe>` with `src`, `title`, `loading="lazy"` and `referrerpolicy="no-referrer"`, matching the packet's no-referrer rule.
  - 2. `title` is a real description of the form, not "iframe", because a screen reader reads it.
  - 3. The height is set by a small script the embed loads from our origin, which posts its height to the parent through a message the parent page must opt into; without the script the iframe has a stated default height and the form scrolls inside it.
  - 4. The snippet never contains a key, a token or a secret; the form is public or it is not embeddable.
  - 5. The copy button copies the exact text shown, and a test compares the copied string with the rendered attribute values.
  - 6. The snippet is offered in one variant only; there is no "advanced" variant with options that are not explained.
  - 7. A form whose slug changes gets a new snippet, and the old snippet keeps working through a redirect for a stated period.
  - 8. The embed page states the origin allow-list rule next to the snippet, so an owner who pastes it into an unlisted site knows why it fails.
  - 9. A test renders the snippet in a fixture page at three widths and asserts no clipping and no horizontal scroll.
  - 10. The snippet's language is the form's language, not the platform's default.
- **Data:** none new.
- **API and events:** part of the embed route.
- **UI:** the snippet box with copy.
- **Repo placement:** the embed settings page (`new`), tests (`new`).
- **Dependencies:** EMB-001, PUB-002.
- **Acceptance:**
  - [ ] The iframe carries `title`, `loading="lazy"` and `referrerpolicy="no-referrer"`.
  - [ ] No secret appears in the snippet.
  - [ ] The copy button copies the exact text.
  - [ ] Three widths render without clipping.
  - [ ] An old snippet redirects for the stated period.
- **Test plan:** a copy-exactness test; a three-width render check; a no-secret grep on the snippet; a redirect test.
- **Sources:** our design; the `no-referrer` meta allow-list in `sanitize.ts` is the same rule applied to an embed.
- **Baseline:** `[ ]` no embed snippet exists.
- **Arabic and RTL:** The snippet's `dir` follows the form's language; the copy box is left to right because the code is.

### EMB-003 The message channel to the parent page is restricted both ways

- **Parent / sub-features:** EMB-002. Children EMB-003.1 (postMessage), EMB-003.2 (no data leak).
- **What it does:** The embed talks to its parent page only through a restricted message channel, checks the parent's origin against the allow-list, and never sends an answer or a respondent's data upward.
- **Rules and edge cases:**
  - 1. The embed sends only two message kinds: its height, and a "submitted" notice with no content.
  - 2. The embed checks `event.origin` against the allow-list before acting on a parent message, and ignores anything else silently.
  - 3. The parent must opt in by sending a stated message first; without it the embed sends nothing.
  - 4. No answer, no field value, no respondent id and no token ever crosses to the parent.
  - 5. The embed accepts only the message kinds it defines; an unknown kind is ignored, not logged with its payload.
  - 6. `targetOrigin` is always an explicit origin, never `*`.
  - 7. A test asserts no message carries a field value, by sending a fixture submission and inspecting every posted message.
  - 8. A parent origin that is removed from the allow-list stops receiving messages on the next load.
  - 9. The height message is throttled, so a resize storm cannot be used to flood a parent page.
  - 10. The rules are stated in the embed docs the owner can read, because a site owner needs to know what the embed sends.
- **Data:** none new.
- **API and events:** none.
- **UI:** none in the app; the docs page.
- **Repo placement:** the embed client script (`new`), tests (`new`).
- **Dependencies:** EMB-001, EMB-002, PUB-022.
- **Acceptance:**
  - [ ] Only two message kinds are sent.
  - [ ] `event.origin` is checked before acting.
  - [ ] No message carries a value or an id.
  - [ ] `targetOrigin` is never `*`.
  - [ ] Height messages are throttled.
- **Test plan:** a message-payload inspection test; an origin-check test; a throttle test.
- **Sources:** our design; the CSP and allow-list discipline in `sanitize.ts` is the model.
- **Baseline:** `[ ]` no embed message channel exists.
- **Arabic and RTL:** Messages carry numbers and kind names only, so direction does not apply.

### EMB-004 One question can be embedded alone

- **Parent / sub-features:** EMB-001. Children EMB-004.1 (scope), EMB-004.2 (result).
- **What it does:** An owner can embed a single question from a form, which submits into the same form, and the embed states that it is one question of a longer form.
- **Rules and edge cases:**
  - 1. The single-question embed is a published route with the question id in the path, and it validates only that question's answer.
  - 2. A submission from it creates a response with the same shape as a full submission, with the other answers empty and a `partial` marker, so analytics can separate it (FAN-001).
  - 3. A required question later in the form is not enforced for a single-question embed, and the response says which questions were not asked.
  - 4. The embed shows a link to the full form after submission, unless the owner turned that off.
  - 5. The single-question route obeys the same frame policy and origin allow-list as the full form.
  - 6. A question with a conditional display rule cannot be embedded alone, because the condition may never have been met; the settings say so.
  - 7. A file-upload question cannot be embedded (EMB-001 rule 7).
  - 8. A test submits through the single-question route and asserts the response shape and the partial marker.
  - 9. Analytics count single-question responses separately and the completion rate excludes them, with the exclusion stated.
  - 10. The snippet for a single question carries the question id, and a question deleted after the snippet was taken returns a stated page rather than an empty form.
- **Data:** the `partial` marker on `form_responses` (`new`).
- **API and events:** the published single-question route (`new`). Events `form.response.submitted` with the partial flag.
- **UI:** the per-question embed option in the form editor.
- **Repo placement:** the published route (`new`), tests (`new`).
- **Dependencies:** EMB-001, FAN-001, FRS-002.
- **Acceptance:**
  - [ ] A single-question submission has the same shape with a partial marker.
  - [ ] Completion rate excludes partial responses and says so.
  - [ ] A conditional question cannot be embedded alone.
  - [ ] A deleted question returns a stated page.
  - [ ] The full-form link is optional.
- **Test plan:** a partial-response shape test; a completion-rate test; a deleted-question test.
- **Sources:** our design.
- **Baseline:** `[ ]` no single-question embed exists.
- **Arabic and RTL:** The single question renders in the form's language and direction.

### EMB-005 An embedded page is as accessible as the hosted one

- **Parent / sub-features:** EMB-002. Children EMB-005.1 (keyboard), EMB-005.2 (screen reader).
- **What it does:** An embed passes the same accessibility checks as the hosted page, including focus order, labels and announcements, because a frame is not an excuse to lose them.
- **Rules and edge cases:**
  - 1. The embed runs the existing checks in `packages/core/src/a11y/wcag.ts` before it is offered, so a form that fails them cannot be embedded until it is fixed.
  - 2. Focus enters the frame in a stated order and returns to the parent page when the form is submitted or dismissed.
  - 3. Every field has a programmatic label, and a required field is announced as required, not only marked with an asterisk.
  - 4. A validation error is announced and focus moves to the first failing field.
  - 5. The iframe's `title` is descriptive (EMB-002 rule 2), so a screen reader user knows what they entered.
  - 6. A success message is announced and is reachable without scrolling in a short frame.
  - 7. Contrast and target size follow the hosted page's values, because the embed uses the same stylesheet.
  - 8. A test runs the accessibility checks on the embed route and on the hosted route and asserts the same results.
  - 9. A frame with a fixed default height must not trap focus in a scroll region with no keyboard escape.
  - 10. The checks are run in CI on the embed route, so a style change cannot silently break it.
- **Data:** none new.
- **API and events:** none.
- **UI:** the embed itself.
- **Repo placement:** `packages/core/src/a11y/wcag.ts` (exists), the embed route (`new`), tests (`new`).
- **Dependencies:** EMB-002, A11Y-001, FFM-004.
- **Acceptance:**
  - [ ] The embed passes the same checks as the hosted page.
  - [ ] Focus enters and leaves in a stated order.
  - [ ] A required field is announced as required.
  - [ ] A validation error is announced and focused.
  - [ ] No keyboard trap in a short frame.
- **Test plan:** an accessibility check on both routes; a focus-order test; a validation announcement test.
- **Sources:** our design; the existing WCAG module is the checker.
- **Baseline:** `[~]` the accessibility checks exist; nothing runs them on an embed route.
- **Arabic and RTL:** The embed inherits the form's direction and the checks run in the Arabic locale as well as the English one.
