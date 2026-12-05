# 07.29 Design marketplace: reviews and ratings

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts`, `packages/core/src/plugin.ts` and `packages/core/src/design-tokens/index.ts`. Everything below is our design unless a Sources line says otherwise.

### MKT-2800 Who can review an item

- **Parent / sub-features:** child of MKT-300, children MKT-2800.1 (eligibility), MKT-2800.2 (one per person), MKT-2800.3 (limits)
- **What it does:** Limits reviews to people who actually installed and used the item, so a listing's feedback comes from use rather than from a campaign.
- **Rules and edge cases:**
  - 1. Only a user who has had the item installed for at least 24 hours can review it.
  - 2. One review per person per item, editable for 30 days and then locked.
  - 3. A review requires the item to be installed at the time of writing; uninstalling later does not remove the review.
  - 4. A publisher cannot review their own item, and the control is absent rather than disabled with a reason.
  - 5. A person who reviewed an item and later becomes its publisher has the review hidden with a note, not deleted.
  - 6. Reviews from an account removed from the workspace stay visible without the person's name.
  - 7. A test asserts the review path checks installation state on write, not only on display.
- **Data:** review record with install evidence timestamp.
- **API and events:** review created, edited.
- **UI:** a review form shown only when eligible.
- **Repo placement:** marketplace reviews.
- **Dependencies:** MKT-300, MKT-200.
- **Acceptance:**
  - [ ] 24 hour install requirement.
  - [ ] One review per person, locked after 30 days.
  - [ ] Publisher cannot review their own item.
  - [ ] Install state checked on write.
- **Test plan:** unit (eligibility checks), integration (install, wait, review), permission test (publisher self review).
- **Sources:** our design.
- **Baseline:** `[ ]` no reviews.
- **Arabic and RTL:** Review text keeps its own direction; labels translated.

### MKT-2801 What a review can say

- **Parent / sub-features:** child of MKT-2800, children MKT-2801.1 (fields), MKT-2801.2 (prohibited), MKT-2801.3 (limits)
- **What it does:** Sets a small review shape that is useful to the next user and easy to moderate, without a free for all comment box.
- **Rules and edge cases:**
  - 1. A review has a rating from 1 to 5, one required line of up to 120 characters on what worked, and one optional line of up to 120 on what did not.
  - 2. No free form long text, no images and no links.
  - 3. Prohibited content is checked before publishing: personal attacks, other people's names, contact details and competitor promotion.
  - 4. A review that fails the check is returned to the writer with the sentence named, not silently dropped.
  - 5. Ratings are whole numbers only, with no half stars and no separate scores for sub aspects.
  - 6. A review must not claim a health, safety or performance effect; that check uses the same prohibited terms list as listings (MKT-2602).
  - 7. The review form shows both lines as separate fields, so a complaint is not buried in praise or the reverse.
- **Data:** rating, worked line, did not work line.
- **API and events:** none.
- **UI:** a short review form.
- **Repo placement:** marketplace reviews.
- **Dependencies:** MKT-2800, MKT-2602.
- **Acceptance:**
  - [ ] Rating plus two short lines.
  - [ ] No long text, images or links.
  - [ ] Prohibited check with the sentence named.
  - [ ] Whole number ratings only.
- **Test plan:** unit (content checks), UI (form fields), copy review of the return message.
- **Sources:** our design.
- **Baseline:** `[ ]` no review shape.
- **Arabic and RTL:** Field labels and guidance translated; user lines follow their own direction.

### MKT-2802 How ratings are shown

- **Parent / sub-features:** child of MKT-2800, children MKT-2802.1 (average), MKT-2802.2 (counts), MKT-2802.3 (limits)
- **What it does:** Shows an average with its count and distribution, so a 5.0 from three people does not look like a 5.0 from three hundred.
- **Rules and edge cases:**
  - 1. The listing shows the average to one decimal place, the number of reviews, and a distribution of 1 to 5 counts.
  - 2. An item with fewer than 3 reviews shows the reviews but no average, with a line saying there are too few to average.
  - 3. The average is a plain mean, with no weighting by recency, review length or reviewer history.
  - 4. A review hidden for a policy breach is excluded from the average, and the count line says how many reviews are not shown.
  - 5. Ratings never affect search ranking (MKT-2201 rules apply).
  - 6. An item with no reviews shows no rating area at all rather than an empty shell.
  - 7. The distribution bars are labelled with counts, not only heights, so they are readable without colour.
- **Data:** average, count, distribution.
- **API and events:** none.
- **UI:** a rating summary with distribution.
- **Repo placement:** listing page.
- **Dependencies:** MKT-2800, MKT-2801.
- **Acceptance:**
  - [ ] Average with count and distribution.
  - [ ] No average under 3 reviews.
  - [ ] Plain mean, no weighting.
  - [ ] Hidden reviews stated in the count line.
- **Test plan:** unit (average and threshold), UI (distribution readability), review (no ranking link).
- **Sources:** our design.
- **Baseline:** `[ ]` no ratings.
- **Arabic and RTL:** Numbers and bars mirror; counts use locale digits.

### MKT-2803 Publisher replies to reviews

- **Parent / sub-features:** child of MKT-2800, children MKT-2803.1 (reply), MKT-2803.2 (limits), MKT-2803.3 (moderation)
- **What it does:** Lets a publisher answer a review once, in public, without the exchange turning into an argument.
- **Rules and edge cases:**
  - 1. A publisher can reply once per review, up to 240 characters, and the reply is shown under the review.
  - 2. The reviewer cannot reply to the reply; there is no thread.
  - 3. A publisher cannot edit a reply after posting, and can only ask the marketplace team to remove it.
  - 4. Replies pass the same prohibited content check as reviews.
  - 5. A reply never changes the rating and never hides the review.
  - 6. If the review is later hidden for a policy breach, its reply is hidden with it.
  - 7. The publisher sees reviews in full but never the reviewer's identity beyond a display name.
- **Data:** reply per review.
- **API and events:** none.
- **UI:** a reply box in the publisher console and the reply under the review.
- **Repo placement:** marketplace reviews, publisher console.
- **Dependencies:** MKT-2801, MKT-2103.
- **Acceptance:**
  - [ ] One reply per review, 240 characters.
  - [ ] No thread.
  - [ ] Same content check.
  - [ ] Never changes the rating.
- **Test plan:** unit (single reply), integration (hide review and check the reply), permission test (reviewer identity).
- **Sources:** our design.
- **Baseline:** `[ ]` no replies.
- **Arabic and RTL:** Reply text follows its own direction; labels translated.

### MKT-2804 Reviews that should come down

- **Parent / sub-features:** child of MKT-2800, children MKT-2804.1 (report), MKT-2804.2 (outcome), MKT-2804.3 (limits)
- **What it does:** Gives a route to report a review that breaks the rules, with a stated outcome and no route to remove a review just for being negative.
- **Rules and edge cases:**
  - 1. Anyone can report a review through the item report path with a review reason (MKT-2101), so there is one process.
  - 2. Reasons are: personal attack, private information, spam, or not about the item.
  - 3. A negative review that stays within the rules is never removed, and the publisher is told this plainly once when they report one.
  - 4. A hidden review shows a placeholder to readers saying a review was removed for a policy reason, with no detail.
  - 5. The reviewer is told their review was hidden and which rule it broke, once.
  - 6. A publisher who repeatedly reports rule abiding negative reviews gets a note in their standing record (MKT-200).
  - 7. A test asserts there is no path that hides a review without a stated reason code.
- **Data:** report and outcome per review.
- **API and events:** none.
- **UI:** a report action on each review, a placeholder for hidden reviews.
- **Repo placement:** marketplace reviews, moderation queue.
- **Dependencies:** MKT-2801, MKT-2101.
- **Acceptance:**
  - [ ] Four report reasons.
  - [ ] Negative reviews never removed for being negative.
  - [ ] Reviewer told which rule.
  - [ ] No hide without a reason code.
- **Test plan:** integration (report each reason), review (no reasonless hide path), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no review reporting.
- **Arabic and RTL:** Placeholder and notice text translated; no detail about the content.

### MKT-2805 Reviews and installed items changing

- **Parent / sub-features:** child of MKT-2800, children MKT-2805.1 (version), MKT-2805.2 (old reviews), MKT-2805.3 (limits)
- **What it does:** Marks which version a review was written about, so an item that was fixed does not carry its old problems as if they were current.
- **Rules and edge cases:**
  - 1. Every review records the item version installed at the time of writing.
  - 2. The listing shows reviews for the current version first, with older version reviews behind a single toggle that names the versions.
  - 3. The average is computed over all visible reviews, and the summary says how many are from older versions.
  - 4. A review is never deleted because a version is withdrawn.
  - 5. When an item's major version changes, the listing shows the older reviews under a heading naming the previous major.
  - 6. A reviewer can update their review once within 30 days of a new version being installed, without waiting for the edit window to reopen.
  - 7. Version labels are exact version numbers, never words like latest or old.
- **Data:** version per review.
- **API and events:** none.
- **UI:** a version toggle in the review list.
- **Repo placement:** marketplace reviews.
- **Dependencies:** MKT-2801, MKT-2000.
- **Acceptance:**
  - [ ] Version recorded per review.
  - [ ] Current version reviews shown first.
  - [ ] Older version count stated.
  - [ ] Exact version labels.
- **Test plan:** integration (publish a new version and check grouping), unit (average with mixed versions).
- **Sources:** our design.
- **Baseline:** `[ ]` no version tracking.
- **Arabic and RTL:** Version numbers are ASCII; the toggle and headings are translated.

### MKT-2806 What ratings do not decide

- **Parent / sub-features:** child of MKT-2800, children MKT-2806.1 (no ranking), MKT-2806.2 (no curation), MKT-2806.3 (review)
- **What it does:** States that ratings do not change ranking, do not remove an item and do not settle a support dispute, so nobody reads them as more than feedback.
- **Rules and edge cases:**
  - 1. Ratings are not an input to search ranking (MKT-2201 rule 1 lists the four factors and ratings are not among them).
  - 2. A low rating never withdraws an item or pauses installs; only the review and claim processes do that.
  - 3. A rating never affects a support report outcome.
  - 4. No copy calls a highly rated item recommended, verified or best.
  - 5. The listing states once, next to the rating summary, that ratings are feedback from installed users.
  - 6. The wording is checked against the prohibited claims list used in this folder.
  - 7. A test asserts the ranking code reads no rating field.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line under the rating summary.
- **Repo placement:** listing page, strings file.
- **Dependencies:** MKT-2802, MKT-2201.
- **Acceptance:**
  - [ ] Not a ranking input, asserted by test.
  - [ ] Never withdraws an item.
  - [ ] No recommended wording.
  - [ ] Statement appears once.
- **Test plan:** unit (ranking input test), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated with the same limits; no endorsement is implied in translation.
