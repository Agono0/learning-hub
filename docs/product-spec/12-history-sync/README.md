# 12 History and sync

FINAL (spec batch 1, closed): 110 files, 715 entries. Entry files follow `00-entry-template.md`. Baseline marks were checked against the repo at commit 37105ab.

## Baseline recheck at commit 02520e00

Baseline marks counted before and after this recheck: not built 359 to 350, partly built 203 to 206, built 153 to 159. 9 entries changed: HIS-020, HIS-021 and HIS-127 moved to partly built, and HIS-1160 to HIS-1165 got a valid mark in place of a malformed `[ ] [...]` field. HIS-1150 to HIS-1155 have the same malformed field and were left alone, because the transport file no longer shows the read retry that HIS-1155 describes. Other entries that cite an existing path only to say a feature is missing (for example `sync.ts`, `schema.ts`, `backup.ts`) were checked and left as not built. The remaining not-built marks without a cited path were not individually re-audited.
