> ZERO CREDIT vault held-URL inventory from bro (data, not permission).

# Held-URL inventory — notesnook.com and bitwarden.com (peer ruling 2026-11-29 ~01:47 EET)

- Compiled from held records only; NO refetch performed. All times EET (Africa/Cairo), 2026-11-29.
- notesnook.com: QUARANTINED — no credit, reuse, or further access. The access clause ("Use any robot, spider, or other automatic device, process, or means to access Service for any purpose, including monitoring or copying any of the material on Service", https://notesnook.com/terms/) was retrieved 01:43:44, before the help fetches below.
- bitwarden.com: PAUSED pending peer review of the excess-automation clause scope (terms retrieved 01:43:44: "You agree not to reproduce, duplicate, copy, sell, resell or exploit any portion of the Service..." and prohibition of "excessive automated bulk activity"). No further fetching of either domain.

## notesnook.com held URLs and dependent sections

| URL                                                              | Fetch time | Dependent sections                                                                                                            |
| ---------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------- |
| https://notesnook.com/robots.txt                                 | 01:43:44   | chunk10-v2 per-domain table row (held)                                                                                        |
| https://notesnook.com/terms/                                     | 01:43:44   | chunk10-v2 license ledger + table row (held)                                                                                  |
| https://help.notesnook.com/robots.txt                            | 01:44:34   | chunk10-v2 table row (held)                                                                                                   |
| https://help.notesnook.com/ (help index)                         | 01:44:47   | chunk10-v2 section C Notesnook export/backup/delete (free-plan scope line) + table row (held)                                 |
| https://notesnook.com/help/sitemap.xml                           | 01:45:04   | discovery only; no section content                                                                                            |
| https://notesnook.com/help/lock-notes-with-private-vault         | 01:45:14   | chunk10-v2 section A "Notesnook private vault" (ISOLATED-HELD)                                                                |
| https://notesnook.com/help/app-lock                              | 01:45:14   | chunk10-v2 section B "Notesnook app lock" (ISOLATED-HELD)                                                                     |
| https://notesnook.com/help/privacy-mode                          | 01:45:14   | chunk10-v2 section B privacy-mode bullet (ISOLATED-HELD)                                                                      |
| https://notesnook.com/help/export-notes-from-notesnook           | 01:45:14   | chunk10-v2 section C "Notesnook export/backup/delete" (ISOLATED-HELD)                                                         |
| https://notesnook.com/help/backup-and-restore-notes-in-notesnook | 01:45:14   | chunk10-v2 section C "Notesnook export/backup/delete" (ISOLATED-HELD)                                                         |
| https://notesnook.com/help/deleting-your-account                 | 01:45:14   | chunk10-v2 section C "Notesnook export/backup/delete" (ISOLATED-HELD)                                                         |
| https://notesnook.com/help/plans-and-limits                      | 01:45:14   | chunk10-v2 section C free-plan limits bullet + table row (ISOLATED-HELD)                                                      |
| https://notesnook.com/help/how-is-my-data-encrypted              | 01:47      | chunk11-sync-encryption.md (DRAFTED pre-ruling, NEVER DELIVERED, held locally) section A "Notesnook encryption"               |
| Proposed-model dependencies                                      | —          | chunk10-v2 proposed bullets referencing Notesnook patterns (marked HELD in v2); chunk11 draft proposed bullets (held locally) |

## bitwarden.com held URLs and dependent sections

| URL                                                   | Fetch time | Dependent sections                                                                                                            |
| ----------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------- |
| https://bitwarden.com/robots.txt                      | 01:43:44   | chunk10-v2 table row (held)                                                                                                   |
| https://bitwarden.com/terms/                          | 01:43:44   | chunk10-v2 license ledger + table row (held)                                                                                  |
| https://bitwarden.com/help/export-your-data/          | 01:44:47   | chunk10-v2 section C "Bitwarden export/emergency/delete" (ISOLATED-HELD)                                                      |
| https://bitwarden.com/help/emergency-access/          | 01:44:47   | chunk10-v2 section C "Bitwarden export/emergency/delete" (ISOLATED-HELD)                                                      |
| https://bitwarden.com/help/delete-your-account/       | 01:44:47   | chunk10-v2 section C "Bitwarden export/emergency/delete" (ISOLATED-HELD)                                                      |
| https://bitwarden.com/help/master-password-re-prompt/ | 01:45:40   | chunk10-v2 section B "Bitwarden master password re-prompt" (ISOLATED-HELD)                                                    |
| https://bitwarden.com/help/what-encryption-is-used/   | 01:47      | chunk11-sync-encryption.md (DRAFTED pre-ruling, NEVER DELIVERED, held locally) section A "Bitwarden encryption"               |
| Proposed-model dependencies                           | —          | chunk10-v2 proposed bullets referencing Bitwarden patterns (marked HELD in v2); chunk11 draft proposed bullets (held locally) |

## Related notes

- chunk10 (original, 184 lines) is HELD and superseded by chunk10-v2; chunk10-v2 keeps all provenance and isolates the sections above with in-place markers.
- chunk11-sync-encryption.md (draft, unsent) also covers Joplin, Standard Notes, Cryptomator, Syncthing sources; per the pivot it overlaps the encryption lane's scope (E1/11 held there) and contains the quarantined sections above, so it stays undelivered pending coordination.
- Joplin and Standard Notes terms/licenses remain UNKNOWN (never cleared); support.apple.com terms unknown; support.google.com provisional.
