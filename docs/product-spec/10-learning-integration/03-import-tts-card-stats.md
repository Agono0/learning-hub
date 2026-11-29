# 10.3 Anki package import, text to speech and per-card stats

This file is an index. The bullets that used to live here are now full-template entries in the files below, with the same ids and no renumbering. Research input stays `../research/gap8-learning-mechanics-detail.md` (docs only, nothing tested, revlog numeric mappings unconfirmed). Baseline at commit 37105ab: `[x]` exists, `[~]` partial, `[ ]` not built.

- Anki package import, IMP-001 to IMP-012: `13-anki-import.md`. The importer modules exist (`packages/core/src/anki-import/`, `anki.ts`, `anki-export.ts`, `anki-connect/`); what they preserve is not verified, and IMP-004 and IMP-012 are where that gets pinned by a fixture.
- Text to speech and audio on cards, TTS-001 to TTS-007, and per-card statistics, CST-001 to CST-008: `14-tts-and-card-stats.md`. `packages/core/src/audio` and `audio.ts` exist, `fsrs.ts` holds the scheduler and `leechCandidates` / `forecastNext30Days` already exist there.

Nothing in this file is a claim about how another product behaves. Every entry states what we test.
