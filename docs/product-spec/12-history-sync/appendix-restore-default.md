# Appendix: the restore default and what it overrides

**Status:** reachable - `packages/db/src/backup-file.ts` exists and the import graph reaches it; `packages/db/tests/backup-file.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

**The claim.** `restoreAll` (`packages/db/src/backup.ts:313`) takes every table that is present and reinserts the file's rows: it deletes every non-device-local table in reverse dependency order and then inserts what the backup carries. Every decision about what must not travel, or must be re-evaluated rather than restored, therefore has to be written as an explicit exclusion, or the restore silently overrides it. One blanket export keeps producing defects that look unrelated.

**The two exclusions that do work**, and they are the model for any fix:

- `DEVICE_LOCAL_TABLES` (`packages/db/src/backup.ts:89`): exported as empty and never deleted or overwritten by a restore. Credentials, keys and this device's push endpoints stay put.
- `findIdentifiers` (`packages/db/src/backup-file.ts:56`) with ENC-050 rule 3: refuses a key that names an account, a device or a host, so a backup cannot carry one at all.

**Instances found in this folder.** Each row is a place where the spec asks for something the default restore cannot do. "Written where" says whether the rule lives in code or only in the spec.

| # | Where | What the restore would wrongly do | Rule it breaks | Written where |
| 1 | `47-reviews-while-a-deck-changes.md`, HIS-534 | Replace mode (`restoreAll`) drops every review made after the backup, because the table is truncated before the file's rows go back; merge mode (`?mode=merge`, `mergeBackup`) keeps them | HIS-534 rules 1 and 2: a restore never lowers a review count, and reviews after the backup are merged | spec only |
| 2 | `54-history-of-deck-merges-and-splits.md`, HIS-603 | Restoring a backup taken before a card changed deck puts the card back in its old `deck_id`, undoing the move with no record that it happened | HIS-603 rule 1: a restore taken before a job does not undo the job | spec only |
| 3 | `56-history-of-requests-and-directory.md`, HIS-624 | `access_requests` rows travel with `note` intact and open requests come back open, because the table is exported whole and reinserted as it was | HIS-624 rule 1 (records without notes) and rule 5 (open requests restore as expired) | spec only |
| 4 | `57-history-of-expiry-and-freeze.md`, HIS-634 | A suspended member `state` is reinserted verbatim, and a past end date would be restored as data that nothing evaluates, so no membership is marked ended | HIS-634 rules 2, 3 and 5 | spec only |

**What is not an instance here.** `DEVICE_LOCAL_TABLES` and the ENC-050 refusal are working exclusions and are listed above as the model, not as defects. A table being carried by a backup is not itself a defect: the defect is a rule the file states that the carry contradicts.

**Adding an instance.** Name the file and entry, the table and column the restore would rewrite, the rule the entry states, and whether that rule is written in code. Do not propose the fix here; the appendix records, and the lead decides.
