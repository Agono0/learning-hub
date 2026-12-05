# 15.94 Encrypting an export

**Status:** reachable - `packages/db/src/backup.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `94339805` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the option to protect an export archive with a password, and how that sits next to the vault's own encryption. The export job is `05-export-and-archive.md` (XAR-001); the vault is folder 27; scheduled exports are `84-a-scheduled-export-of-everything.md` (SCX-001).

Read in the tree before writing:

- `packages/db/src/backup.ts` for the archive job boundary
- `packages/db/migrations/` for the migration placeholder

### XEN-001 An export can be password-protected, with the password shown once and never stored

- **Parent / sub-features:** XAR-001. Children XEN-001.1 (setting), XEN-001.2 (delivery).
- **What it does:** When starting an export, an owner can require a password; the archive is encrypted with it, shown once in the dialog, and the download is useless without it.
- **Rules and edge cases:**
  - 1. The owner types the password or accepts a generated one; the dialog shows it once with a copy button and warns it is not stored, because a stored password is no protection on the file it protects.
  - 2. The password never reaches the server in a stored form: the archive is encrypted with a key derived from it, the derivation salt lives on the export row, and the password itself is held only in the owner's session.
  - 3. The encryption is a stated, boring standard (AES-256 with a documented key derivation), not a homebrew scheme, because export files travel by mail and usb stick and must be openable in ten years.
  - 4. An encrypted export's download link still requires sign-in (XAR-001's family), because the password protects the file at rest, not the link.
  - 5. A wrong password on decrypt fails with a plain "wrong password or damaged file", never a hint, because hints are information.
  - 6. A scheduled export (SCX-001) can be encrypted only with a generated password the owner recorded at setup; the schedule never stores it either, and a run without the recorded password still completes encrypted with that same password.
  - 7. Encryption does not change retention: an encrypted archive is deleted on its retention date like any other (RET-001), because the password is not a reason to keep the file.
  - 8. An encrypted export cannot be browsed in the app before download; the app does not decrypt user archives, it only stores them.
  - 9. The export row records only that encryption is on and the salt, so a leaked database does not leak anything usable.
  - 10. Turning encryption on for an export that is already running is refused; encryption is chosen at start.
- **Data:** `export_jobs` gains `encryption jsonb` (`new`, migration placeholder 078): enabled, kdf name, salt.
- **API and events:** the export-start mutation takes the encryption flag; the job emits the same completed event with an encrypted flag.
- **UI:** an Encrypt this export checkbox on the start dialog, opening the password step; the exports list marks encrypted archives with a lock.
- **Repo placement:** archive writing near `packages/db/src/backup.ts` (`new` module); key derivation in a `packages/crypto` helper (`new`).
- **Dependencies:** XAR-001; SCX-001 for schedules; RET-001 for retention.
- **Acceptance:**
  - [ ] The password is shown once, never stored, and only salt and kdf sit on the row.
  - [ ] Decryption failures give no hints.
  - [ ] Retention treats encrypted archives like any other.
- **Test plan:** a round-trip decrypt test; a no-storage test scanning the database for the password; a retention-deletion test on an encrypted archive.
- **Sources:** our design; standard practice for encrypted archives.
- **Baseline:** [ ] verify the chosen kdf and format against the crypto module's existing primitives before writing the helper.
- **Arabic and RTL:** the password dialog renders in a monospace Latin font regardless of locale, with Arabic guidance text around it.

### XEN-002 Export encryption is separate from the vault's encryption and neither weakens the other

- **Parent / sub-features:** XEN-001.
- **What it does:** An export of vault content leaves the vault encrypted as the vault specifies; the export password is an additional wrapper, never a replacement for or a copy of the vault key.
- **Rules and edge cases:**
  - 1. Vault content inside an export stays vault-encrypted (folder 27's scheme), and the export wrapper sits around the whole archive, so two independent passwords protect the file.
  - 2. The export password is never derived from, related to, or checked against the vault key, because coupling the two would let one leak open the other.
  - 3. The export dialog says "vault pages stay locked inside this file" when the workspace has a vault, so the owner does not think the export password unlocked anything.
  - 4. A restore from an encrypted export asks for the export password first and restores vault content still locked, exactly as a restore from a plain export does (XAR-003's family).
  - 5. No admin or support path can bypass either password; a lost export password means a lost export, and the dialog says so at creation.
- **Data:** none new beyond XEN-001.
- **API and events:** none.
- **UI:** the vault note on the export dialog; nothing else.
- **Repo placement:** documentation and dialog copy (`new`).
- **Dependencies:** folder 27's encryption scheme; XAR-003 for restore.
- **Acceptance:**
  - [ ] Vault content exports locked and restores locked, with the wrapper independent.
  - [ ] The dialog states the no-bypass consequence at creation.
- **Test plan:** a vault-export-restore test; a copy-presence test.
- **Sources:** our design; folder 27 owns the vault scheme.
- **Baseline:** [ ] verify folder 27's export stance is as stated here; if the vault forbids export of locked content, drop rule 1's wrapper layering and record the refusal instead.
- **Arabic and RTL:** the vault note is a full Arabic sentence, not an icon alone.
