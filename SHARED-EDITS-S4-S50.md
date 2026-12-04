# SHARED-EDITS (S4-S50)

Registry: new lane pair `packages/core/src/i18n/catalogs/lanes/s4-s50.ts` (en) and `s4-s50.ar.ts` (ar, MSA).
The lane registry (`files.ts`, `en-lanes.ts`, `ar-lanes.ts`) is generated and NOT edited in this patch.
At merge run `node scripts/gen-lane-catalogs.mjs` and commit its output. Until then the 7 keys below
render as their key names. With the registry regenerated locally, `check-i18n-parity` was ok (17390 keys)
and `check-i18n-keys-used` reported 0 keys outside its baseline.

Keys (en and ar both present):

- s4.page.peer.title, s4.page.peer.subtitle (/peer-instruction h1)
- s4.page.pf.title, s4.page.pf.subtitle (/productive-failure h1)
- s4.comments.retry (/comments inbox retry button)
- s4.difficulty.offlineTitle, s4.difficulty.offlineBody (/difficulty)

No baseline edits. `copy-literal-baseline.json` unchanged: the copy-literals gate reports the same 144
findings with and without this patch, none in a touched file.
Load-failure sentences come from `loadFailureText` / `LoadFailure`, which are English only (existing behaviour).

/difficulty reuses existing s4l.difficulty.errBody and s4l.difficulty.reading from s4-ar-leftovers.
