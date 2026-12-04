# SHARED-EDITS — S5-RV5x (document importer keeps the chapter tree)

Base: `origin/feat/section-5-reading-ambient-bundle` at `467550b31734438420e8d33b18fcc781f33600ae`
(`467550b3`, "fix(reading): the source trash keeps the reading position and annotation log; panel and Arabic
empty-state tests (S5-RV5u)"). Fetched at 21:24 EET on 04 Dec 2026; nothing newer was on the branch.

This file is the handoff for the two shared files I am not allowed to write: the generated lane registry.

## 1. New lane pair (mine, committed)

- `packages/core/src/i18n/catalogs/lanes/s5-rv5x-importer.ts`
- `packages/core/src/i18n/catalogs/lanes/s5-rv5x-importer.ar.ts`

One key, used by `apps/web/src/components/reading/ReaderBook.tsx`:

| key                                      | en                 | ar (MSA)             |
| ---------------------------------------- | ------------------ | -------------------- |
| `s5-rv5x-importer.contents.sectionCount` | `Sections: {count}` | `الأقسام: {count}` |

## 2. Generated lines — run `node scripts/gen-lane-catalogs.mjs`

I ran the generator on this tree to capture the exact lines it writes, then reverted those four files so this patch
does not touch them. These are the only changes it makes for this lane, byte for byte:

`packages/core/src/i18n/catalogs/lanes/en-lanes.ts` (two lines, both after the `s5-reading-welcome` entry):

```
import { en as en_s5_rv5x_importer } from './s5-rv5x-importer'
```

```
  en_s5_rv5x_importer,
```

`packages/core/src/i18n/catalogs/lanes/ar-lanes.ts` (two lines, both after the `s5-reading-welcome` entry):

```
import { ar as ar_s5_rv5x_importer } from './s5-rv5x-importer.ar'
```

```
  ar_s5_rv5x_importer,
```

`packages/core/src/i18n/catalogs/lanes/files.ts` (three lines):

```
import { en as en_s5_rv5x_importer } from './s5-rv5x-importer'
```

```
import { ar as ar_s5_rv5x_importer } from './s5-rv5x-importer.ar'
```

```
  's5-rv5x-importer': { en: en_s5_rv5x_importer, ar: ar_s5_rv5x_importer },
```

`packages/core/src/i18n/catalogs/lanes/lane-loaders.ts` (one line):

```
  's5-rv5x-importer': () => import('./s5-rv5x-importer'),
```

All eight lines are inserted in the generator's own sort order, which places `s5-rv5x-importer` directly after
`s5-reading-welcome` and before `s5ink-layers` in every one of the four files.

Until the generator runs, `packages/core/tests/i18n-lane-registry.test.ts` fails with "lane registry is stale". After it
runs on this tree, that test and `i18n-ensure-lanes.test.ts` pass except for one case that already fails on the base
commit (see §5), and `node scripts/check-surface-lanes.mjs` reports `0 problem(s)`.

## 3. Surface wiring I did edit by hand (not generated)

These two are the reading surface's own manifest and its import list, not the global registry. They are not written by
the generator, so they are in this patch:

- `apps/web/src/components/reading/reading-lanes.ts`: `'s5-rv5x-importer',` appended to `READING_LANES`.
- `apps/web/src/components/reading/reading-lane-catalogs.ts`: `import { en as en_s5_rv5x_importer } from
'@learning-hub/core/i18n/catalogs/lanes/s5-rv5x-importer'` plus `'s5-rv5x-importer': en_s5_rv5x_importer,` in the
  `registerLaneCatalogs` call.

If the integrator would rather own these too, they are the only two lines to move.

## 4. Migration number taken: 702

`docs/migrations/reserved.md` is the file (the brief says `packages/db/src/migrations/reserved.md`, which does not
exist in this tree). Its highest recorded row is 632, and the tree on this branch carries `683-source-trash.ts`
(S5-RV5j), so 684 looked free. It is not free across branches: section 6 has its own 684 (with 685 and 686) on
`feat/section-6-product-areas`, and S5-RV5w holds 701. Two branches carrying different 684s would collide the moment the
sections merge, so this migration is **702**, the next free number across both branches:
`packages/db/src/migrations/702-reading-chapter-sections.ts`, registered in `packages/db/src/migrations/index.ts`.
It is one `ctx.addColumn('reading_book_chapters', 'sections', 'TEXT')`, idempotent and skipped when the table is absent.

## 5. Gates on this tree

- `npx vitest run packages/core/tests/reading-book-structure.test.ts` — 16 pass.
- `npx vitest run packages/db/tests/reading-book-sections.test.ts packages/db/tests/reading-book.test.ts` — 17 pass.
- `npx vitest run packages/core/tests/reader-book.test.ts reader-paging reader-position reader-direction` — pass.
- `npx tsc -p apps/web/tsconfig.readerbook.json` (a temporary config including only
  `src/components/reading/ReaderBook.tsx`, 2289 files in the program, `--max-old-space-size=1400`) — **clean, 0
  errors**. The temporary config is not part of this patch.
- `bash scripts/project-partition-tsc.sh packages/db --buckets=6 --heap=1200` — every partition died with exit 137
  (did-not-fit) at 1.65-1.74 GB peak on this 1993 MB box. That is the package's size, not this patch: the same run is
  OOM on the base commit too, so `packages/db` was verified by its tests instead.
- `packages/core/tests/i18n-ensure-lanes.test.ts` > "the registry loader is a no-op on the whole English catalog
  today" fails `expected 1486 to be 1375` on the **base commit as well** (`git stash -u`, same numbers). Pre-existing,
  not mine, not fixed here.
