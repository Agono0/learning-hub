> ORIGINAL IDEAS (proposals, separate count).

# Original idea lane, chunk 21: audio content operations

- Lane: original ideas (brainstorming) for an Arabic-first study system, kept separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build or to acquire any recording.
- Every entry is labeled **original idea**.
- Dedup basis: this file is checked only against the idea files in this lane that I hold (chunks 1 to 18 and 22). No claim is made about overlap with any other workstream or product.
- Every entry carries a "Rights and limits" line covering licensing, voice and child privacy, export and withdrawal, and offline attribution.
- Claims are cited with a full URL or marked UNCERTAIN.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

---

## OI-AU1 (original idea) A rights and consent record per clip, enforced at publish

**Problem.** Audio is the easiest content to copy and the hardest to attribute. A clip may come from a podcast, a teacher's phone recording, a volunteer reader, or a learner. Once it is in a deck, nobody knows who agreed to what, and a shared deck redistributes a person's voice without a record of consent. Text licensing tools do not fit, because a voice identifies a person in a way a sentence usually does not.

**Proposed behavior.**

- Every clip carries a rights record: source, license or permission reference, speaker release state, permitted uses (private study, class use, public sharing), expiry, and a takedown contact.
- Publishing a clip is blocked unless the record shows the permitted use being requested. The block names the missing field rather than saying "not allowed".
- A speaker's release is separate from the content license, because a permissive content license does not grant use of a person's voice.
- A clip that fails the check can still be used privately, with a visible "private only" state, so teachers are not blocked from their own recordings.
- Every change to the record is logged with who changed it and when, so a later dispute has evidence.

**Data.**

- `audio_rights(clip_id, source, license_ref, speaker_release_state, allowed_uses[], expires_at, takedown_contact)`.
- `rights_change(clip_id, field, old_value, new_value, actor, ts)`.

**UI.**

- A rights panel on the clip with four plain questions and a publish gate.
- A deck-level list of clips that are private-only, so a teacher sees what cannot be shared.

**API.**

- `GET /audio/{id}/rights` and `PATCH /audio/{id}/rights`.
- `POST /decks/{id}/publish-check` returning blocked clips and the missing field per clip.

**Risks and unresolved choices.**

- Rights records are self-declared, and an app can only enforce what it is told. A teacher who marks a podcast clip as "own recording" defeats the gate.
- The change log holds personal data about who decided what. Retention and access to that log need a rule.
- Expiry on a clip can strand a class mid-term. The product needs a renewal path that does not require re-recording.

**Rights and limits.**

- Licensing: the record describes terms; it does not clear them. Only the rights holder can grant use, and this file asserts none.
- Voice and child privacy: a child's voice needs a stricter rule than an adult's, and this file does not define it (OPEN). A release from a minor requires a guardian decision the app cannot make.
- Export and withdrawal: a withdrawn clip can be removed from the app's copies, but not from a file a learner already exported. That limit must be stated at export time.
- Offline attribution: a downloaded clip must carry its attribution and license text on the device, because it will be played without a network.

**Grounding.**

- None cited. Rights records are a data model, not a legal determination.

---

## OI-AU2 (original idea) Sentence boundaries as first-class objects, so clips can be re-cut without re-recording

**Problem.** Audio is usually stored as whole files. When a teacher wants to replay one sentence, or trim a clip for a listening item, the app either re-encodes a guess at the boundary or stores a second copy. Both drift: the transcript changes, the trim points go stale, and the same audio exists in three versions with no record of which is current.

**Proposed behavior.**

- A recording is stored once, and sentence boundaries are stored as time ranges with a version, linked to transcript segments.
- Trimming for a card stores a range reference, not a new file, so the source stays the single copy and a re-cut updates every card that uses it.
- When the transcript is corrected, affected ranges are marked for review rather than silently shifted.
- A clip can have several boundary sets (one per transcript version), and cards record which set they were built against.
- Export of a card with a range produces a cut file plus the range metadata, so the recipient can see what was cut.

**Data.**

- `recording(id, source, duration, rights_ref, checksum)`.
- `boundary_set(recording_id, version, segments[{start_ms, end_ms, text}], reviewed_by)`.
- `clip_ref(card_id, recording_id, boundary_version, segment_index)`.

**UI.**

- A waveform with draggable sentence boundaries and a transcript side by side.
- A "re-cut from source" action on any card that uses a range.

**API.**

- `GET /recordings/{id}/boundaries?version=` and `POST /recordings/{id}/boundaries`.
- `POST /cards/{id}/recut`.

**Risks and unresolved choices.**

- Boundary edits can shift a card's audio without the card author noticing. A change log per card is needed, not only per recording.
- Re-cuts multiply references; a recording with fifty cuts is hard to reason about when the source is withdrawn.
- Transcript corrections and boundary versions can disagree. One must be declared authoritative.

**Rights and limits.**

- Licensing: cutting a clip is a derivative use; the rights record must say whether trimming is permitted, and the publish check reads that field.
- Voice and child privacy: a re-cut can isolate a single word from a child's recording, which may be more identifying than the whole clip. Re-cuts inherit the strictest rule of the source.
- Export and withdrawal: exported cuts cannot be recalled. Withdrawal marks the source and blocks further cuts, and says so.
- Offline attribution: the cut file carries the source attribution and license reference in its metadata.

**Grounding.**

- None cited. Boundary data is a storage design, not a claim about audio analysis accuracy.

---

## OI-AU3 (original idea) A voice registry that separates recorded, synthesized and learner voices

**Problem.** Study audio mixes three kinds of voice: a recorded human, a synthesized voice, and a learner's own recording. Learners cannot tell which is which, and teachers cannot tell which clips will need re-recording when a voice is withdrawn. A synthesized voice also raises a disclosure question: a learner should know they are imitating a machine.

**Proposed behavior.**

- Every voice has a profile: kind (recorded, synthesized, learner), speaker or engine id, language variety, and rights reference.
- Clips display a small voice badge, and a card can require a human voice for tasks where pronunciation is the point.
- A synthesized voice profile records the engine and version, so a regeneration after an engine update is traceable.
- Withdrawing a voice lists every clip and deck that uses it before the withdrawal is confirmed.
- Learner recordings are never used as reference audio for other learners without an explicit, separate consent.

**Data.**

- `voice(id, kind, display_name, variety, rights_ref, engine, engine_version)`.
- `voice_usage(voice_id, clip_ids[], deck_ids[])`.

**UI.**

- A voice badge on clips and a filter in the library.
- A withdrawal impact screen listing affected decks and cards.

**API.**

- `GET /voices` and `GET /voices/{id}/usage`.
- `POST /voices/{id}/withdraw` returning the impact list.

**Risks and unresolved choices.**

- Withdrawing a voice can break many cards at once. The impact list must be accurate, and it depends on complete usage tracking.
- Synthesized voice quality for Arabic varies by engine and variety; a learner may imitate an unnatural pronunciation.
- An engine update can change output for the same text, so a regenerated clip is not the same asset even with the same profile.

**Rights and limits.**

- Licensing: synthesized voice output may carry terms from the engine provider, separate from the content license. Both must be recorded.
- Voice and child privacy: a learner's voice profile is personal data, and a child's is stricter (OPEN). Reference audio built from learners needs consent that names the reuse.
- Export and withdrawal: a withdrawn voice cannot be recalled from exported decks; the app removes its own copies and blocks new exports.
- Offline attribution: the badge and the engine disclosure must be stored with the clip, not fetched at play time.

**Grounding.**

- None cited. Disclosure of synthetic audio is a product policy choice, not a sourced requirement.

---

## OI-AU4 (original idea) A quality gate that rejects audio instead of shipping it

**Problem.** Audio quality problems are invisible until a learner meets them: a clipped peak, a loud room, a level so low the learner turns the volume to maximum, a recording that is actually silent. Fixing them after publication means re-recording and re-cutting, and learners in between get a bad experience they blame on the app.

**Proposed behavior.**

- Every upload passes a gate: peak level, loudness, noise floor, silence detection, and duration sanity, with thresholds per content type (word, sentence, passage).
- A failing clip is rejected with the specific measurement and a suggested fix (re-record, normalize, trim), not a generic error.
- A passing clip records its measurements, so a later complaint can be checked against the numbers.
- Batch upload shows a summary before anything is published, and the teacher can fix or exclude individual clips.
- Loudness is normalized at playback, not baked into the file, so the source stays untouched.

**Data.**

- `audio_check(clip_id, peak_db, loudness_lufs, noise_floor_db, silence_ratio, verdict, checked_at)`.
- `quality_policy(content_type, thresholds_json)`.

**UI.**

- A batch screen with per-clip measurements and a fix action.
- A playback normalization toggle.

**API.**

- `POST /audio/check` with the file reference returning measurements and verdict.
- `GET /audio/{id}/checks`.

**Risks and unresolved choices.**

- Thresholds will reject acceptable recordings and accept bad ones. They need calibration against real material, which this file does not have.
- Noise reduction can change a voice in ways a speaker did not consent to, so the gate must suggest rather than transform.
- A gate that blocks a teacher's only recording is worse than a bad clip. There needs to be an override with a recorded reason.

**Rights and limits.**

- Licensing: normalization and trimming are modifications; the rights record must permit them, and the gate result is attached to the modified version.
- Voice and child privacy: noise reduction can alter a voice in ways a speaker did not agree to. The gate should suggest, not silently transform.
- Export and withdrawal: exported audio is normalized at playback, so the exported file is not identical to what the learner heard; that difference should be stated.
- Offline attribution: measurements and attribution travel with the clip.

**Grounding.**

- None cited. The thresholds are engineering defaults that need calibration on real recordings (UNCERTAIN).

---

## OI-AU5 (original idea) Delivery that knows what it is allowed to cache

**Problem.** Audio is streamed, cached and downloaded by default, and each of those is a different use. A clip licensed for streaming may not be licensed for offline storage. A takedown that removes the stream does nothing about the copy on a thousand phones. Learners also have data limits, so the app caches aggressively, which makes the problem worse.

**Proposed behavior.**

- The rights record states which delivery modes are allowed: stream, cache, download for offline, and include in an export.
- The player respects that per clip, and shows why a download is unavailable instead of failing silently.
- A takedown marks the clip and the app purges its own caches at the next launch, while telling the learner what was removed and why.
- Downloaded clips carry an expiry derived from the license, and the app re-checks on launch rather than at play time.
- A learner can see and clear all cached audio, with the size and the source of each item.

**Data.**

- `delivery_policy(clip_id, stream, cache, offline, export_allowed, cache_expiry_days)`.
- `cache_entry(device_id, clip_id, bytes, cached_at, expires_at, purged_at)`.

**UI.**

- A download button that explains its own state, and a storage page listing cached audio by source.
- A removal notice after a takedown purge.

**API.**

- `GET /audio/{id}/delivery-policy` and `POST /devices/{id}/cache/purge`.
- `POST /takedowns/{id}/purge-caches`.

**Risks and unresolved choices.**

- A cache purge can fail while offline, and the app cannot prove a device removed anything.
- Expiry checks depend on the app being launched; a device kept offline keeps playing.
- Learners will be annoyed by disappearing downloads, and the reason must be shown, not implied.

**Rights and limits.**

- Licensing: caching is a reproduction; the policy must be explicit per clip and must default to the most restrictive mode when unknown.
- Voice and child privacy: cached children's voices on shared devices need a cleanup rule, and this file does not define it (OPEN).
- Export and withdrawal: an exported file cannot be purged. The export action must state that plainly before it runs.
- Offline attribution: a cached clip shows its attribution and license from local data, with a "checked at" date so a learner can see how current it is.

**Grounding.**

- None cited. Delivery modes are a licensing question for the rights holder, not a technical preference.
