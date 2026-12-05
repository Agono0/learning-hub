> ORIGINAL IDEAS (proposals, separate count).

# Original idea lane, chunk 22: offline class packaging

- Lane: original ideas (brainstorming) for an Arabic-first study system, kept separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build or to distribute any content.
- Every entry is labeled **original idea**.
- Dedup basis: checked only against the idea files in this lane that I hold (chunks 1 to 18 and 21). No claim is made about overlap with any other workstream.
- Every entry carries a "Rights and limits" line covering licensing, voice and child privacy, export and withdrawal, and offline attribution.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

---

## OI-OC1 (original idea) A signed package with a scope, an expiry and a device count

**Problem.** Teachers want to hand a class its material for a week of unreliable connectivity. The practical options today are "share the deck file", which has no limits and no recall, or "use the app online", which fails in the classroom. A package with no scope is a leak; a package with no expiry is a permanent copy.

**Proposed behavior.**

- A package declares its scope: class id, deck ids, permitted devices, an expiry date, and the rights decisions it was built under.
- The package is signed by the app's server, and the client refuses to open one whose signature or scope does not match the enrolled class.
- Expiry is enforced on the device and checked again on reconnect, so a package does not silently outlive the class.
- The manifest lists every item with its license and attribution, so a package is auditable without the network.
- A package can be built to exclude items whose rights do not permit offline distribution, and the build report names what was left out and why.

**Data.**

- `package(id, class_id, deck_ids[], device_limit, expires_at, built_by, signature)`.
- `package_manifest(package_id, items[{item_id, license_ref, attribution, included, exclusion_reason}])`.

**UI.**

- A build screen with the scope fields and a preview of included and excluded items.
- A device list showing how many devices have opened the package.

**API.**

- `POST /packages` to build and `GET /packages/{id}/manifest`.
- `POST /packages/{id}/open` with device attestation.

**Risks and unresolved choices.**

- Signing depends on key management, and a leaked key makes every package untrusted or forgeable.
- Device attestation is weak on many platforms, so the device count is a deterrent, not a control.
- Expiry relies on the device clock. A learner who changes the clock keeps the package, which the notice should admit.

**Rights and limits.**

- Licensing: the package is a distribution, and each included item must permit it. The build refuses on unknown, and the report says which items and which fields blocked them.
- Voice and child privacy: a package containing children's voices is a copy of a minor's recording on a family device. The build should require an explicit decision, and this file does not define the rule (OPEN).
- Export and withdrawal: a signed package can expire but cannot be recalled once opened offline. The build screen must say so before it runs.
- Offline attribution: the manifest carries attribution and license text for every item, and the app displays it without a network.

**Grounding.**

- None cited. Package signing and scoping are engineering mechanics; the distribution right belongs to the rights holder.

---

## OI-OC2 (original idea) Assembly that reads rights per item, not per deck

**Problem.** A class deck is rarely one license. A teacher's own cards, a shared bank item, a public-domain text, and a licensed audio clip sit together. A packaging tool that asks one question ("can I share this deck?") will either block everything or ship something it should not.

**Proposed behavior.**

- Assembly walks every item and evaluates its rights record against the requested mode (offline class use), producing three lists: included, included with conditions, and excluded.
- Conditional items carry their condition into the manifest ("attribution required", "class use only, not for export"), and the client displays the condition on the card.
- The teacher can replace excluded items from the bank before building, and the build report records the replacement.
- A deck owner can save a packaging profile, so the same class does not need the same decisions each term.
- The report is stored with the package, so a later dispute can be checked against what was decided at build time.

**Data.**

- `packaging_profile(deck_id, mode, default_decisions_json, owner)`.
- `build_report(package_id, included[], conditional[], excluded[], replacements[])`.

**UI.**

- A three-column review before build, with a replace action on excluded items.
- A saved profile selector.

**API.**

- `POST /packages/preview` returning the three lists without building.
- `POST /packages/{id}/build` with the confirmed decisions.

**Risks and unresolved choices.**

- The per-item evaluation is only as good as the rights records, and those are self-declared.
- Conditions such as "class use only" are hard to enforce once the content is on a device.
- Replacement suggestions may be worse pedagogically than the excluded item, and the teacher must see the tradeoff.

**Rights and limits.**

- Licensing: the evaluation is a reading of recorded terms, not a legal clearance. Unknown terms go to excluded, never to included.
- Voice and child privacy: an item containing a child's voice is flagged separately from the license decision, because consent is a different question from copyright.
- Export and withdrawal: conditions that say "not for export" must be enforced on the device, including when a learner tries to share a card out of the app.
- Offline attribution: conditions and attribution are part of the item payload, not a side file that can be lost.

**Grounding.**

- None cited. The per-item evaluation depends entirely on the rights records in OI-AU1 and OI-K1.

---

## OI-OC3 (original idea) Attribution that works with no network

**Problem.** Offline packages are used precisely where the network is absent. If attribution is fetched from a server, it will not appear, and the package will be used without credit. That is both a licensing problem and a fairness problem for the people who made the content.

**Proposed behavior.**

- Every item in a package carries its attribution text and license reference in the payload, with the date it was recorded.
- The app shows an attribution screen for the package that works offline, listing sources by item count and by license.
- A "checked at" date is displayed, so a learner or teacher can see that the attribution is from the build date and may have changed.
- If the device later reconnects, the app compares the package's attribution to the current record and flags differences rather than silently updating.
- An attribution export produces a plain text file for a class handout, with no network needed.

**Data.**

- `package_attribution(package_id, entries[{source, license, attribution_text, recorded_at}])`.
- `attribution_drift(package_id, entries_changed[], checked_at)`.

**UI.**

- An attribution page reachable from the package home screen, and a one-tap export.
- A drift notice after reconnect.

**API.**

- `GET /packages/{id}/attribution` served from local data when offline.
- `POST /packages/{id}/attribution/export`.

**Risks and unresolved choices.**

- Attribution text can be stale at build time, and the "checked at" date is the only honest signal.
- Drift detection needs a reconnect, so a package can be used for months with outdated credit.
- A license may require a specific credit format that the app cannot generate from its records.

**Rights and limits.**

- Licensing: attribution text must match what the license requires, and the app cannot invent a credit line. Where the requirement is unknown, the package says so.
- Voice and child privacy: attribution of a child's voice should use the name the guardian approved, or no name, and this file does not define that choice (OPEN).
- Export and withdrawal: an exported attribution file cannot be recalled, which is acceptable because it contains credit, not content.
- Offline attribution: this entry exists to make attribution work offline; the "checked at" date is the honest limit.

**Grounding.**

- None cited. Attribution requirements come from the license record, which is OI-K1's problem.

---

## OI-OC4 (original idea) Recall and expiry that state what they cannot reach

**Problem.** Rights change: a clip is withdrawn, a license expires, a class ends. A package on a device is out of reach. Products usually either pretend recall works or do nothing. Both leave the operator exposed and the teacher confused.

**Proposed behavior.**

- Each package has an expiry and a recall channel. On reconnect, the client checks a recall list and disables affected items, showing the learner why.
- The recall notice distinguishes "removed from this device" from "cannot be removed from copies already exported".
- A teacher can see which devices have acknowledged a recall and which have not, so the gap is visible rather than assumed.
- Items disabled by recall keep their review history under a placeholder, so scheduling is not destroyed.
- A package that expires while a class is still running can be extended by the owner, with the extension recorded.

**Data.**

- `recall(id, package_id, item_ids[], reason, issued_at, acknowledged_devices[], unacknowledged_devices[])`.
- `package_extension(package_id, extended_to, extended_by, ts)`.

**UI.**

- A teacher recall dashboard with acknowledgement counts.
- A learner notice on the affected card, with the reason in one line.

**API.**

- `POST /packages/{id}/recalls` and `POST /devices/{id}/recall-ack`.
- `POST /packages/{id}/extend`.

**Risks and unresolved choices.**

- Recall cannot reach an exported file, and the notice must not imply otherwise.
- Placeholder items can look like normal cards and confuse learners unless the state is visually distinct.
- Extension can become the default, which turns a time-limited package into a permanent one.

**Rights and limits.**

- Licensing: recall is a compliance tool, not a guarantee. The app cannot reach an exported file, and saying otherwise would be false.
- Voice and child privacy: a recalled child recording may persist on a family device. The notice should tell the guardian what to delete, without pretending the app can do it.
- Export and withdrawal: the export action is the point of no return, and the UI must say so before it happens.
- Offline attribution: recalled items keep their attribution record even when the content is disabled, so the record of what was used survives.

**Grounding.**

- None cited. Recall limits are a property of distributed files, not a policy choice.

---

## OI-OC5 (original idea) A shared classroom device mode with minimal identity

**Problem.** A classroom may have ten tablets for thirty students. Each device gets used by several children, and the app's normal model, one account per device, either mixes their data or requires thirty logins. Mixing children's data on a shared device is a privacy problem and a learning problem, because the scheduler cannot tell who is answering.

**Proposed behavior.**

- A device can host several local profiles with a display name and a picture only, no email, no phone, no password. A class code links the profiles to the class.
- Each profile's data is separated locally, and the teacher can see per-profile progress on the device or after sync.
- A profile can be deleted from the device by the teacher, with a confirmation that states what is removed and what remains on the server.
- A session ends with a "hand the device over" screen that clears the previous learner's visible state without deleting their data.
- The device reports its profile count to the class, so a teacher can see which devices are overloaded.

**Data.**

- `device_profile(device_id, profile_id, display_name, avatar, class_id, created_at)`.
- `profile_deletion(profile_id, requested_by, scope, ts)`.

**UI.**

- A profile picker at launch, and a hand-over screen between sessions.
- A teacher page listing devices and their profiles.

**API.**

- `POST /devices/{id}/profiles` and `DELETE /devices/{id}/profiles/{profile_id}`.
- `GET /classes/{id}/devices`.

**Risks and unresolved choices.**

- Deleting a local profile may leave server copies, and the confirmation must be precise about both.
- Shared devices leak data between profiles if the hand-over screen is skipped or the app crashes.
- A teacher's access to per-profile progress on a shared device is child data access and needs a rule.

**Rights and limits.**

- Licensing: none specific to this entry; content on the device follows the package rules in OI-OC1.
- Voice and child privacy: local profiles for children are personal data even without an email. Data minimization, retention and deletion need a rule, and this file does not set it (OPEN). A guardian's ability to see and delete a child's local profile is unresolved.
- Export and withdrawal: deleting a profile must state whether the server copy is deleted too, and what a teacher's export already contains.
- Offline attribution: content attribution stays on the device with the package, independent of which profile is active.

**Grounding.**

- None cited. Child-data rules are jurisdictional and OPEN.
