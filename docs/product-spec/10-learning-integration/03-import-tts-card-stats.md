# 10.3 Anki package import, text to speech and per-card stats

Written as acceptance criteria for us to test. Nothing here is a claim about how another product behaves. Research input: `../research/gap8-learning-mechanics-detail.md` (docs only, nothing tested, revlog numeric mappings unconfirmed). Baseline checked at commit 37105ab: `[x]` exists, `[~]` partial, `[ ]` not built.

## Baseline

- `packages/core/src/anki-import/`, `anki-export.ts`, `anki.ts` and `anki-connect/` exist. Read them before changing anything. Whether they keep due dates and intervals is not verified here, see IMP-004.
- `packages/core/src/audio` and `audio.ts` exist. `sentence-mining.ts` and `media.ts` exist.
- `fsrs.ts` holds the scheduler. Review history lives in the database review tables.

## Import of an Anki package (.apkg)

- **IMP-001** Import always takes a backup first and refuses to start if the backup fails.
  - [ ] Backup uses `backupAll` and the file path is shown to the user.
  - [ ] A test confirms a failed backup aborts the import before any write.
- **IMP-002** Import shows a preview before writing: note count, card count, note types, deck names, media count and size, duplicates found.
- **IMP-003** Merge versus replace is an explicit user choice with a default of merge. The behavior of existing Anki versions for the same choice is version-scoped, so we test ours and do not assume theirs.
  - [ ] Duplicate detection rule is stated (same note type and same first field, after normalization from ARB-001).
  - [ ] Update-existing is a separate option from add-new.
- **IMP-004** Queue enrollment and due-state preservation are separate options.
  - [ ] Enroll only: imported cards enter the new queue as new cards.
  - [ ] Preserve: due dates, intervals, ease or stability and lapse counts carry over.
  - [ ] A test imports a fixture with known due state and asserts each field.
  - [ ] When preserving, the conversion from SM-2 style state to FSRS state is documented, labeled an approximation, and the user sees "scheduling approximated".
- **IMP-005** Media import checks type and size, renames on collision and rewrites references in card fields. Missing media is reported, not silently dropped.
- **IMP-006** Cloze, image occlusion and conditional template fields import as far as our card types support them. Unsupported constructs import as plain text with a visible marker and a count in the report.
- **IMP-007** Review history import is optional. If imported, it is stored as events, never merged into the live scheduler state without the option in IMP-004.
- **IMP-008** Import runs in a transaction per deck. A failure rolls back that deck and the report names it.
- **IMP-009** Add-ons and scripts in a package are ignored and listed as ignored.
- **IMP-010** Large packages stream and show progress. Size and entry limits protect against decompression bombs. `[unverified]` numeric limits.
- **IMP-011** Re-importing the same package is idempotent under the merge option.
- **IMP-012** Export back to .apkg is a separate item. `anki-export.ts` exists, so first write down what it preserves.

## Text to speech and audio on cards

- **TTS-001** A deck or note type can set a speech language and voice for front and back separately.
- **TTS-002** Speech engine choice: platform voices first, optional provider voices second. Provider voices send card text off the device, so the user sees that before turning them on.
- **TTS-003** Generated audio can be cached as media with a hash of text, voice and engine. Changing the text invalidates the cache.
- **TTS-004** Arabic voices: test that vowelled and unvowelled text both read acceptably, and that mixed Arabic and Latin text switches voice. Mark engine support unknown until tested.
- **TTS-005** Autoplay on card show and on answer show are separate settings. Replay shortcut exists.
- **TTS-006** Audio never blocks the review flow if it fails. The card shows a small error state and carries on.
- **TTS-007** Recorded audio (user microphone) follows PRM-061 for the permission prompt.

## Per-card statistics (our design proposal)

- **CST-001** Per-card statistics derive from one review log. This is our design proposal, not a description of another product.
  - [ ] Each review is an event with card id, time, grade, duration, scheduler state before and after, and source (review, preview, import).
  - [ ] Totals, lapse counts, average time and retention are computed from the events, never stored separately, so they cannot drift.
- **CST-002** Card info view shows first review, last review, due date, interval, stability, difficulty, reviews, lapses, average and total time.
- **CST-003** A card history list shows the last N reviews with grade and interval change.
- **CST-004** Leeches are flagged from lapse count with a threshold per deck, using the existing `leechCandidates`.
  - [x] `leechCandidates` exists in `fsrs.ts`.
  - [ ] A per-deck threshold setting and an action (suspend, tag, notify).
- **CST-005** Heatmap and forecast use the same events.
  - [x] `forecastNext30Days` exists.
  - [ ] Heatmap day boundaries use CAL-004.
- **CST-006** Time spent is capped per review at a limit (for example 60 seconds) when computing averages, so a card left open does not skew results. `[unverified]` right cap.
- **CST-007** Do not copy numeric revlog type codes from any other product until confirmed from the source section. Our own event `source` field is an enum we define.
- **CST-008** Per-card stats export with the data export, as CSV.
