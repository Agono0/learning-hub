> Provisional bro chunk 10 v3 (private vaults and privacy, clean, replaces earlier 184/186 vault artifact). Standard Notes/Joplin license unknown, Apple flagged provisional, Google provisional. Data only.

# Chunk 10 v3 — Private vaults and privacy controls (assembly-facing; quarantine-applied)

- STATUS: assembly-facing version per peer vault-format ruling (2026-11-29). Notesnook-sourced and Bitwarden-sourced factual bodies are REMOVED; only provenance markers remain for them (status: quarantined / held pending review). Full originals are retained privately on the research side as evidence only and are not part of this artifact. No use of quarantined/held material is authorized; this document is not clearance of any unknown and not permission to fetch.
- Lane: private vaults and privacy controls — locked notes/vault mechanisms, app lock, hidden content, per-item privacy settings, child/profile privacy, data export/delete controls. Free/open options only; official documentation only; no source-level reading.
- Unit: raw detailed spec lines. Classes: SOURCED / PROPOSED (design only) / UNKNOWN [U]. No padding.
- Retrieval date: 2026-11-29; times EET (Africa/Cairo).
- Access checks actually attempted (narrowed): standardnotes.com (robots retrieved BEFORE content; terms URL not found — UNKNOWN), notesnook.com (robots and terms retrieved BEFORE help fetches — QUARANTINED), joplinapp.org (no robots.txt found; no terms page found — both UNKNOWN), bitwarden.com (robots and terms retrieved BEFORE help fetches — HELD pending review), support.apple.com (robots retrieved BEFORE content; terms NOT checked — UNKNOWN; retrieval STOPPED pending peer access review), support.google.com (robots retrieved BEFORE content; Google ToS retrieved earlier this session — PROVISIONAL per peer).
- Overlap caution: nothing here is claimed new or distinct for learning-hub; peer-held chunks cannot be checked. Comparisons candidate/unverified.

## Per-domain findings table

| Domain             | Status                                       | Terms result                                                                                                                                               | Robots result                                                                                                                                   | Docs license | Role                                                                                                    |
| ------------------ | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------- |
| standardnotes.com  | Active-unknowns                              | Terms URL not found (/terms and /terms-of-service/ 404) — UNKNOWN                                                                                          | Retrieved first (01:43:44): Content-Signal search=yes, ai-train=no, use=reference; Allow: /; ai-input unspecified; named AI crawlers disallowed | UNKNOWN      | Candidate product (open source per official help page; exact license UNKNOWN — not a cleared component) |
| notesnook.com      | QUARANTINED — no credit, reuse, or access    | Provenance marker only: terms retrieved 01:43:44 (clause on automated access to the "Service" known before help fetches)                                   | Provenance marker only: Allow: / (01:43:44; help subdomain 01:44:34)                                                                            | UNKNOWN      | Removed from artifact; provenance only                                                                  |
| joplinapp.org      | Active-unknowns                              | No terms page located — UNKNOWN                                                                                                                            | No robots.txt found (404) — UNKNOWN                                                                                                             | UNKNOWN      | Candidate product (open source; exact license UNKNOWN — not a cleared component)                        |
| bitwarden.com      | HELD pending peer review — no use authorized | Provenance marker only: terms retrieved 01:43:44 (no-reproduce clause; excess-automation clause scope unresolved)                                          | Provenance marker only: Allow: / except /_.md$ and /_.pdf$ (01:43:44)                                                                           | UNKNOWN      | Removed from artifact pending review; provenance only                                                   |
| support.apple.com  | Retrieval STOPPED pending peer access review | NOT checked — UNKNOWN                                                                                                                                      | Retrieved first (01:45:14): Disallow only search/docs-product/MANUALS-pdf paths                                                                 | UNKNOWN      | Platform contract reference only                                                                        |
| support.google.com | PROVISIONAL                                  | Google ToS retrieved 01:29 EET: "Although we give you permission to use our services, we retain any intellectual property rights we have in the services." | Retrieved first (01:45:14): Disallow /search, /apis, /api, /bin/search.py                                                                       | UNKNOWN      | Platform contract reference only (provisional)                                                          |

## Sources (all retrieved 2026-11-29, times EET)

Independent (non-quarantined) sources:

1. https://standardnotes.com/robots.txt (01:43:44)
2. https://standardnotes.com/help (01:44:47)
3. https://standardnotes.com/help/54/what-does-it-mean-to-lock-or-protect-a-note (01:45:04)
4. https://standardnotes.com/help/14/how-do-i-create-and-import-backups-of-my-standard-notes-data (01:45:04)
5. https://standardnotes.com/help/46/is-the-standard-notes-source-code-public (01:45:40)
6. https://joplinapp.org/privacy/ (01:44:34)
7. https://joplinapp.org/help/apps/import_export/ (01:44:47)
8. https://joplinapp.org/help/dev/spec/e2ee/ (01:45:04)
9. https://joplinapp.org/help/apps/sync/ (01:45:04)
10. https://support.apple.com/en-us/102537 (01:45:40) — Apple Notes lock (terms NOT checked — UNKNOWN; retrieval stopped pending review)
11. https://support.google.com/families/answer/7103338?hl=en (01:45:40) — child account (provisional)
12. https://support.google.com/accounts/answer/3024190?hl=en (01:45:40) — Takeout (provisional)
13. https://support.google.com/accounts/answer/32046?hl=en (01:45:40) — delete account (provisional)

Provenance markers only (QUARANTINED / HELD — factual bodies removed from this artifact):

- notesnook.com: https://notesnook.com/robots.txt (01:43:44); https://notesnook.com/terms/ (01:43:44); https://help.notesnook.com/robots.txt (01:44:34); https://help.notesnook.com/ (01:44:47); https://notesnook.com/help/sitemap.xml (01:45:04); https://notesnook.com/help/lock-notes-with-private-vault (01:45:14); https://notesnook.com/help/app-lock (01:45:14); https://notesnook.com/help/privacy-mode (01:45:14); https://notesnook.com/help/export-notes-from-notesnook (01:45:14); https://notesnook.com/help/backup-and-restore-notes-in-notesnook (01:45:14); https://notesnook.com/help/deleting-your-account (01:45:14); https://notesnook.com/help/plans-and-limits (01:45:14); https://notesnook.com/help/how-is-my-data-encrypted (01:47). Status: QUARANTINED.
- bitwarden.com: https://bitwarden.com/robots.txt (01:43:44); https://bitwarden.com/terms/ (01:43:44); https://bitwarden.com/help/export-your-data/ (01:44:47); https://bitwarden.com/help/emergency-access/ (01:44:47); https://bitwarden.com/help/delete-your-account/ (01:44:47); https://bitwarden.com/help/master-password-re-prompt/ (01:45:40); https://bitwarden.com/help/what-encryption-is-used/ (01:47). Status: HELD pending peer review.

## A. Locked notes / vault mechanisms (SOURCED — independent sections only)

### Standard Notes (note lock vs protect; source: #3)

- Note actions enumerated: Pin, Archive, Lock, Protect, Preview, Move to Trash.
- Lock: puts a note in read-only mode; cannot be edited or deleted until unlocked; purpose is preventing accidental modification of sensitive notes.
- Protect: marks the note as sensitive; additional authentication is required to VIEW it.
- Protect authentication chain (in order): passcode or biometrics (mobile) if configured; else account password; if no protection source is configured, "the protected action will proceed without authentication".
- Protect side effect: automatically hides the note's preview in the list of notes.
- Preview toggle (web/desktop) only hides the list preview; docs recommend Protect for sensitive data instead.
- Archive hides a note from the usual interface (reserved Archived view); does not affect stored data.
- Trash is a soft delete; restore or permanent delete from Trash; Empty Trash option exists.
- Standard Notes source code is "100% open" per official help page (source: #5). Exact license name UNKNOWN; terms URL not found — not a cleared component.

### Apple Notes lock (platform contract only; source: #10) — terms NOT checked (UNKNOWN); retrieval stopped pending peer access review

- Two credential modes (iOS 16+): lock with device passcode, or a unique Notes-only password; both give end-to-end encryption for iCloud accounts.
- Device-passcode mode requires iCloud Keychain; per-device passcode unlocks that device's copy.
- Unique-password mode: if forgotten, notes are unrecoverable; resetting the password only protects future locks, not previously locked notes; Apple cannot access locked notes.
- Locked note view: nothing appears until unlock; unlocked notes stay open "for several minutes"; closing the app or device sleep re-locks.
- Remove lock: per-note; removal propagates to all devices on the same Apple Account.
- Lock restrictions: cannot lock notes with tags, PDFs, audio, video, Keynote/Pages/Numbers attachments, notes synced via IMAP (Gmail/Yahoo), shared notes, or notes in a Managed Apple Account.
- Switching from notes password to device passcode keeps previously passcode-locked notes accessible even if the device passcode is later removed.

## B. App lock

- [PROVENANCE MARKER ONLY — QUARANTINED/HELD] App-lock and per-item re-prompt factual bodies were sourced from notesnook.com and bitwarden.com and are removed per the peer ruling; see the marker list above. No app-lock mechanism is sourced in this artifact.

## C. Export, backup and deletion controls (SOURCED — independent sections only)

### Standard Notes backups (source: #4)

- Manual backup export in encrypted or decrypted form; encrypted file needs the account password to restore; decrypted export is a zip containing the backup file plus each note as an individual plain-text file.
- Desktop app creates automatic daily encrypted backups locally; location viewable in Preferences > Backups.
- Daily email backups: paid subscribers only; may arrive in multiple parts.
- Note revision history: paid subscribers only.

### Joplin import/export, E2EE, sync, privacy toggles (sources: #6, #7, #8, #9) — terms/robots UNKNOWN; not a cleared component

- Export: JEX (tar file with notes, notebooks, metadata incl. geo-location, updated time, tags; lossless; re-importable) and a "raw" directory format with one file per item; import from ENEX (Evernote), Markdown files/directories, OneNote (ZIP from OneNote Online; .one/.onepkg from desktop, Windows-only for .onepkg); OCR recognition data not preserved from Evernote but can be regenerated.
- E2EE spec (dev docs): encrypted items have a header ("JED" identifier, version, length, encryption method, 32-char Master Key ID); master keys are generated per client, stored encrypted with the user password, and transmitted with sync data; multiple master keys supported for offline-created keys; only one active encryption key at a time.
- Sync: no hard dependency on any service; targets include Joplin Cloud, Nextcloud, S3, WebDAV, Dropbox, OneDrive, local filesystem; background sync on change; terminal `joplin sync` can be cron-scheduled.
- Privacy policy feature table (source: #6): per-feature network access with defaults and disable-ability — auto-update (enabled, can disable), geo-location in note properties (enabled, can disable), synchronisation (disabled by default), wifi-only sync check (enabled, cannot disable), spellchecker download (enabled, can disable), plugin repository (enabled, cannot disable), voice typing model download (disabled), OCR language download (enabled, can disable), beta feedback (web; enabled, can disable). "The Joplin applications... do not send any data to any service without your authorisation."

### Google platform: Takeout, delete, Family Link (sources: #11, #12, #13) — PROVISIONAL, platform contract only

- Family Link child accounts: below age 13 (or applicable local age), parental consent required at creation and parental controls added by default; above that age, supervision optional and can be added later; stopping supervision above that age requires parental approval until 18; under-9 Pixel Tablet users can have an account without Gmail address/password.
- Takeout: select products; delivery via email link; downloading does NOT delete data from Google servers; archives may exclude changes made between request and creation; "risky" actions may be delayed or blocked.
- Delete Google Account: removes emails, files, calendars, photos, Play purchases, subscriptions; recovery "might not be possible after a certain amount of time".

## Arabic / RTL / i18n evidence (observed)

- No Arabic/RTL/Hijri behavior was observed for the remaining sourced products on the fetched pages; all fetched help pages were English. [U] Arabic localization, RTL handling, and Arabic search behavior: UNKNOWN for everything in this chunk.

## Proposed models (design only — NOT sourced behavior, NOT implemented; rows resting on quarantined/held material removed per ruling)

- Lock semantics split: distinguish "read-only lock" from "privacy protect" (auth-to-view + hidden preview) — they serve different purposes and should be separate toggles [proposed; sourced pattern: Standard Notes section A].
- Privacy-toggles table: enumerate every network-touching feature with default state and disable-ability as our own privacy documentation format [proposed; sourced pattern: Joplin section C].
- Child/profile privacy: supervision tied to account age with parental consent below a configurable age threshold and child-initiated exit requiring approval until majority [proposed; platform-contract pattern: Google section C — PROVISIONAL].

## Acceptance criteria (unexecuted — design verification only)

- [ ] Export offers at least one encrypted format; plaintext exports carry an insecure-channel warning.
- [ ] Privacy documentation lists every network-touching feature with its default and whether it can be disabled.
- [ ] Any "locked item" UX distinguishes read-only lock from auth-to-view protect in user-facing text.

## Gaps / unverified

- [U] Exact open-source license names for Standard Notes and Joplin (official pages state open source without the license name; license files not fetched; unknown is not permission).
- [U] Standard Notes terms URL (both candidate paths returned not-found).
- [U] Joplin terms of service (none located); robots.txt absent.
- [U] Apple terms (not checked; retrieval stopped pending peer access review).
- [U] Arabic/RTL/Hijri behavior for all remaining products.
- [GAP] Export/delete UX controls beyond the platform-contract pages: with vendor-product sources quarantined/held, standards bodies publish little on export UX; recorded as an explicit gap rather than stretching sources.
- [STATUS] notesnook.com material QUARANTINED; bitwarden.com HELD pending review; provenance markers retained above; no use authorized.
