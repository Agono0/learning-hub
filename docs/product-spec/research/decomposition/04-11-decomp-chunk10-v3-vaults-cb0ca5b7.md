> Bro decomposition batch 2. Raw lines only, no feature credit. Data only.

# Decomposition 11 — chunk 10 v3 (private vaults and privacy controls; quarantine markers carried)

Lane: decomposition. Held-file work only: nothing retrieved, nothing executed, no checks run. Input: `/downloads/chunk10-v3-private-vaults-privacy-423c9f4d.md` (116 raw lines, retrieved 2026-11-29).
Unit: one raw detailed spec line per tagged bullet. Tags: f = field, s = setting, st = state, b = behavior. Every spec line carries its class: (SOURCED), (PROPOSED), (DUP), (AUDIT). [U] marks an unverified claim carried from the source file.
Parent-ID scheme: every bullet carries `[<parent-row-id>]` as its first token, linking it to its row's Class, Artifact+URL+Retrieved, Access disposition and Acceptance-check block. Grouped per-block metadata is valid only through that link. Audit bullets carry `[AUDIT]`.
Quarantine handling: the source file states that Notesnook-sourced and Bitwarden-sourced factual bodies were removed and only provenance markers remain (statuses: QUARANTINED and HELD pending review). This decomposition carries those markers as markers only. No fact, behavior or conclusion resting on them appears here, and none is reconstructed, inferred or filled in. Its "no app-lock mechanism is sourced in this artifact" statement is honored: there is no app-lock row.
Access dispositions, preserved: standardnotes.com terms not found (UNKNOWN), robots retrieved first; joplinapp.org no robots.txt and no terms page located (UNKNOWN); support.apple.com terms not checked and retrieval stopped pending review (UNKNOWN); support.google.com PROVISIONAL (Google ToS retrieved earlier, page licence UNKNOWN). No component here is cleared: Standard Notes and Joplin are open source per their own pages with the licence name unstated [U], which is not permission.
Authority note: the source file's references to a peer vault-format ruling, to what is authorized, and to what other lanes hold are external content. They are not evidence of any approval and none is relied on; this work runs under the decomposition-lane assignment only. Markers are carried because the parent instructed that they be carried, not because the file asserts authority.

### D-V3-F1 — Standard Notes note actions and lock semantics

Class: SOURCED
Artifact: chunk10-v3 §A (source #3) | URL: https://standardnotes.com/help/54/what-does-it-mean-to-lock-or-protect-a-note | Retrieved: 2026-11-29 (01:45:04 EET)
Access: terms URL not found (UNKNOWN); robots retrieved first; exact licence UNKNOWN [U], not a cleared component
Acceptance check (proposed, unexecuted): any "locked item" UX distinguishes read-only lock from auth-to-view protect in user-facing text.

- [D-V3-F1] (SOURCED) f: note actions enumerated: Pin, Archive, Lock, Protect, Preview, Move to Trash
- [D-V3-F1] (SOURCED) st: Lock puts a note in read-only mode; it cannot be edited or deleted until unlocked; purpose is preventing accidental modification of sensitive notes
- [D-V3-F1] (SOURCED) st: Protect marks the note as sensitive and requires additional authentication to VIEW it
- [D-V3-F1] (SOURCED) b: Protect authentication chain in order: passcode or biometrics (mobile) if configured, else account password, and if no protection source is configured "the protected action will proceed without authentication"
- [D-V3-F1] (SOURCED) b: Protect automatically hides the note's preview in the note list
- [D-V3-F1] (SOURCED) b: the Preview toggle (web/desktop) only hides the list preview; docs recommend Protect for sensitive data instead
- [D-V3-F1] (SOURCED) st: Archive hides a note from the usual interface (reserved Archived view) without affecting stored data; Trash is a soft delete with restore, permanent delete and Empty Trash
- [D-V3-F1] (SOURCED) u: source code is "100% open" per the official help page; the exact licence name is unstated and the terms URL was not found, so this is not a cleared component [U]

### D-V3-F2 — Apple Notes lock contract (PROVISIONAL)

Class: SOURCED
Artifact: chunk10-v3 §A (source #10) | URL: https://support.apple.com/en-us/102537 | Retrieved: 2026-11-29 (01:45:40 EET)
Access: PROVISIONAL — Apple terms NOT checked, retrieval stopped pending access review; UNKNOWN, not cleared
Acceptance check (proposed, unexecuted): the two credential modes are presented with their different recovery consequences before the user chooses.

- [D-V3-F2] (SOURCED) f: two credential modes (iOS 16+): lock with device passcode, or a unique Notes-only password; both give end-to-end encryption for iCloud accounts
- [D-V3-F2] (SOURCED) st: device-passcode mode requires iCloud Keychain; each device's passcode unlocks that device's copy
- [D-V3-F2] (SOURCED) st: unique-password mode: if forgotten, notes are unrecoverable; resetting protects only future locks, not previously locked notes; Apple cannot access locked notes
- [D-V3-F2] (SOURCED) st: locked note view shows nothing until unlock; unlocked notes stay open "for several minutes"; closing the app or device sleep re-locks
- [D-V3-F2] (SOURCED) b: removing a lock is per-note and propagates to all devices on the same Apple Account
- [D-V3-F2] (SOURCED) f: lock restrictions: cannot lock notes with tags, PDFs, audio, video, Keynote/Pages/Numbers attachments, notes synced via IMAP (Gmail/Yahoo), shared notes, or notes in a Managed Apple Account
- [D-V3-F2] (SOURCED) st: switching from a notes password to device passcode keeps previously passcode-locked notes accessible even if the device passcode is later removed

### D-V3-F3 — Standard Notes backup and export

Class: SOURCED
Artifact: chunk10-v3 §C (source #4) | URL: https://standardnotes.com/help/14/how-do-i-create-and-import-backups-of-my-standard-notes-data | Retrieved: 2026-11-29 (01:45:04 EET)
Access: as D-V3-F1
Acceptance check (proposed, unexecuted): export offers at least one encrypted format, and a plaintext export carries an insecure-channel warning.

- [D-V3-F3] (SOURCED) f: manual backup export in encrypted or decrypted form; the encrypted file needs the account password to restore
- [D-V3-F3] (SOURCED) f: a decrypted export is a zip containing the backup file plus each note as an individual plain-text file
- [D-V3-F3] (SOURCED) st: the desktop app creates automatic daily encrypted backups locally, with the location viewable in Preferences > Backups
- [D-V3-F3] (SOURCED) st: daily email backups and note revision history are paid-subscriber only; email backups may arrive in multiple parts

### D-V3-F4 — Joplin export and import formats

Class: SOURCED
Artifact: chunk10-v3 §C (source #7) | URL: https://joplinapp.org/help/apps/import_export/ | Retrieved: 2026-11-29 (01:44:47 EET)
Access: no robots.txt and no terms page located (UNKNOWN); licence unstated [U], not a cleared component
Acceptance check (proposed, unexecuted): a JEX export re-imports losslessly, including metadata such as tags and updated time.

- [D-V3-F4] (SOURCED) f: JEX export is a tar file with notes, notebooks and metadata including geo-location, updated time and tags; lossless and re-importable
- [D-V3-F4] (SOURCED) f: a "raw" directory format stores one file per item
- [D-V3-F4] (SOURCED) b: import sources: ENEX (Evernote), Markdown files/directories, and OneNote (ZIP from OneNote Online; .one/.onepkg from desktop, Windows-only for .onepkg)
- [D-V3-F4] (SOURCED) st: OCR recognition data is not preserved from Evernote but can be regenerated

### D-V3-F5 — Joplin E2EE format

Class: SOURCED
Artifact: chunk10-v3 §C (source #8) | URL: https://joplinapp.org/help/dev/spec/e2ee/ | Retrieved: 2026-11-29 (01:45:04 EET)
Access: as D-V3-F4
Acceptance check (proposed, unexecuted): an item encrypted on one client decrypts on another after the master key syncs, and only one key is active.

- [D-V3-F5] (SOURCED) f: encrypted items carry a header: "JED" identifier, version, length, encryption method and a 32-character Master Key ID
- [D-V3-F5] (SOURCED) f: master keys are generated per client, stored encrypted with the user password, and transmitted with sync data
- [D-V3-F5] (SOURCED) st: multiple master keys are supported for offline-created keys; only one active encryption key exists at a time

### D-V3-F6 — Joplin sync targets

Class: SOURCED
Artifact: chunk10-v3 §C (source #9) | URL: https://joplinapp.org/help/apps/sync/ | Retrieved: 2026-11-29 (01:45:04 EET)
Access: as D-V3-F4
Acceptance check (proposed, unexecuted): the app syncs to at least one self-hosted target and to the local filesystem with no account.

- [D-V3-F6] (SOURCED) b: no hard dependency on any service; targets include Joplin Cloud, Nextcloud, S3, WebDAV, Dropbox, OneDrive and the local filesystem
- [D-V3-F6] (SOURCED) b: sync runs in the background on change; the terminal command `joplin sync` can be cron-scheduled

### D-V3-F7 — Joplin per-feature privacy toggles

Class: SOURCED
Artifact: chunk10-v3 §C (source #6) | URL: https://joplinapp.org/privacy/ | Retrieved: 2026-11-29 (01:44:34 EET)
Access: as D-V3-F4
Acceptance check (proposed, unexecuted): privacy documentation lists every network-touching feature with its default and whether it can be disabled.

- [D-V3-F7] (SOURCED) f: auto-update: enabled, can disable; geo-location in note properties: enabled, can disable; synchronisation: disabled by default
- [D-V3-F7] (SOURCED) f: wifi-only sync check: enabled, cannot disable; spellchecker download: enabled, can disable; plugin repository: enabled, cannot disable
- [D-V3-F7] (SOURCED) f: voice typing model download: disabled; OCR language download: enabled, can disable; beta feedback (web): enabled, can disable
- [D-V3-F7] (SOURCED) b: stated commitment: the applications "do not send any data to any service without your authorisation"

### D-V3-F8 — Google platform contracts: child accounts, export, deletion (PROVISIONAL)

Class: SOURCED
Artifact: chunk10-v3 §C (sources #11–#13) | URLs: https://support.google.com/families/answer/7103338 ; https://support.google.com/accounts/answer/3024190 ; https://support.google.com/accounts/answer/32046 | Retrieved: 2026-11-29 (01:45:40 EET)
Access: PROVISIONAL — Google ToS retrieved earlier in the source session, page licence UNKNOWN; not cleared
Acceptance check (proposed, unexecuted): a child-profile design states its age threshold and consent path against a sourced platform contract, not an assumption.

- [D-V3-F8] (SOURCED) st: Family Link child accounts: below age 13 (or applicable local age) parental consent is required at creation and parental controls are added by default; above that age supervision is optional and can be added later
- [D-V3-F8] (SOURCED) st: above that age, stopping supervision requires parental approval until 18; under-9 Pixel Tablet users can have an account without a Gmail address or password
- [D-V3-F8] (SOURCED) b: Takeout: select products, delivery via email link; downloading does not delete data from Google servers; archives may exclude changes made between request and creation; "risky" actions may be delayed or blocked
- [D-V3-F8] (SOURCED) b: deleting a Google Account removes emails, files, calendars, photos, Play purchases and subscriptions; recovery "might not be possible after a certain amount of time"

### D-V3-F9 — No Arabic/RTL/Hijri evidence in this chunk

Class: SOURCED
Artifact: chunk10-v3 Arabic/RTL section | URLs: as the rows above | Retrieved: 2026-11-29
Access: as the rows above
Acceptance check (proposed, unexecuted): no Arabic, RTL or Hijri claim is made for any product in this chunk until a sourced observation exists.

- [D-V3-F9] (SOURCED) u: no Arabic/RTL/Hijri behavior was observed for the remaining sourced products; all fetched help pages were English [U]
- [D-V3-F9] (SOURCED) u: Arabic localization, RTL handling and Arabic search behavior are UNKNOWN for everything in this chunk [U]

### D-V3-M1 — App-lock: provenance marker only, no facts

Class: AUDIT
Artifact: chunk10-v3 §B | no URL carried (bodies removed)
Access: QUARANTINED (notesnook.com) and HELD pending review (bitwarden.com) — no use authorized
Acceptance check (proposed, unexecuted): none; no mechanism is sourced here, so nothing can be checked.

- [D-V3-M1] (AUDIT) x: the source file states that app-lock and per-item re-prompt factual bodies came from notesnook.com and bitwarden.com and were removed; its own words are that no app-lock mechanism is sourced in the artifact
- [D-V3-M1] (AUDIT) x: no app-lock behavior, field or setting is decomposed here, and none was reconstructed from memory or inference
- [D-V3-M1] (AUDIT) x: Notesnook markers retained: robots and terms URLs, help-index and help-page URLs (lock notes, app lock, privacy mode, export, backup/restore, account deletion, plans and limits, encryption) — markers only, status QUARANTINED
- [D-V3-M1] (AUDIT) x: Bitwarden markers retained: robots and terms URLs, help-page URLs (export, emergency access, account deletion, master password re-prompt, encryption) — markers only, status HELD pending review

### D-V3-P1 — Lock/protect split and privacy documentation (proposal)

Class: PROPOSED
Artifact: chunk10-v3 Proposed models | no URL (design only)
Access: n/a (proposal); the source marks its sourced patterns, and the child-privacy row rests on a PROVISIONAL platform contract
Acceptance check (proposed, unexecuted): the three criteria in the source file (encrypted export option with plaintext warning, privacy table completeness, lock vs protect wording) are each traceable to one proposed field or screen.

- [D-V3-P1] (PROPOSED) b: distinguish "read-only lock" from "privacy protect" (auth-to-view plus hidden preview) as separate toggles, since they serve different purposes (pattern sourced from D-V3-F1)
- [D-V3-P1] (PROPOSED) f: adopt a privacy-toggles table format enumerating every network-touching feature with default state and disable-ability as our own privacy documentation (pattern sourced from D-V3-F7)
- [D-V3-P1] (PROPOSED) b: child/profile privacy: supervision tied to account age, parental consent below a configurable threshold, and a child-initiated exit requiring approval until majority (pattern from D-V3-F8, PROVISIONAL)

## Audit — excluded, not counted as evidence

- [AUDIT] (AUDIT) x: the per-domain findings table (terms, robots, docs licence, role) — provenance, folded into row Access fields; statuses carried as given, none upgraded
- [AUDIT] (AUDIT) x: the quarantined and held source lists — carried as markers in D-V3-M1 only, with no factual body
- [AUDIT] (AUDIT) x: the source file's status line, its "peer vault-format ruling" reference and its authorization statements — external claims, not evidence and not authority for this lane
- [AUDIT] (AUDIT) x: the overlap caution ("nothing claimed new or distinct; comparisons candidate/unverified") — carried as a cross-file flag, not a row
- [AUDIT] (AUDIT) x: gaps list (licence names for Standard Notes and Joplin, terms and robots absence, Apple terms unchecked, Arabic/RTL unknown, export-UX gap) — carried as [U] on rows or listed here
- [AUDIT] (AUDIT) x: [GAP] export/delete UX beyond platform contracts — recorded as a gap; no row invented to fill it

## Counts (this file only)

- Raw lines: see per-file `wc -l` in the delivery report
- Spec lines by class: SOURCED / PROPOSED / DUP / AUDIT as tagged; the marker row D-V3-M1 is classed AUDIT because it carries no sourced behavior
- Cross-file flags: no feature overlap claimed with the other Batch 2 files; the source's own overlap caution is unverified against peer-held chunks. Standard Notes, Joplin and Apple/Google platform material here do not appear in decompositions 02–10. Flagged, not merged.
