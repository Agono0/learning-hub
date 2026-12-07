/**
 * Credits for the images, icons and fonts the app ships (AMB-950 rules 1 to 7).
 *
 * One manifest row per shipped file: path, hash, licence, author, source and the
 * date it was added. `verifyBundledAssets` is the whole check, so the build
 * script and the tests agree on what a pass means. `creditGroups` is what the
 * About page prints, grouped by licence, with the attribution a licence needs.
 *
 * This covers the repo's real asset folders (web public files, the native app
 * icons). The rule modules for ambient scenes (#948 `ambient/credits.ts`) keep
 * their own narrower allowlist for scene media; when that lands, its row check
 * can replace `verifyBundledAssets` for the ambient folder without changing
 * this manifest format.
 */

/** Licences a shipped image or icon may carry (spec 08.09 rule 2). */
export const ASSET_LICENCES = [
  'original',
  'CC0-1.0',
  'public-domain',
  'CC-BY-4.0',
  'CC-BY-SA-4.0',
] as const

/** Licences a shipped font may carry. The same set the font registry enforces. */
export const FONT_LICENCES = ['OFL-1.1', 'Apache-2.0', 'MIT'] as const

export type AssetKind = 'image' | 'icon' | 'font' | 'audio'

export interface BundledAsset {
  /** Path from the repository root, forward slashes. */
  path: string
  /** Lower-case hex SHA-256 of the file. */
  hash: string
  kind: AssetKind
  licence: string
  author: string
  source: string
  /**
   * Commit that added the file to this repository, when the commit history is all we
   * know about where it came from. The screen builds a sentence in the reader's own
   * language from this, and falls back to `source` when it is absent.
   */
  originCommit?: string
  /** ISO date (YYYY-MM-DD) the asset was added. */
  addedAt: string
  /** Text the licence requires next to the asset (CC BY, CC BY-SA). */
  attribution?: string
  /** Hash of the asset this one was made from (rule 5). */
  derivedFrom?: string
  /** What was done to the parent. Required with `derivedFrom`. */
  transformation?: string
}

export interface ShippedFile {
  path: string
  hash: string
}

export type AssetErrorKind =
  | 'missing-row'
  | 'hash-mismatch'
  | 'row-without-file'
  | 'duplicate-row'
  | 'licence-not-allowed'
  | 'incomplete-row'
  | 'bad-date'
  | 'bad-path'
  | 'attribution-missing'
  | 'derived-parent-missing'
  | 'derived-without-transformation'
  | 'derived-from-self'

export interface AssetError {
  kind: AssetErrorKind
  path: string
}

/** The licences that need the author named next to the asset. */
export function needsAttribution(licence: string): boolean {
  return licence === 'CC-BY-4.0' || licence === 'CC-BY-SA-4.0'
}

/** True when `licence` may ship for an asset of this kind. */
export function licenceAllowed(kind: AssetKind, licence: string): boolean {
  if (kind === 'font') return (FONT_LICENCES as readonly string[]).includes(licence)
  return (ASSET_LICENCES as readonly string[]).includes(licence)
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

function validIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false
  const time = Date.parse(`${value}T00:00:00Z`)
  if (Number.isNaN(time)) return false
  return new Date(time).toISOString().slice(0, 10) === value
}

/** A manifest path stays inside the repository: relative, forward slashes, no `..`. */
export function validAssetPath(path: string): boolean {
  if (path.length === 0 || path.startsWith('/') || path.includes('\\')) return false
  if (/^[A-Za-z]:/.test(path)) return false
  return !path.split('/').some((part) => part === '..' || part === '.' || part === '')
}

/**
 * Check the manifest against the files that ship.
 *
 * - every shipped file has exactly one row, and its hash matches (rules 1, 3);
 * - every row points at a file that is still there (rule 7);
 * - the licence is on the list for the asset's kind, even when credited (rule 4);
 * - a CC BY row carries the attribution text (rule 6, About page);
 * - a derived asset names a credited parent and says what was done (rule 5).
 *
 * Errors come back sorted by path then kind, so two runs print the same report.
 */
export function verifyBundledAssets(
  rows: readonly BundledAsset[],
  files: readonly ShippedFile[],
): { ok: boolean; errors: AssetError[] } {
  const errors: AssetError[] = []
  const seen = new Set<string>()
  const byPath = new Map<string, BundledAsset>()
  for (const row of rows) {
    if (seen.has(row.path)) {
      errors.push({ kind: 'duplicate-row', path: row.path })
      continue
    }
    seen.add(row.path)
    byPath.set(row.path, row)
  }
  const fileByPath = new Map(files.map((file) => [file.path, file]))
  const hashes = new Set(rows.map((row) => row.hash))

  for (const file of files) {
    const row = byPath.get(file.path)
    if (!row) errors.push({ kind: 'missing-row', path: file.path })
    else if (row.hash !== file.hash) errors.push({ kind: 'hash-mismatch', path: file.path })
  }

  for (const row of byPath.values()) {
    if (!validAssetPath(row.path)) errors.push({ kind: 'bad-path', path: row.path })
    if (!fileByPath.has(row.path)) errors.push({ kind: 'row-without-file', path: row.path })
    if (!licenceAllowed(row.kind, row.licence)) {
      errors.push({ kind: 'licence-not-allowed', path: row.path })
    }
    if (!row.author.trim() || !row.source.trim() || row.hash.trim().length === 0) {
      errors.push({ kind: 'incomplete-row', path: row.path })
    }
    if (!validIsoDate(row.addedAt)) errors.push({ kind: 'bad-date', path: row.path })
    if (needsAttribution(row.licence) && !(row.attribution ?? '').trim()) {
      errors.push({ kind: 'attribution-missing', path: row.path })
    }
    if (row.derivedFrom !== undefined) {
      if (row.derivedFrom === row.hash) errors.push({ kind: 'derived-from-self', path: row.path })
      else if (!hashes.has(row.derivedFrom)) {
        errors.push({ kind: 'derived-parent-missing', path: row.path })
      }
      if (!(row.transformation ?? '').trim()) {
        errors.push({ kind: 'derived-without-transformation', path: row.path })
      }
    }
  }

  errors.sort((a, b) => a.path.localeCompare(b.path, 'en') || a.kind.localeCompare(b.kind, 'en'))
  return { ok: errors.length === 0, errors }
}

/** The extensions the check treats as shipped media. Code, JSON and HTML are not assets. */
export const ASSET_EXTENSIONS: readonly string[] = [
  'png',
  'jpg',
  'jpeg',
  'webp',
  'avif',
  'gif',
  'svg',
  'ico',
  'icns',
  'woff',
  'woff2',
  'ttf',
  'otf',
  'ogg',
  'opus',
  'mp3',
  'wav',
]

export function isAssetFile(path: string): boolean {
  const dot = path.lastIndexOf('.')
  if (dot === -1) return false
  return ASSET_EXTENSIONS.includes(path.slice(dot + 1).toLowerCase())
}

export interface LicenceInfo {
  /** Short name shown to the reader. */
  name: string
  /** Where the licence text lives, or null for our own work. */
  url: string | null
}

const LICENCE_INFO: Record<string, LicenceInfo> = {
  original: { name: 'Original work', url: null },
  'CC0-1.0': { name: 'CC0 1.0', url: 'https://creativecommons.org/publicdomain/zero/1.0/' },
  'public-domain': { name: 'Public domain', url: null },
  'CC-BY-4.0': { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  'CC-BY-SA-4.0': {
    name: 'CC BY-SA 4.0',
    url: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  'OFL-1.1': {
    name: 'SIL OFL 1.1',
    url: 'https://openfontlicense.org/open-font-license-official-text/',
  },
  'Apache-2.0': { name: 'Apache 2.0', url: 'https://www.apache.org/licenses/LICENSE-2.0' },
  MIT: { name: 'MIT', url: 'https://opensource.org/license/mit' },
}

/** The reader-facing name and link of a licence. An unknown id is shown as written, with no link. */
export function licenceInfo(licence: string): LicenceInfo {
  return LICENCE_INFO[licence] ?? { name: licence, url: null }
}

export interface CreditGroup {
  licence: string
  info: LicenceInfo
  /** True when the licence requires the author to be named. */
  attributionRequired: boolean
  rows: BundledAsset[]
}

/**
 * The About page list: one group per licence, attribution-bound licences first
 * (they carry a duty), then by name. Rows inside a group are sorted by path.
 */
export function creditGroups(rows: readonly BundledAsset[]): CreditGroup[] {
  const groups = new Map<string, BundledAsset[]>()
  for (const row of rows) groups.set(row.licence, [...(groups.get(row.licence) ?? []), row])
  return [...groups.entries()]
    .map(([licence, members]) => ({
      licence,
      info: licenceInfo(licence),
      attributionRequired: needsAttribution(licence),
      rows: [...members].sort((a, b) => a.path.localeCompare(b.path, 'en')),
    }))
    .sort((a, b) => {
      if (a.attributionRequired !== b.attributionRequired) return a.attributionRequired ? -1 : 1
      return a.info.name.localeCompare(b.info.name, 'en')
    })
}

/**
 * Folders whose files share one licence and author, collapsed for display. Seventy launcher
 * icons are one credit, not seventy lines.
 *
 * Where the fold lands is two rules, not one. A leaf folder - one holding only files - collapses
 * on licence and author when it holds at least `minimum` files, and prints every distinct
 * provenance it holds. A folder that still has subfolders collapses only when every member shares
 * one provenance outright; otherwise it falls through to its children, so a shallow folder can
 * never swallow a whole tree. That is why the row for a launcher set is `res/mipmap-hdpi` and not
 * `res` (#4221, measured on the shipped table in `apps/web/public/credits.json`).
 *
 * Provenance is deliberately not part of that test. One file in a folder can be generated a
 * different way from its siblings - the Android monochrome launcher layer is - and folding on it
 * put the whole folder back to one path per file, which is the wall of paths the fold exists to
 * prevent. The folder row carries every distinct provenance it holds in `sources`, so a reader
 * still sees each one and nothing is hidden.
 */
export interface CollapsedFolder {
  folder: string
  count: number
  row: BundledAsset
  /** Every distinct provenance in the folder: the source line each member would print alone. */
  sources: { source: string; originCommit?: string }[]
}

/** The distinct provenance of a set of rows, in the order they first appear. */
function distinctSources(members: readonly BundledAsset[]): CollapsedFolder['sources'] {
  const seen = new Map<string, { source: string; originCommit?: string }>()
  for (const member of members) {
    const key = `${member.originCommit ?? ''}\u0000${member.source}`
    if (!seen.has(key)) {
      seen.set(key, {
        source: member.source,
        ...(member.originCommit ? { originCommit: member.originCommit } : {}),
      })
    }
  }
  return [...seen.values()]
}

export function collapseByFolder(rows: readonly BundledAsset[], minimum = 4): CollapsedFolder[] {
  const out: CollapsedFolder[] = []
  /** The two facts a credit row is grouped by. */
  const sameLicence = (a: BundledAsset, b: BundledAsset) =>
    a.licence === b.licence && a.author === b.author
  /** Every member would print the same provenance line. */
  const sameProvenance = (a: BundledAsset, b: BundledAsset) =>
    sameLicence(a, b) && a.source === b.source && (a.originCommit ?? '') === (b.originCommit ?? '')

  const walk = (members: readonly BundledAsset[], depth: number, prefix: string): void => {
    const first = members[0]!
    // A leaf folder folds on licence and author, and prints every distinct provenance it holds.
    // A folder that still has subfolders folds only when every member shares one provenance
    // outright: folding a tree on licence and author alone swallows the page into a single row,
    // which is what the first attempt at this did - 82 files on one line.
    const leaf = members.every((row) => row.path.split('/').length <= depth + 1)
    if (
      prefix !== '' &&
      members.length >= minimum &&
      members.every((row) => sameLicence(row, first)) &&
      (leaf || members.every((row) => sameProvenance(row, first)))
    ) {
      out.push({
        folder: prefix,
        count: members.length,
        row: first,
        sources: distinctSources(members),
      })
      return
    }
    const children = new Map<string, BundledAsset[]>()
    for (const row of members) {
      const parts = row.path.split('/')
      if (parts.length <= depth + 1) {
        out.push({ folder: row.path, count: 1, row, sources: distinctSources([row]) })
        continue
      }
      const key = parts.slice(0, depth + 1).join('/')
      children.set(key, [...(children.get(key) ?? []), row])
    }
    for (const [key, group] of children) walk(group, depth + 1, key)
  }

  if (rows.length > 0) walk(rows, 0, '')
  return out.sort((a, b) => a.folder.localeCompare(b.folder, 'en'))
}
