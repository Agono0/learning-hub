> BOOKKEEPING: 10 synthetic checks, unexecuted, zero credit, not ideas.

# Review and planning artifact: proposed acceptance checks (not executed)

- Artifact type: review and planning. This file carries **zero new-feature credit** and is excluded from the original-idea total.
- Every check below is **PROPOSED and UNEXECUTED**. Nothing here was run. No test environment was created, no content was acquired, no account, install, purchase or repository change was made.
- These checks are text for review. They confer no implementation authority, no disclosure authority, and no authority to collect or use any content.
- Dedup basis: the ten ideas chosen below come only from the idea files I hold in this lane (chunks 1 to 18, 21, 22). No claim is made about overlap with other workstreams.
- Selection rule: I picked ideas that are central (a foundation others depend on), testable without acquiring content, and cheap to verify early. This is my selection, not a priority decided by anyone else.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

## How to read a check

Each check has: the idea it tests, what it verifies, preconditions using only synthetic or already-owned fixtures, steps, the observable that decides pass or fail, the evidence to capture, and the conditions that would count as failure. A check that cannot run without licensed content is marked and not included.

---

## AC-01 (proposed, unexecuted) Vocalization density is a display projection

- **Target:** OI-T1, chunk 1.
- **Verifies:** that changing mark density never mutates stored text, and that a density change is recorded per attempt.
- **Preconditions:** one synthetic card with a fully vocalized sentence of five words, and a second copy with no marks. No third-party text.
- **Steps:** render at full, core and none; record the stored text hash before and after each render; submit one attempt at each density.
- **Pass observable:** stored text hash is identical across all renders; each attempt row carries its density; the "core" render removes at least one mark and keeps at least one.
- **Evidence:** the three rendered outputs, the hash before and after, the three attempt rows.
- **Fails if:** any render changes stored text, an attempt lacks a density, or "core" equals "full" or "none" for this fixture.

## AC-02 (proposed, unexecuted) The normalization ladder reports the rung it used

- **Target:** OI-M1, chunk 2.
- **Verifies:** that each rung is a distinct, recorded decision, and that folding never silently equals "exact".
- **Preconditions:** a fixture set of six answer pairs covering exact, tashkeel difference, tatweel, alef variant, ta marbuta, and a digit difference. All synthetic.
- **Steps:** grade each pair; read the returned rung and folded characters.
- **Pass observable:** each pair returns the expected rung; the exact pair returns R0; the alef pair returns R3 and names the folded character.
- **Evidence:** the six results with rung, verdict and folded list.
- **Fails if:** any pair maps to a rung other than expected, or a folded pair reports R0.

## AC-03 (proposed, unexecuted) Joining drill data matches the Unicode file

- **Target:** OI-T3, chunk 1.
- **Verifies:** that the letter property table the drill uses agrees with the pinned Unicode data for a sample of letters.
- **Preconditions:** a pinned copy of the Unicode joining data file already held for reference, and ten sample letters including alef.
- **Steps:** compare the app's table to the file for those ten code points; render one drill item for alef and one for a dual-joining letter.
- **Pass observable:** all ten properties match; the alef item shows no forward connection; the dual-joining item shows both.
- **Evidence:** the comparison table and two rendered items.
- **Fails if:** any property differs, or the alef item implies a forward connection.

## AC-04 (proposed, unexecuted) Conjugation grid attributes errors to an axis

- **Target:** OI-P1, chunk 4.
- **Verifies:** that a wrong answer is attributed to form, weakness handling or ending, and that unverified generated forms are never graded.
- **Preconditions:** one synthetic sound verb, one hollow verb, one defective verb, each with a small hand-checked paradigm. No machine-only forms.
- **Steps:** submit one wrong form, one wrong weakness handling, one wrong ending; then submit against a cell marked unverified.
- **Pass observable:** each of the first three returns the expected axis; the unverified cell returns a "not gradeable" state rather than a verdict.
- **Evidence:** four results with the axis attribution and the gradeable flag.
- **Fails if:** any attribution is missing or wrong, or an unverified form produces a pass or fail verdict.

## AC-05 (proposed, unexecuted) A Hijri-anchored deadline stores a window

- **Target:** OI-C1, chunk 3.
- **Verifies:** that a Hijri-named deadline is stored with an earliest and latest date and the method that produced them.
- **Preconditions:** a profile with one method selected, and one target label. No external calendar service.
- **Steps:** create a goal anchored to the label; read back the stored object; change the method and read again.
- **Pass observable:** the object has a window with start and end, a method id, and a confirmed flag false; changing the method changes the window and keeps the old value in the change log.
- **Evidence:** the two stored objects and the change log entries.
- **Fails if:** the date is stored as a single point, the method is absent, or a method change overwrites without a log entry.

## AC-06 (proposed, unexecuted) Wall-clock schedules survive a DST transition

- **Target:** OI-C5, chunk 3.
- **Verifies:** that a wall time in a timezone with DST resolves correctly, and that a nonexistent time is flagged rather than silently shifted.
- **Preconditions:** a test timezone with a known transition, a schedule at 00:30 on the transition date, and a schedule at 21:00 on a normal date. Synthetic settings only.
- **Steps:** resolve occurrences for the transition week; inspect the flags.
- **Pass observable:** the 00:30 occurrence is flagged nonexistent and moved to the next valid time; the 21:00 occurrence is unflagged and unchanged in wall time; both report their tzid.
- **Evidence:** the occurrence list with flags and the resolved instants.
- **Fails if:** a nonexistent time is returned without a flag, or a wall time shifts on a normal date.

## AC-07 (proposed, unexecuted) The capability probe records what it actually found

- **Target:** OI-D4, chunk 7.
- **Verifies:** that the probe reports isolate support, font feature application and input composition, and that a fallback is selected when a capability is missing.
- **Preconditions:** two runtimes if available, one expected to support isolates and one not; otherwise one runtime with a forced fallback. Synthetic strings only.
- **Steps:** run the probe; read the report; force the isolate capability to false and re-run.
- **Pass observable:** the report lists each capability with a boolean; the forced run selects the documented fallback and the diagnostics page shows it.
- **Evidence:** the two reports and the diagnostics screenshot.
- **Fails if:** a capability is absent from the report, or a missing capability leaves no fallback.

## AC-08 (proposed, unexecuted) Large marks do not clip or overlap

- **Target:** OI-X2, chunk 12.
- **Verifies:** that increasing mark scale keeps marks inside the line box and separated from the line above.
- **Preconditions:** three worst-case samples (shadda plus vowel, a mark on a narrow letter, stacked marks) in a font that passed the font test. Synthetic strings.
- **Steps:** render each sample at default and at maximum mark scale; capture images; measure line height against the font metrics.
- **Pass observable:** no mark touches or crosses the line boundary in either render; the line height grows with the scale; the marks remain attached to the correct base.
- **Evidence:** the images at both scales and the measured line heights.
- **Fails if:** any mark clips, overlaps the neighboring line, or attaches to the wrong base.

## AC-09 (proposed, unexecuted) An audio clip without a speaker release cannot be published

- **Target:** OI-AU1, chunk 21.
- **Verifies:** that the publish gate blocks on a missing rights field and names it, and that the clip remains usable privately.
- **Preconditions:** one synthetic clip created for the test, a rights record with the release field empty, and a private deck. No third-party audio.
- **Steps:** attempt to publish to a class; read the block reason; use the clip in a private deck.
- **Pass observable:** publish is blocked and the reason names the missing field; the private deck plays the clip and shows the private-only state.
- **Evidence:** the block message, the publish-check response, and the private deck state.
- **Fails if:** publish succeeds, the reason is generic, or the private path is blocked as well.

## AC-10 (proposed, unexecuted) A recall states what it cannot reach

- **Target:** OI-OC4, chunk 22.
- **Verifies:** that a recall disables an item on a reconnecting device and that the notice distinguishes removed copies from exported files.
- **Preconditions:** a test package built from synthetic items, one device with the package open, and one exported file kept aside. No licensed content.
- **Steps:** issue a recall for one item; reconnect the device; read the notice; open the exported file.
- **Pass observable:** the item is disabled on the device and the review history is preserved under a placeholder; the notice says the exported file is out of reach; the exported file still contains the item.
- **Evidence:** the device state, the notice text, and the exported file listing.
- **Fails if:** the item stays usable, history is destroyed, or the notice claims the export was reached.

---

## What this pass does not do

- It does not run, automate, or schedule any check. There is no harness, no fixture data beyond synthetic examples, and no environment.
- It does not select a release gate or a priority. A check that fails says nothing about whether a feature should ship; that is a product decision.
- It does not touch rights. Every check is written to use synthetic fixtures, and the two audio and package checks say so explicitly, because using real recordings or licensed text would need decisions named in the rights tables.
- It does not extend any idea. Each check tests behavior already described in the target entry and adds no feature.
