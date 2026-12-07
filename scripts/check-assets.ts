/**
 * Credits and notices check (AMB-950.3) — run via `npm run check:assets`.
 *
 * Fails (exit 1) when:
 *  1. a shipped image, icon or font has no row in `apps/web/public/credits.json`,
 *     or its hash no longer matches, or a row points at a file that is gone;
 *  2. a row carries a licence that is not on the list for its kind, lacks the
 *     attribution a CC BY licence needs, or names a derived parent that is not
 *     credited;
 *  3. `THIRD-PARTY-NOTICES.md` or the `notices` block of `credits.json` no
 *     longer matches what `package-lock.json` requires (a package with a
 *     non-permissive licence missing, extra, or at another version or licence,
 *     or a licence that changed). A stale "package entries" count only warns.
 *
 * `--write` refreshes what a machine can know: it re-hashes existing rows, adds a
 * row marked UNREVIEWED for a new file (which still fails check 2 until a person
 * sets the licence, author and source), drops rows whose file is gone, and
 * rewrites the notices table, the notices block and the entry count from the
 * lockfile. It never invents a licence.
 *
 * `--check` is the same regeneration without the write, and it is what
 * `check:assets-fresh` runs. It builds the manifest and the notices text the
 * writer would produce, compares them with the two committed files, and exits 1
 * on the difference: a row the file has and the tree does not, a file the tree
 * has and the manifest does not, a hash that moved, a notices table the lockfile
 * no longer supports, a stale entry count, or bytes that differ at all (order or
 * formatting) with no row to blame. The three checks above judge whether the
 * manifest is true; this one judges whether it is the manifest the generator
 * writes, so nobody has to remember to run `--write` after a rebrand or a
 * dependency bump. It fails on the stale entry count that check 3 only warns
 * about, which is the half a hand-run `--write` was covering.
 *
 * What it does not do, stated because a stale icon set is the defect it was
 * written for: it does not redraw a PNG from `icon.svg`. The web icon exports
 * (`icon-32.png`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`) are
 * made by hand outside this repository's toolchain - there is no rasterizer in
 * it, and adding a native one to gate four files is a heavier dependency than
 * the defect - and the native set under `apps/native/src-tauri/icons` is
 * `tauri icon`'s output, which needs that CLI and a Rust toolchain. So a rebrand
 * that replaces `icon.svg` and forgets its exports still needs the exports made
 * by hand; what this step guarantees is that the manifest can never again be the
 * stale half, and that a replaced export is re-hashed or the build is red.
 *
 * The rules live in packages/core/src/assets; this file only walks and hashes.
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  isAssetFile,
  verifyBundledAssets,
  type AssetKind,
  type BundledAsset,
} from '../packages/core/src/assets/bundled'
import {
  claimedEntryCount,
  lockEntryCount,
  noticeDrift,
  parseNoticeTable,
  requiredNotices,
  rewriteNotices,
  type LockEntry,
  type NoticeRow,
} from '../packages/core/src/assets/licences'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const MANIFEST = 'apps/web/public/credits.json'
const NOTICES = 'THIRD-PARTY-NOTICES.md'
/** Folders whose tracked media ships inside an app. */
const ROOTS = ['apps/web/public', 'apps/native', 'apps/extension']

interface Manifest {
  version: 1
  assets: BundledAsset[]
  noticesEntryCount: number
  notices: NoticeRow[]
}

const write = process.argv.includes('--write')
const check = process.argv.includes('--check')

function sha256(path: string): string {
  return createHash('sha256')
    .update(readFileSync(join(root, path)))
    .digest('hex')
}

function trackedFiles(): string[] {
  const out = execFileSync('git', ['ls-files', '-z', '--', ...ROOTS], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
  return out
    .split('\0')
    .filter((path) => path.length > 0 && isAssetFile(path))
    .sort()
}

function kindOf(path: string): AssetKind {
  if (/\.(woff2?|ttf|otf)$/i.test(path)) return 'font'
  if (/\.(ogg|opus|mp3|wav)$/i.test(path)) return 'audio'
  if (/icon|logo|launcher|favicon/i.test(path)) return 'icon'
  return 'image'
}

const manifest = JSON.parse(readFileSync(join(root, MANIFEST), 'utf8')) as Manifest
const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8')) as {
  packages: Record<string, LockEntry>
}
const files = trackedFiles().map((path) => ({ path, hash: sha256(path) }))
const required = requiredNotices(lock.packages)
const entryCount = lockEntryCount(lock.packages)

/** The manifest and the notices text the writer would produce from the tree as it is now. */
function regenerate(): { manifest: Manifest; manifestText: string; noticesText: string } {
  const byPath = new Map(manifest.assets.map((row) => [row.path, row]))
  const today = new Date().toISOString().slice(0, 10)
  const assets = files.map((file) => {
    const row = byPath.get(file.path)
    if (row) return { ...row, hash: file.hash }
    return {
      path: file.path,
      hash: file.hash,
      kind: kindOf(file.path),
      licence: 'UNREVIEWED',
      author: 'UNREVIEWED',
      source: 'UNREVIEWED',
      addedAt: today,
    }
  })
  const next: Manifest = { ...manifest, assets, noticesEntryCount: entryCount, notices: required }
  const noticesText = rewriteNotices(
    readFileSync(join(root, NOTICES), 'utf8'),
    required,
    entryCount,
  )
  if (noticesText === null) {
    console.error(`${NOTICES}: no table to rewrite`)
    process.exit(1)
  }
  return { manifest: next, manifestText: `${JSON.stringify(next, null, 2)}\n`, noticesText }
}

/**
 * What the generator would change, said in rows rather than as a byte diff, so a stale hash and a
 * reordered file do not read the same. Pure given the two texts and the two manifests.
 */
function regenerationDrift(
  committed: Manifest,
  generated: Manifest,
  committedNotices: string,
  generatedNotices: string,
  committedManifestText: string,
  generatedManifestText: string,
): string[] {
  const changes: string[] = []
  const committedByPath = new Map(committed.assets.map((row) => [row.path, row]))
  const generatedByPath = new Map(generated.assets.map((row) => [row.path, row]))
  for (const row of generated.assets) {
    const before = committedByPath.get(row.path)
    if (!before) {
      changes.push(
        `missing row: ${row.path} (the file is in the tree and the manifest has no row for it)`,
      )
      continue
    }
    if (before.hash !== row.hash) {
      changes.push(
        `stale hash: ${row.path} (the row says ${before.hash.slice(0, 12)}, the file hashes to ${row.hash.slice(0, 12)})`,
      )
    }
  }
  for (const row of committed.assets) {
    if (!generatedByPath.has(row.path)) changes.push(`row without a file: ${row.path}`)
  }
  if (committed.noticesEntryCount !== generated.noticesEntryCount) {
    changes.push(
      `stale entry count: ${MANIFEST} says ${committed.noticesEntryCount}, package-lock.json has ${generated.noticesEntryCount}`,
    )
  }
  for (const item of noticeDrift(generated.notices, committed.notices)) {
    changes.push(
      `${MANIFEST} notices ${item.kind}: ${item.name}` +
        (item.expected ? ` expected ${item.expected}` : '') +
        (item.found ? ` found ${item.found}` : ''),
    )
  }
  if (committedNotices !== generatedNotices) {
    const table = noticeDrift(required, parseNoticeTable(committedNotices))
    for (const item of table) {
      changes.push(
        `${NOTICES} ${item.kind}: ${item.name}` +
          (item.expected ? ` expected ${item.expected}` : '') +
          (item.found ? ` found ${item.found}` : ''),
      )
    }
    if (table.length === 0) {
      changes.push(
        `${NOTICES} is not the text the generator writes from package-lock.json (the scope line, the order or the formatting)`,
      )
    }
  }
  if (changes.length === 0 && committedManifestText !== generatedManifestText) {
    changes.push(
      `${MANIFEST} is not byte-for-byte what the generator writes (row order or formatting)`,
    )
  }
  return changes
}

const generated = write || check ? regenerate() : null

if (write && generated) {
  writeFileSync(join(root, MANIFEST), generated.manifestText)
  writeFileSync(join(root, NOTICES), generated.noticesText)
  console.log(
    `wrote ${MANIFEST} (${generated.manifest.assets.length} assets, ${required.length} notices)`,
  )
}

if (check && generated) {
  const committedManifestText = readFileSync(join(root, MANIFEST), 'utf8')
  const committedNoticesText = readFileSync(join(root, NOTICES), 'utf8')
  const changes = regenerationDrift(
    JSON.parse(committedManifestText) as Manifest,
    generated.manifest,
    committedNoticesText,
    generated.noticesText,
    committedManifestText,
    generated.manifestText,
  )
  if (changes.length > 0) {
    console.error(
      `check-assets: ${changes.length} change(s) the generator would make to ${MANIFEST} or ${NOTICES}`,
    )
    for (const change of changes) console.error(`  ${change}`)
    console.error('Run `bun run check:assets -- --write` to regenerate, and commit the result.')
    process.exit(1)
  }
}

const errors: string[] = []
const fresh = write && generated ? generated.manifest : manifest
const assets = verifyBundledAssets(fresh.assets, files)
for (const error of assets.errors) errors.push(`${error.kind}: ${error.path}`)

const noticesText = readFileSync(join(root, NOTICES), 'utf8')
// The entry count moves with every dependency change, so a stale count is a warning, not a
// failure; the table rows (what carries an obligation) are what must match.
const warnings: string[] = []
const claimed = claimedEntryCount(noticesText)
if (claimed !== entryCount) {
  warnings.push(
    `${NOTICES} scope line says ${claimed ?? 'no'} package entries, lockfile has ${entryCount}`,
  )
}
const drift = noticeDrift(required, parseNoticeTable(noticesText))
for (const item of drift) {
  errors.push(
    `${NOTICES} ${item.kind}: ${item.name}` +
      (item.expected ? ` expected ${item.expected}` : '') +
      (item.found ? ` found ${item.found}` : ''),
  )
}
const blockDrift = noticeDrift(required, fresh.notices)
for (const item of blockDrift) {
  errors.push(
    `${MANIFEST} notices ${item.kind}: ${item.name}` +
      (item.expected ? ` expected ${item.expected}` : '') +
      (item.found ? ` found ${item.found}` : ''),
  )
}

for (const message of warnings) console.warn(`warning: ${message}`)
if (errors.length > 0) {
  console.error(`check-assets: ${errors.length} problem(s)`)
  for (const message of errors) console.error(`  ${message}`)
  console.error('Run `npm run check:assets -- --write` to refresh hashes and notices.')
  process.exit(1)
}
console.log(
  `check-assets: ${files.length} shipped files credited, ${required.length} notices match the lockfile`,
)
