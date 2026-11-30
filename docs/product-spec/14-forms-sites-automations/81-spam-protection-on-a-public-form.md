# 14.81 Spam protection on a public form

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns keeping junk submissions out of a public form's inbox. Public links are FRS-004's family; rate limiting is FRS-008's family; the inbox is FRS-002's family. No paid anti-spam services: everything here is first-party.

Read in the tree before writing:

- A public form is an unauthenticated write endpoint, so protection is layered first-party mechanics: a honeypot, timing checks and rate limits. No third-party captcha provider exists in the tree and none is introduced.

### SPM-001 Every public form carries a honeypot and a minimum-fill-time check, on by default and silent to real respondents

- **Parent / sub-features:** root of 14.81. Children SPM-002 (the junk folder), SPM-003 (owner controls).
- **What it does:** A hidden field a human never fills and a server-side minimum time between render and submit; submissions that trip either are rejected as junk without any visible change to the respondent's experience.
- **Rules and edge cases:**
  - 1. The honeypot is a field invisible to people and visible to simple bots, named innocuously, excluded from every display and export, because a honeypot that leaks into the inbox is a bug wearing a feature's name.
  - 2. The minimum-fill-time is a stated small number of seconds measured render-to-submit server-side, because client clocks lie and a one-second form completion is a script, not a person.
  - 3. A tripped check returns the same success-looking response as a real submission, because telling the bot which check it tripped is a free tuning service.
  - 4. Neither check ever blocks a submission that a real respondent could plausibly produce: the time floor stays small, the honeypot stays invisible, because spam protection that eats real responses is worse than spam.
  - 5. Accessibility tooling never sees the honeypot as a real field (hidden from assistive tech, stated in the entry), because a screen reader offering "please fill this invisible trap" is an accessibility regression we shipped on purpose.
  - 6. A test submits with the honeypot filled and under the time floor, and asserts the junk path; a test asserts the honeypot is absent from inbox, export and summary.
- **Data:** junk submissions store with a `junk` flag and the tripped reason class (existing response row, `new` columns, migration placeholder 061).
- **API and events:** the public submit path. Event `response.junked` with the reason class, never the payload.
- **UI:** none on the form itself; the reason class appears in the junk folder (SPM-002).
- **Repo placement:** core `packages/core/src/forms/submit.ts` (`new`), tests (`new`).
- **Dependencies:** FRS-004, FRS-001.
- **Acceptance:**
  - [ ] Honeypot plus time floor, server-side.
  - [ ] Junk sees fake success.
  - [ ] Real respondents unaffected, assistive tech unaffected.
- **Test plan:** a junk-path test; a leak test.
- **Sources:** our design.
- **Baseline:** `[ ]` no spam protection exists on the public submit path.
- **Arabic and RTL:** No respondent-facing copy; the junk folder is translated.

### SPM-002 Junk lands in a junk folder the owner can review, rescue and empty, never in the counts

- **Parent / sub-features:** SPM-001. Children SPM-002.1 (the folder), SPM-002.2 (rescue).
- **What it does:** Junk submissions sit in a separate junk view per form, excluded from inbox, summary, export and response counts; the owner can rescue a false positive into the inbox or empty the folder.
- **Rules and edge cases:**
  - 1. Junk is excluded from every count and view by default, including the response cap's counting (FRS-008's family), because spam must not consume the owner's limits or pollute their numbers.
  - 2. The junk view shows the reason class per item, because "we hid your responses" with no explanation is how trust dies.
  - 3. Rescue moves the submission to the inbox as if it arrived then, triggers nothing retroactively beyond the ordinary new-response path (notifications and automation fire on rescue, stated), because a rescued response that silently skips automation is a half-rescue.
  - 4. The junk folder empties itself after a stated retention (weeks), because keeping junk forever is a storage leak with extra steps.
  - 5. A test junks a submission, rescues it, and asserts the inbox placement and the fired automation.
- **Data:** the `junk` flag and retention; no new table.
- **API and events:** `response_rescue`, `junk_empty` mutations. Event `response.rescued`.
- **UI:** the junk view with reason classes, rescue and empty actions.
- **Repo placement:** the response views beside FRS-002's family, tests (`new`).
- **Dependencies:** SPM-001, FRS-002, FRS-008, FRS-007.
- **Acceptance:**
  - [ ] Junk excluded everywhere, counts included.
  - [ ] Rescue restores fully.
  - [ ] Retention bounded.
- **Test plan:** a rescue test; a retention test.
- **Sources:** our design.
- **Baseline:** `[ ]` no junk handling exists.
- **Arabic and RTL:** The junk view is translated and mirrors.

### SPM-003 Rate limits and per-link controls ride the existing limiter, and the owner sees the shield's effect in one honest line

- **Parent / sub-features:** SPM-001. Children SPM-003.1 (limits), SPM-003.2 (the effect line).
- **What it does:** The public submit path rides the existing rate limiter (FRS-008's family) per address and per link; the form's settings show a single line: how many submissions were turned away this week.
- **Rules and edge cases:**
  - 1. Limits are per source address and per link with stated ceilings, and a limited submit gets the same fake success as junk, because different responses for different rejections fingerprint the defenses.
  - 2. The owner cannot turn the protection off; they can raise the time floor's strictness is not offered either - the defaults are the feature, because a "disable spam protection" toggle is a self-inflicted wound with a settings label.
  - 3. The effect line shows counts (junked, rate-limited) for a stated window and nothing else, because a spam analytics dashboard is scope creep wearing a chart.
  - 4. When a form is under obvious flood, the limiter tightens automatically within stated bounds and the effect line says so, because a form being hammered at 3 AM should not wait for the owner to wake up.
  - 5. A test hammers the endpoint past the ceiling and asserts limiting, fake success and the tightened state on the effect line.
- **Data:** the weekly counters derive from the response rows; no new storage.
- **API and events:** the limiter state read path.
- **UI:** the effect line in form settings.
- **Repo placement:** core `packages/core/src/forms/submit.ts` (`new`), the settings screen, tests (`new`).
- **Dependencies:** SPM-001, FRS-008.
- **Acceptance:**
  - [ ] Address and link ceilings with fake success.
  - [ ] No off switch.
  - [ ] Honest weekly counts, flood tightening stated.
- **Test plan:** a flood test.
- **Sources:** our design.
- **Baseline:** `[ ]` no submit-path limiting exists beyond the platform-wide limiter.
- **Arabic and RTL:** The effect line is translated.
