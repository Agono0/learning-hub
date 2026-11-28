# Chunk 2 corrections - provenance and inference labels (Area 3)

Applies to chunk-02-canvas.md. Splice by entry; nothing else changes.

## P1. Fetch timestamp (measured, not estimated)

Replace the header sentence "Sources fetched 2026-11-29 (Africa/Cairo): the Canvas help page and the JSON Canvas 1.0 specification" with:

- Sources fetched 2026-11-29 (Africa/Cairo), measured from the fetch tool's own timing output: https://help.obsidian.md/Plugins/Canvas at 00:40:34, https://jsoncanvas.org/spec/1.0/ at 00:41:29.

Correction note: the earlier header said 00:44, which was an estimate and was after the file was actually written. Measured times only from here on.

## P2. Group membership is geometric: inference, not source statement

Replace the data-model bullet of 5.1 with:

- **Data model hint (proposal)** [I]: the spec gives a group only a rectangle and an optional label, with no child list, so membership has to be computed from geometry. The help page states only that dragging cards into a group's area adds them and that moving the group moves the cards inside it [V]; the exact containment rule (center, full overlap, any overlap) is not stated [U].

Replace the second test of 5.1 with:

- [ ] Membership rule is chosen and documented (for example center-inside) before implementation, then a card dragged half into a group lands in or out according to that rule.

## P3. Z-order on save: inference

Replace the second test of 1.3 with:

- [ ] After selecting a card and saving, reopening shows it on top (the help page states selection moves a card to the front [V]; that this is persisted as array order is an inference [I] to verify against a real file).

## P4. Folder drop has no stated dedup rule

Replace the first test of 2.6 with:

- [ ] Dropping a folder adds its files as cards; whether files already on the canvas are skipped or duplicated is unstated [U], so define the rule before implementing.

## P5. Privacy mode scope: proposal only

Replace the data-model bullet of 7.2 with:

- **Data model hint (proposal)** [I]: the help page says privacy mode hides all the text on the canvas [V]. Whether that includes text inside web page cards and file cards is not stated [U]; if it is meant as a sharing safeguard, it must cover every text source, which is a design decision, not a documented behavior.

## Standing rule

Later chunks state fetch times from measured output and label every storage, persistence, dedup and rendering-scope claim that the source does not state as [I] or [U], including in the test lines where an assumption is baked in.
