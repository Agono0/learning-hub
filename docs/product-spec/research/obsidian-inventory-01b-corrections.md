# Chunk 1 corrections - qualification supplement (Area 1)

Replaces three passages in chunk-01-links.md. Nothing else in chunk 1 changes. Same provenance tags: [V] source-stated, [I] inference, [U] unknown. Checkboxes remain proposed tests.

## C1. Entry 1.5, unresolved links: drop the storage claim

Replace the second bullet of 1.5 with:

- **Testable detail** [V]: The graph's "Existing files only" toggle exists because links may point at files that are not in the vault, so unresolved targets can appear as graph nodes. [I] The docs do not say whether an unresolved link is persisted as a record, re-derived from text on load, or indexed at all; treat persistence and indexing as open design questions, not as documented behavior.

Replace the third test of 1.5 with:

- [ ] Opening an unresolved link creates the target at the linked path (documented). Whether the unresolved state survives a restart is an open question to settle before implementing an index.

## C2. Entry 1.6, files outside the vault: do not claim exclusive resolution

Replace the testable-detail bullet of 1.6 with:

- **Testable detail** [V]: The page states that, for a file opened from outside the vault, image embeds and links to other local files resolve relative to that file's folder. [U] It does not state that no other lookup path is consulted (vault root, a name index, sibling folders), so this should not be read as "resolves only against that folder".

Replace the two tests of 1.6 with:

- [ ] A loose file next to `img/a.png` resolves `![[a.png]]` (documented case).
- [ ] When a target exists both beside the loose file and inside the vault, which one wins is defined and written down before implementation (open question).

## C3. Entry 1.8, block references: scope the interop claim

Replace the dated/interop bullet of 1.8 with:

- **Dated / interop claim** [V]: The docs say block references are specific to Obsidian and not part of standard Markdown, and that links containing them "won't work outside of Obsidian". [I] That is Obsidian's own statement of its format, not a survey of third-party renderers, so do not generalize it to "no other tool can read them". Treat portability as a known risk with unmeasured scope.

Replace the fourth test of 1.8 with:

- [ ] Exporting to plain Markdown keeps the visible link text and warns rather than silently dropping an anchor it cannot express.

## Standing correction rule for later chunks

- A help page describing one code path does not establish that it is the only path. Write "documented to" and list the alternative as unknown.
- A format being non-standard does not establish universal incompatibility; attribute the claim to the source's own scope.
- A UI affordance implies a concept exists, not how it is stored. Keep storage, indexing and persistence as separate, explicitly marked inferences.
