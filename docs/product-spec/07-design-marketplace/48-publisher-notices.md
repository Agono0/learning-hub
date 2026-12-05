# 07.48 Design marketplace: the notices a publisher receives

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 6ee60a6f. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/plugin.ts`, `apps/web/src/lib/plugins.ts` and the publisher console code. Everything below is our design unless a Sources line says otherwise.

### MKT-4800 The notices that exist

- **Parent / sub-features:** child of MKT-2900, children MKT-4800.1 (list), MKT-4800.2 (channels), MKT-4800.3 (limits)
- **What it does:** Names every notice a publisher can receive, so an unexpected message can be judged against a short list.
- **Rules and edge cases:**
  - 1. The notices are five: a submission entered review, a decision, a correction request with a deadline, an appeal outcome, and an agreement change (MKT-3304).
  - 2. There are no marketing messages, no digests and no product announcements.
  - 3. Each notice is delivered in the console, and the four that need action are also sent to the account email.
  - 4. A notice never contains a link that asks for a password or a payment detail, and none is ever needed (MKT-4704).
  - 5. Each notice names the item, the state and what, if anything, the publisher must do.
  - 6. Notices are written in the publisher's language, and the console keeps the last 20.
  - 7. A test asserts the notice set is exactly these five.
- **Data:** notice records.
- **API and events:** notice events.
- **UI:** a notices list in the console.
- **Repo placement:** publisher console, email.
- **Dependencies:** MKT-2900.
- **Acceptance:**
  - [ ] Five notices only.
  - [ ] No marketing.
  - [ ] Console plus email for the four actionable ones.
  - [ ] No password or payment link ever.
- **Test plan:** unit (notice set), integration (each notice).
- **Sources:** our design.
- **Baseline:** `[ ]` no notice set.
- **Arabic and RTL:** Notices are written per language; item names keep their script.

### MKT-4801 How a notice is delivered

- **Parent / sub-features:** child of MKT-4800, children MKT-4801.1 (email), MKT-4801.2 (timing), MKT-4801.3 (limits)
- **What it does:** Keeps delivery predictable, since a missed correction request can cost a publisher their item.
- **Rules and edge cases:**
  - 1. An email notice is sent once, immediately, and is never repeated on a schedule.
  - 2. The console notice appears at the same time, so the email is a copy rather than the only record.
  - 3. If the email fails to send, the console states that delivery failed and the publisher can read the notice there.
  - 4. A deadline notice states the deadline date and the number of days left, computed in the publisher's time zone.
  - 5. No notice is sent to an address the publisher has not confirmed.
  - 6. The publisher can turn email notices off, and the console notices remain.
  - 7. A test asserts a failed email leaves the console notice and a delivery failure state.
- **Data:** delivery state per notice.
- **API and events:** none.
- **UI:** a delivery state on the console notice.
- **Repo placement:** publisher console, email.
- **Dependencies:** MKT-4800.
- **Acceptance:**
  - [ ] One immediate email, no repeats.
  - [ ] Console copy always present.
  - [ ] Failed delivery stated.
  - [ ] Deadline in the publisher's time zone.
- **Test plan:** unit (delivery state), integration (email failure fixture).
- **Sources:** our design.
- **Baseline:** `[ ]` no delivery rules.
- **Arabic and RTL:** Emails are written per language; dates use the publisher's zone.

### MKT-4802 Reading a notice about a decision

- **Parent / sub-features:** child of MKT-4800, children MKT-4802.1 (contents), MKT-4802.2 (actions), MKT-4802.3 (limits)
- **What it does:** Makes a decision notice enough to act on without opening three other screens.
- **Rules and edge cases:**
  - 1. A decision notice states the outcome, the rule numbers involved and the one next action.
  - 2. A refusal notice links to the findings for that item (MKT-3401) and to the fix list (MKT-3104).
  - 3. An appeal outcome states which reviewer role decided, and that it is final (MKT-3303 rule 3).
  - 4. A correction request states the deadline and what happens if it passes (MKT-3305).
  - 5. The notice never contains another publisher's item, name or finding.
  - 6. The notice states nothing about installs or reach, since no such figures exist.
  - 7. A test asserts each notice kind carries its required fields.
- **Data:** notice contents.
- **API and events:** none.
- **UI:** notice detail view.
- **Repo placement:** publisher console.
- **Dependencies:** MKT-4800, MKT-3401.
- **Acceptance:**
  - [ ] Outcome, rules and next action.
  - [ ] Links to findings and fix list.
  - [ ] Appeal outcome names the role.
  - [ ] No other publisher's data.
- **Test plan:** unit (field matrix), integration (read each notice).
- **Sources:** our design.
- **Baseline:** `[ ]` no decision notice contents.
- **Arabic and RTL:** Notice text is translated; rule numbers stay ASCII.

### MKT-4803 A notice the publisher cannot read

- **Parent / sub-features:** child of MKT-4800, children MKT-4803.1 (language), MKT-4803.2 (fallback), MKT-4803.3 (limits)
- **What it does:** Keeps a publisher from missing a deadline because a notice arrived in a language they do not read.
- **Rules and edge cases:**
  - 1. A notice is written in the publisher's console language, which they chose and can change.
  - 2. Where a translation for that language is missing, the notice is sent in English with a one line marker naming the language it was written in.
  - 3. The marker is written in the publisher's language, so it is understood even when the notice is not.
  - 4. A deadline notice is never delayed for a translation, since the deadline matters more than the language.
  - 5. The console keeps the notice in both the language sent and the current console language where a translation exists.
  - 6. No notice is machine translated at send time.
  - 7. A test asserts a deadline notice is sent even when its translation is missing.
- **Data:** notice language.
- **API and events:** none.
- **UI:** a language marker on notices.
- **Repo placement:** publisher console, strings.
- **Dependencies:** MKT-4800.
- **Acceptance:**
  - [ ] Console language used.
  - [ ] English fallback with a marker in the reader's language.
  - [ ] Deadlines never delayed for translation.
  - [ ] No machine translation at send.
- **Test plan:** unit (fallback path), integration (missing translation fixture).
- **Sources:** our design.
- **Baseline:** `[ ]` no language fallback.
- **Arabic and RTL:** The marker is translated; the notice body follows its own language.

### MKT-4804 A notice that was not sent

- **Parent / sub-features:** child of MKT-4800, children MKT-4804.1 (missed), MKT-4804.2 (remedy), MKT-4804.3 (limits)
- **What it does:** Handles the case where a notice never reached the publisher, so a deadline is not enforced against someone who never saw it.
- **Rules and edge cases:**
  - 1. A deadline notice counts as delivered when the console notice exists, whether or not the email arrived.
  - 2. If the console notice was created late, by more than a day, the deadline is extended by the same number of days.
  - 3. A publisher can state in an appeal that they did not see a notice, and the reviewer checks the console record (MKT-3303).
  - 4. Where the record shows no notice, the deadline is treated as not started and the correction request is reissued.
  - 5. The console shows the delivery time of each notice, so the record is checkable by the publisher too.
  - 6. No copy says the publisher is responsible for missed email.
  - 7. A test asserts a late console notice extends the deadline.
- **Data:** notice delivery times.
- **API and events:** none.
- **UI:** a delivery time per notice.
- **Repo placement:** publisher console, moderation.
- **Dependencies:** MKT-4800, MKT-3305.
- **Acceptance:**
  - [ ] Console notice is the delivery record.
  - [ ] Late notice extends the deadline.
  - [ ] Missing record reissues the request.
  - [ ] Delivery times visible to the publisher.
- **Test plan:** unit (deadline arithmetic), integration (late notice fixture).
- **Sources:** our design.
- **Baseline:** `[ ]` no missed notice handling.
- **Arabic and RTL:** Delivery times use locale formats.

### MKT-4805 What notices do not do

- **Parent / sub-features:** child of MKT-4800, children MKT-4805.1 (no pressure), MKT-4805.2 (wording), MKT-4805.3 (limits)
- **What it does:** Keeps notices factual, without urgency tactics or promises.
- **Rules and edge cases:**
  - 1. No notice uses urgency wording beyond the deadline date itself.
  - 2. No notice promises that fixing an issue leads to approval.
  - 3. No notice asks the publisher to reply to an email address, and every action happens in the console.
  - 4. No notice contains a tracking pixel, and no copy says delivery was confirmed by a read receipt.
  - 5. No notice offers an upgrade, a promotion or a paid option, since none exists.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no notice template contains a reply address or a tracking image.
- **Data:** notice templates.
- **API and events:** none.
- **UI:** all notices.
- **Repo placement:** strings, email.
- **Dependencies:** MKT-4800.
- **Acceptance:**
  - [ ] No urgency wording.
  - [ ] No approval promise.
  - [ ] No reply address.
  - [ ] No tracking pixel.
- **Test plan:** unit (template check), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no template rules.
- **Arabic and RTL:** Templates are written per language.
