# 14.26 The confirmation page after submit

Header: repo read at branch head `d3508459` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what a respondent sees in the moment after submitting: the default confirmation, the owner's custom message, and a redirect to the owner's own page when one is set. Submitting is `03-form-publishing-and-responses.md` (FRS-001, FRS-004); what the submitter is told is FRS-006; embeds are `10-embeds-and-cross-origin.md` (EMB-001).

Read in the tree before writing:

- No form table exists in `packages/db/src/schema.ts`, so the confirmation settings here are `[ ]` new with a migration placeholder.
- FRS-006 owns the factual content of the confirmation (what was recorded, the response code where SRL applies); this file owns the page's presentation and the redirect, and it never restates the facts.
- EMB-001 owns the embedded case; a redirect inside an embed is a special case, and this file states it rather than letting it surprise anyone.

### THX-001 The default confirmation is immediate, factual and printable

- **Parent / sub-features:** root of 14.26. Children THX-002 (the custom message), THX-003 (the redirect).
- **What it does:** With no owner customization, a submitted form ends on a stated default page: the form's name, a confirmation line, and what FRS-006 says the respondent is owed, rendered instantly.
- **Rules and edge cases:**
  - 1. The default page shows the form's name, the confirmation that the response was recorded, and the facts FRS-006 defines, including the response code where codes are on (SRL-001), rendered in the response's own language (MLT-002).
  - 2. The page renders without a reload roulette: it is the submit response's own render, so a refresh shows the recorded state, never a duplicate submission prompt (FRS-004).
  - 3. The page prints cleanly as a receipt, with the print layout stated, because for many forms the confirmation is the respondent's only proof.
  - 4. The page offers no "edit your answers" path by default; correction is its own flow (16-withdrawing-and-correcting-responses), and where the owner allows it, the page links it with its rules.
  - 5. The page carries the form's branding only as far as the published form carries it (SIT-004), and never an ad for the platform on a paid plan's form, per the stated branding rule.
  - 6. A test submits and asserts the page's facts, language and code.
  - 7. A test refreshes and asserts the recorded state with no re-submit prompt.
  - 8. A test prints and asserts the receipt layout.
- **Data:** none new.
- **API and events:** part of the submit route. No new events.
- **UI:** the default confirmation page.
- **Repo placement:** web route (`new`), print stylesheet (`new`), tests (`new`).
- **Dependencies:** FRS-004, FRS-006, SRL-001, MLT-002, SIT-004.
- **Acceptance:**
  - [ ] The page is factual, immediate and in the response's language.
  - [ ] A refresh shows recorded state, never a re-submit.
  - [ ] The page prints as a receipt.
  - [ ] Correction is linked only where allowed.
  - [ ] Branding follows the stated rule.
- **Test plan:** a facts test; a refresh test; a print test; a branding test.
- **Sources:** our design.
- **Baseline:** `[ ]` no confirmation page exists.
- **Arabic and RTL:** The page mirrors per the response's language; the receipt keeps the same direction.

### THX-002 The owner's custom message is text, shown with the facts, never instead of them

- **Parent / sub-features:** THX-001. Children THX-002.1 (the message), THX-002.2 (the limits).
- **What it does:** The owner can write a custom confirmation message per language; it renders above the facts, and the facts never disappear behind it.
- **Rules and edge cases:**
  - 1. The message is plain text with line breaks, per language where the form is translated (MLT-001), and the builder shows it in the publish preview exactly as respondents will see it.
  - 2. The message renders above the facts (THX-001), and the facts, including the response code, always render; a custom message can frame the receipt, never replace it.
  - 3. The message supports no scripting, no pixel and no markup beyond line breaks, and the setting screen says so, because a confirmation page is not an ad slot.
  - 4. A message in one language falls back to the default language's message with the same marked-fallback rule as any translated string (MLT-001).
  - 5. The message's length is bounded and the bound is stated, so the facts stay on the first screen.
  - 6. A test sets a message and asserts the preview and the live page match.
  - 7. A test injects markup and asserts it renders as text.
  - 8. A test asserts the facts render below even the longest allowed message.
- **Data:** `forms.confirmation_message JSON` per language (`new`).
- **API and events:** part of the form settings route. No new events.
- **UI:** the message field with its stated limits.
- **Repo placement:** core `packages/core/src/forms/confirmation.ts` (`new`), tests (`new`).
- **Dependencies:** THX-001, MLT-001.
- **Acceptance:**
  - [ ] Per-language plain text with an honest preview.
  - [ ] The facts always render below.
  - [ ] No scripting, pixel or markup, stated.
  - [ ] Fallback follows the translation rule.
  - [ ] The length bound is stated.
- **Test plan:** a preview-parity test; an injection test; a facts-below test.
- **Sources:** our design.
- **Baseline:** `[ ]` no message field exists.
- **Arabic and RTL:** The message keeps its own direction per language.

### THX-003 A redirect sends the respondent to the owner's page, with the delay and the facts stated

- **Parent / sub-features:** THX-001. Children THX-003.1 (the redirect), THX-003.2 (the embed case).
- **What it does:** The owner can set a URL respondents are sent to after submit; the redirect waits long enough to show the confirmation facts, and inside an embed it is handled openly.
- **Rules and edge cases:**
  - 1. The redirect URL is stated per form, validated as https, and the setting screen states the stated-second delay before the browser leaves, so the respondent sees the recorded confirmation first.
  - 2. During the delay the confirmation page shows the facts with a line naming where the redirect goes, so the destination is never a surprise.
  - 3. The redirect carries no response data in its URL: no answers, no code, no token, and the setting screen states this, because a confirmation redirect is not a data channel.
  - 4. Inside an embed (EMB-001) the redirect is announced to the parent page through the stated message channel, and the parent decides; the framed page never navigates the top window on its own, per the embed's own rules.
  - 5. A broken or unreachable redirect target is the owner's problem, not the respondent's: the confirmation page stays reachable at its own URL, and a test asserts the recorded confirmation is never hostage to the target.
  - 6. A test sets a redirect and asserts the delay, the naming line and the clean URL.
  - 7. A test submits in an embed and asserts the message to the parent and no top navigation.
  - 8. A test points the redirect at a dead host and asserts the confirmation stays reachable.
- **Data:** `forms.redirect_url` (`new` column).
- **API and events:** part of the form settings route. No new events.
- **UI:** the redirect setting and the delay page.
- **Repo placement:** core `packages/core/src/forms/confirmation.ts` (`new`), tests (`new`).
- **Dependencies:** THX-001, EMB-001, EMB-003.
- **Acceptance:**
  - [ ] https-only, with a stated delay after the facts show.
  - [ ] The destination is named during the delay.
  - [ ] No response data rides the URL, stated.
  - [ ] Embeds announce and never navigate the top window.
  - [ ] The confirmation survives a dead target.
- **Test plan:** a delay test; a clean-URL test; an embed test; a dead-target test.
- **Sources:** our design.
- **Baseline:** `[ ]` no redirect exists.
- **Arabic and RTL:** The naming line is translated; the URL stays left-to-right.
