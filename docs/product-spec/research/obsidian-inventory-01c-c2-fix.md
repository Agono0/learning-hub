# Chunk 1 correction - C2 only (supersedes C2 in chunk-01b)

Replace the testable-detail bullet and the two tests of entry 1.6 in chunk-01-links.md with exactly this. Nothing else in chunk 1b changes.

- **Testable detail** [V]: The page states that, for a file opened from outside the vault, image embeds and links to other local files resolve relative to that file's folder. [U] It does not state that no other lookup path is consulted, and it does not state that a bare file name finds a target in a subfolder.
- [ ] An image file sitting next to the loose file resolves from a bare name (`![[a.png]]`).
- [ ] A target in a subfolder is reached with an explicit relative path (`![[img/a.png]]`); whether a bare name would also find it is unstated.
- [ ] When a target exists both beside the loose file and inside the vault, which one wins is defined before implementation (open question).
