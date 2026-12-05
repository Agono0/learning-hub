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

if (write) {
  const byPath = new Map(manifest.assets.map((row) => [row.path, row]))
  const today = new Date().toISOString().slice(0, 10)
  manifest.assets = files.map((file) => {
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
  manifest.noticesEntryCount = entryCount
  manifest.notices = required
  writeFileSync(join(root, MANIFEST), `${JSON.stringify(manifest, null, 2)}\n`)
  const text = readFileSync(join(root, NOTICES), 'utf8')
  const next = rewriteNotices(text, required, entryCount)
  if (next === null) {
    console.error(`${NOTICES}: no table to rewrite`)
    process.exit(1)
  }
  writeFileSync(join(root, NOTICES), next)
  console.log(`wrote ${MANIFEST} (${manifest.assets.length} assets, ${required.length} notices)`)
}

const errors: string[] = []
const fresh = write
  ? (JSON.parse(readFileSync(join(root, MANIFEST), 'utf8')) as Manifest)
  : manifest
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
