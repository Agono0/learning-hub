# 37.05 Lock messages and tone

Repo read on branch `docs/product-spec-1`. Template: `../00-entry-template.md`. The lock has very little copy today: one static blocked page, a few popup labels and the error strings from the exit handler. There is no message catalogue, so this file has two entries and stops. Tone rules for the ambient screen are in AMB-1303 and AMB-1305 (folder 08).

### LOK-501 Blocked page wording

- **Parent / sub-features:** related LOK-601
- **What it does:** AS-BUILT: conflicts with AMB-1305 rule 6, which bans the word "commitment" in lock copy. The divergence stays open for reconciliation. The blocked page shows a badge reading "Max Focus Active", the title "Stay with your flow", a short paragraph about protecting working memory, and a footnote beginning "Precommitment protects your future self." It is the only text a user sees when a site is blocked.
- **Rules and edge cases:**
  1. The text is the same for every block. It does not name the site, the end time or the reason.
  2. The paragraph says the destination is shielded and points to Learning HUB or allowed learning resources. It never says the user did something wrong, and that should stay true.
  3. The footnote uses "Precommitment" and "your future self". Under AMB-1305 the word list is "focus lock" and never "commitment"; one of the two needs to change.
  4. The settings redirect (LOK-302) shows the same text, which reads oddly because nothing was shielded for a learning reason there.
  5. The badge uses an emoji. It is decoration; the badge text carries the state.
  6. All strings are inline in `blocked.html`, so none can be translated without editing the file.
  7. The page title is "Max Focus" followed by a dash and "Site Blocked", set in the head. Browser history shows that title.
- **Data:** none.
- **API and events:** none.
- **UI:** `blocked.html` card: badge, h1, paragraph, button, footnote.
- **Repo placement:** `apps/extension/src/blocked.html`.
- **Dependencies:** LOK-601, LOK-302.
- **Acceptance:**
  - [ ] The page text contains no blame or shame wording.
  - [ ] The word choice matches the folder 08 copy list once that list is settled.
  - [ ] The settings redirect shows its own sentence (not built).
- **Test plan:** copy review against AMB-1305; manual: block a site and the settings page and read both.
- **Sources:** `apps/extension/src/blocked.html`, `docs/product-spec/08-ambient-focus/13-focus-lock-and-ambient.md` (read, verified).
- **Baseline:** [~] `apps/extension/src/blocked.html` has one fixed message; reason-specific text and translation are not built.
- **Arabic and RTL:** the page is `lang="en"` with no `dir`, so it never mirrors. Any Arabic version needs `lang` and `dir` set from the app language, which the extension does not know today (no setting is stored for it).

### LOK-502 Messages from the exit handler

- **Parent / sub-features:** related LOK-201, LOK-202
- **What it does:** The exit endpoint returns plain English messages for each refusal. The UI shows them near the PIN field, so their wording is the tone of the unlock step.
- **Rules and edge cases:**
  1. Wrong PIN: "Incorrect PIN" followed by "the exit stays locked", status 401.
  2. Rate limit: "Too many failed PIN attempts" with a retry time in seconds, status 429. The sentence builds the number into the text and also sends a `retry-after` header.
  3. Missing PIN or vault: "PIN verification is required to confirm an early exit.", status 400.
  4. Short reflection: "Reflection must be at least 20 characters before early exit.", from the schema, status 400.
  5. During the wait the repo says "Early exit cooldown active" with seconds remaining and "Take a moment to reflect before confirming.", status 409. The sentence is calm and gives the number the UI needs.
  6. The strings use a long dash character inside the 429 and 401 messages in the handler. They should be reworded with commas or full stops when the strings move to a catalogue.
  7. Messages are returned as English text with no code. A client cannot choose its own language without matching strings. A `code` field is proposed (`proposal`).
- **Data:** none.
- **API and events:** `POST /api/focus/max/exit` error bodies `{ok: false, error}`.
- **UI:** an inline error line under the field. Component path `unknown`.
- **Repo placement:** `apps/web/src/server/handlers/focus/max/exit/route.ts`, `packages/core/src/focus-lock/index.ts` (reflection message), `packages/db/src/repos/focus-lock.ts` (cooldown message).
- **Dependencies:** LOK-201, LOK-202.
- **Acceptance:**
  - [ ] Every refusal returns a status and a message that names the next step.
  - [ ] No message blames the user.
  - [x] Each error body carries a stable `code`: `pin_required`, `pin_incorrect`, `pin_rate_limited`, `cooldown_active`, `exit_rejected`, `unknown_action` (`apps/web/src/server/handlers/focus/max/exit/route.ts`).
- **Test plan:** handler tests assert status codes now; add assertions on `code` when added; copy review.
- **Sources:** `apps/web/src/server/handlers/focus/max/exit/route.ts`, `packages/db/src/repos/focus-lock.ts`, `packages/core/src/focus-lock/index.ts` (read, verified).
- **Baseline:** [x] `apps/web/src/server/handlers/focus/max/exit/route.ts` returns a stable `code` beside every refusal (audited 2026-12-01; the earlier baseline said there were none). Translation is still open and needs the client to read the code.
- **Arabic and RTL:** messages are English literals. Translation needs codes first. A retry time in seconds should be formatted with locale digits by the client.
