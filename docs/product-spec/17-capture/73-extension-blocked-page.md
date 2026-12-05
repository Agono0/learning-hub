# 17.73 Extension blocked page and friction record

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the page that replaces a blocked site and the friction record, read from `blocked.html`, `friction.ts` and the redirect in the service worker. Contrast values were computed from the page's hex colors. The route `/api/friction` was not read.

### XBP-001 Blocked page content and its fixed link

- **Parent / sub-features:** XBP-000 extension blocked page. Children XBP-002, XBP-003.
- **What it does:** What the page a blocked site is replaced by says and does today, and what is hard coded.
- **Rules and edge cases:**
  1. Verified: `blocked.html` is a static page with a badge 'Max Focus Active', a heading 'Stay with your flow', one paragraph, one link 'Return to Learning HUB' and a footnote 'Precommitment protects your future self. Take a deep breath.'; it contains no script and no stylesheet link, only an inline style block.
  2. Verified: the link target is fixed to `http://localhost:3000/focus`. The extension elsewhere tries the loopback port first and then port 3000 (`captureEndpoints`), so on the native app the link points at a server that may not run; on a different port it fails with a connection error on a page meant to calm the user. Fix: build the link from the same reachable base the worker used last (`sendToFirst` result), stored as `lastBackendBase`.
  3. Verified: the service worker redirects a tab to `blocked.html?reason=settings` when a lock is active and the user opens a browser settings page; the page has no script, so the query is ignored and the message is the same for every reason; it also never names the blocked site or the time left, so the user cannot tell which rule fired or when the session ends.
  4. Verified: the page is English only, `lang="en"`, with no `dir`, so in an Arabic setup it reads left to right with English words; there is no light theme and no `prefers-color-scheme` handling (the page is always dark: background #09090b).
  5. Verified: the badge uses an emoji shield that a screen reader reads as 'shield'; it is not hidden from assistive technology.
  6. Rule: the page reads `reason` and `domain` from the query and shows 'You are in a focus session. <domain> is not on your list.' with the session end time ('until 14:30') from stored state; a missing or unknown reason shows the generic text; the domain is shown as text only (never as html) and cut to 100 characters.
  7. Rule: the page offers two actions: 'Return to Learning HUB' (reachable base) and 'Close this tab'; no 'unblock' button exists here, because the unlock decision lives in the web app's friction gate.
  8. Rule: the page has no tracking and sends nothing.
- **Data:** Query `reason` in {settings, domain, unknown}, `domain` text; local `lastBackendBase` string and the stored lock end time (exists in `state.ts`).
- **API and events:** Reads extension storage only; no network call.
- **UI:** Card with badge, heading, reason line, time left line, two actions, footnote.
- **Repo placement:** apps/extension/src/blocked.html (exists)
- **Dependencies:** XBP-002
- **Acceptance:**
  - [ ] The link goes to the backend that answered last, not to a fixed port.
  - [ ] `?reason=settings` shows a settings specific line.
  - [ ] The blocked domain and the end time are shown.
  - [ ] A domain containing '<script>' is shown as text.
  - [ ] The page has `lang` and `dir` set from the browser language.
- **Test plan:** Tests (new, `apps/extension/tests/blocked-page.test.ts`; no test names the page): `link_uses_last_backend_base`, `link_falls_back_to_localhost_3000_when_unknown`, `reason_settings_text`, `reason_unknown_generic_text`, `domain_shown_as_text_not_html`, `domain_cut_at_100`, `end_time_shown_from_stored_lock`, `no_lock_shows_generic`, `emoji_hidden_from_assistive_tech`, `lang_dir_follow_browser_language`, `no_network_calls_from_page`.
- **Sources:** `apps/extension/src/blocked.html` (all 100 lines), `apps/extension/src/friction.ts` (all 101 lines), `apps/extension/src/service-worker.ts` (lines 140 to 160) and the case names in `apps/extension/tests/friction.test.ts`; contrast ratios computed once from the hex colors in the page.
- **Baseline:** `[~]` the static page, the redirect and the settings reason exist (verified by reading, not run); the dynamic link, reason text, domain and time, and the language handling are `[ ]`.
- **Arabic and RTL:** Add Arabic strings and set `dir=rtl` for Arabic; the domain stays left to right inside an isolate.

### XBP-002 Contrast, size and touch on the blocked page

- **Parent / sub-features:** XBP-001.
- **What it does:** The page's own colors measured against the 4.5 to 1 text rule.
- **Rules and edge cases:**
  1. Computed once from the hex values in the page (relative luminance): footnote #71717a on card #141417 is 3.80 to 1 at 12 px, which fails the 4.5 to 1 rule for small text; muted paragraph #a1a1aa on #141417 is 7.17 to 1 (passes); badge text #a5b4fc on the card is 9.22 to 1 (passes, the badge fill is translucent and was not composited, so this is an estimate); white button text on #6366f1 is 4.47 to 1, 0.03 below 4.5, a failure by a hair for 14 px bold text (large text needs 3 to 1 only at 14 px bold or 18 px regular; 14 px bold counts as large, so this passes the large text rule; both readings are noted).
  2. Verified: the button has 12 px vertical padding and 14 px text, so its height is about 43 px (12 + 12 + 19 line), just under the 44 px touch target the app uses elsewhere; the footnote is 12 px.
  3. Verified: the viewport meta tag is set, the card is `max-width 460px, width 90%`, and `min-height: 100vh` is used on the body, which on phones with a moving address bar can cause a scroll; `100dvh` avoids it (proposal).
  4. Verified: the button has a hover color but no `:focus-visible` style; the browser default outline is used, whose contrast on the dark card was not measured (unverified).
  5. Rule: the footnote color becomes at least #8b8b94 (about 5 to 1 on the card; recompute when changed) and the size 13 px.
  6. Rule: the button gets `min-height: 44px` and a visible focus ring of 2 px in a light color.
  7. Rule: add a light scheme through `prefers-color-scheme` with the same measured ratios, and respect forced colors.
  8. Rule: the page has one h1 and a main landmark (it has an h1 and no landmark; verified).
- **Data:** No stored data; CSS custom properties `--bg`, `--card`, `--text`, `--muted`, `--primary`.
- **API and events:** None.
- **UI:** Same card with corrected colors, 44 px button, focus ring, main landmark, light scheme.
- **Repo placement:** apps/extension/src/blocked.html (exists)
- **Dependencies:** XBP-001
- **Acceptance:**
  - [ ] Every text color on the card has at least 4.5 to 1 (large text 3 to 1).
  - [ ] The button is at least 44 px high and shows a focus ring.
  - [ ] The page is a main landmark with one h1.
  - [ ] The page does not scroll on a 390 by 700 px phone viewport.
  - [ ] A light scheme exists and passes the same ratios.
- **Test plan:** Tests (new): `contrast_footnote_at_least_4_5` (fails today at 3.80), `contrast_muted_7_17`, `contrast_button_text_documented_4_47`, `button_min_height_44`, `button_focus_ring_present`, `main_landmark_present`, `single_h1`, `no_scroll_at_390x700`, `light_scheme_contrast_all_pass`, `forced_colors_keeps_text_visible` (manual). A helper computes the luminance ratio from two hex values.
- **Sources:** `apps/extension/src/blocked.html` (all 100 lines), `apps/extension/src/friction.ts` (all 101 lines), `apps/extension/src/service-worker.ts` (lines 140 to 160) and the case names in `apps/extension/tests/friction.test.ts`; contrast ratios computed once from the hex colors in the page.
- **Baseline:** `[~]` the dark card, readable muted text and the viewport tag exist (verified); the footnote fails 4.5 to 1 (computed); the focus ring, 44 px button, landmark and light scheme are `[ ]`.
- **Arabic and RTL:** Arabic text is longer and may wrap; the button stays full width; colors are the same.

### XBP-003 Friction record of a blocked attempt

- **Parent / sub-features:** XBP-001, XBP-002.
- **What it does:** What the extension records when a site is blocked, and what the user is never told.
- **Rules and edge cases:**
  1. Verified in `friction.ts` `decideFriction(lock, pageUrl, now)`: no record when there is no active lock ('not-in-session'), when the end time is missing or has passed ('session-expired'), for a URL that does not parse or is not http or https, and for loopback hosts (localhost, 127.0.0.1, ::1, any `.localhost`); it records only when `isDomainAllowed(hostname, lock.domains)` is false.
  2. Verified: a recorded attempt carries `trigger: distraction`, `proceeded: false`, `delaySec: 0` (the extension blocks at once, so no gate delay) and the normalized domain; `buildFrictionReport` posts `/api/friction` with a reflection text 'Extension blocked attempt: <domain>'.
  3. Verified: the contract is silent: no popup and no counter; the blocked page (XBP-001) does not mention that the attempt was logged, so a user does not know a record exists. Rule: the page says once 'This attempt was logged in your focus record' (honesty about data kept), with a link to the record.
  4. Verified: a new tab to the same blocked site a second later records a second attempt; there is no de-duplication window, so 10 reloads give 10 records. Rule: at most one record per domain per 60 seconds (proposal) and a counter field for the rest.
  5. Verified: the domain stored is the normalized host, never the full URL, path or query, which is the right amount (privacy rule: the path can hold personal information); keep it.
  6. Verified: the function is pure and the test file has 8 named cases (exact host, subdomain, www stripped, no session, expired, allowed domain, loopback and non http, request body shape); cases not covered: IPv6 hosts other than ::1, a punycode host, a host with a trailing dot, and 2 lock domains where one is a suffix of another.
  7. Rule: the same `isDomainAllowed` call is used for blocking rules and recording so a record never exists for a site that was not blocked.
  8. Rule: the record is append only; the user can delete all records in the web app (not verified to exist, unverified).
- **Data:** Report body `{trigger, proceeded, delaySec, reflection}`; proposed `count` and a 60 second window kept in extension storage per domain.
- **API and events:** `POST /api/friction` (named in the code; the route was not read here).
- **UI:** One line and a link on the blocked page; no popup.
- **Repo placement:** apps/extension/src/friction.ts (exists)
- **Dependencies:** XBP-001
- **Acceptance:**
  - [ ] 10 reloads in 30 s record 1 attempt with count 10.
  - [ ] The blocked page says the attempt was logged.
  - [ ] No path or query is stored.
  - [ ] A punycode and a trailing dot host are decided the same as their plain forms.
  - [ ] A site not blocked is never recorded.
- **Test plan:** Tests (extend `friction.test.ts` by names): `dedupe_10_reloads_in_30s_one_record_count_10`, `second_record_after_61s`, `host_trailing_dot_normalized`, `punycode_host_blocked_like_plain`, `ipv6_non_loopback_blocked_if_listed`, `suffix_domain_not_confused` ('notnews.com' is not 'news.com'), `payload_has_no_path_or_query`, `reflection_text_format`, `blocked_page_mentions_logging`, `record_only_when_dnr_would_block` (same function), `existing_8_cases_still_pass`.
- **Sources:** `apps/extension/src/blocked.html` (all 100 lines), `apps/extension/src/friction.ts` (all 101 lines), `apps/extension/src/service-worker.ts` (lines 140 to 160) and the case names in `apps/extension/tests/friction.test.ts`; contrast ratios computed once from the hex colors in the page.
- **Baseline:** `[x]` the pure decision, the report builder and 8 named tests exist (verified by reading, not run); de-duplication, the logging note and the extra host cases are `[ ]`.
- **Arabic and RTL:** The logging note needs Arabic; domains stay left to right.
