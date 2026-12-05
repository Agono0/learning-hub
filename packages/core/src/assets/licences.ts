/**
 * Third-party licence notices that follow the lockfile (AMB-950 rule 6 for the
 * code we ship, next to the asset credits in `./bundled.ts`).
 *
 * `THIRD-PARTY-NOTICES.md` lists the dependencies whose licence carries an
 * obligation (copyleft, notice, attribution or custom terms) and says it is
 * generated from `package-lock.json`. Nothing generated it and nothing checked
 * it, so it drifted: a package added with a custom licence (`@gsap/react`) never
 * reached the table, and the "878 package entries" scope line stayed while the
 * lockfile grew to 888. These functions decide what the table must hold, so the
 * script that writes it and the script that checks it cannot disagree.
 *
 * Pure: no file or network access. The caller passes the parsed lockfile and the
 * text of the notices file.
 */

/** Licence tokens that carry no obligation beyond keeping the licence text. */
export const PERMISSIVE_TOKENS: readonly string[] = [
  'MIT',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  '0BSD',
  'BlueOak-1.0.0',
  'CC0-1.0',
]

export type NoticeScope = 'prod' | 'dev'

export interface LockEntry {
  version?: string
  license?: string
  dev?: boolean
  link?: boolean
}

export interface NoticeRow {
  name: string
  version: string
  licence: string
  scope: NoticeScope
}

/** Split an SPDX-style expression into its licence tokens. */
export function licenceTokens(expression: string): string[] {
  return expression
    .replace(/[()]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 0 && !/^(or|and|with)$/i.test(token))
}

/**
 * True when every token of the expression is a permissive licence. An
 * expression with any other token, a free-text licence or no licence is not:
 * those are the ones the notices file has to name.
 */
export function isPermissive(expression: string | undefined): boolean {
  if (!expression || expression.trim() === '') return false
  const tokens = licenceTokens(expression)
  if (tokens.length === 0) return false
  return tokens.every((token) => PERMISSIVE_TOKENS.includes(token))
}

/** The package name of a lockfile key, or null for the root and workspace links. */
export function packageNameFromKey(key: string): string | null {
  const marker = 'node_modules/'
  const at = key.lastIndexOf(marker)
  if (at === -1) return null
  const name = key.slice(at + marker.length)
  return name.length > 0 ? name : null
}

/**
 * The rows the notices table must hold: every installed package whose licence is
 * not permissive. Workspace packages (our own code, no `node_modules` key) are
 * skipped. Sorted by name so the table is stable; a package that appears under
 * two keys at the same version is listed once.
 */
export function requiredNotices(lock: Record<string, LockEntry>): NoticeRow[] {
  const rows = new Map<string, NoticeRow>()
  for (const [key, entry] of Object.entries(lock)) {
    const name = packageNameFromKey(key)
    if (name === null || entry.link === true) continue
    if (entry.version === undefined) continue
    if (isPermissive(entry.license)) continue
    const licence = (entry.license ?? 'UNKNOWN').trim()
    const row: NoticeRow = {
      name,
      version: entry.version,
      licence,
      scope: entry.dev === true ? 'dev' : 'prod',
    }
    rows.set(`${name}@${entry.version}`, row)
  }
  return [...rows.values()].sort(
    (a, b) => a.name.localeCompare(b.name, 'en') || a.version.localeCompare(b.version, 'en'),
  )
}

/** The number of installed package entries the lockfile lists (the scope line). */
export function lockEntryCount(lock: Record<string, LockEntry>): number {
  return Object.keys(lock).filter((key) => key !== '').length
}

const TABLE_ROW = /^\|\s*`([^`]+)`\s*\|\s*([^|]+?)\s*\|\s*(.+?)\s*\|\s*(prod|dev)\s*\|\s*$/

/** Read the table rows out of the notices file. Rows that do not parse are ignored. */
export function parseNoticeTable(markdown: string): NoticeRow[] {
  const rows: NoticeRow[] = []
  for (const line of markdown.split('\n')) {
    const match = TABLE_ROW.exec(line)
    if (!match) continue
    rows.push({
      name: match[1]!,
      version: match[2]!,
      licence: match[3]!,
      scope: match[4] as NoticeScope,
    })
  }
  return rows
}

/** The entry count the scope line claims, or null when the line is missing. */
export function claimedEntryCount(markdown: string): number | null {
  const match = /(\d[\d,]*)\s+package entries/.exec(markdown)
  if (!match) return null
  return Number(match[1]!.replace(/,/g, ''))
}

export type NoticeDriftKind =
  | 'missing-row'
  | 'extra-row'
  | 'version-changed'
  | 'licence-changed'
  | 'scope-changed'
  | 'count-changed'

export interface NoticeDrift {
  kind: NoticeDriftKind
  name: string
  expected?: string
  found?: string
}

/** Compare the table with what the lockfile requires. Empty means they agree. */
export function noticeDrift(
  required: readonly NoticeRow[],
  listed: readonly NoticeRow[],
  counts?: { lock: number; claimed: number | null },
): NoticeDrift[] {
  const drift: NoticeDrift[] = []
  const listedByName = new Map<string, NoticeRow[]>()
  for (const row of listed) {
    listedByName.set(row.name, [...(listedByName.get(row.name) ?? []), row])
  }
  const requiredNames = new Set(required.map((row) => row.name))

  for (const row of required) {
    const found = listedByName.get(row.name)
    if (!found) {
      drift.push({ kind: 'missing-row', name: row.name, expected: row.version })
      continue
    }
    const sameVersion = found.find((candidate) => candidate.version === row.version)
    if (!sameVersion) {
      drift.push({
        kind: 'version-changed',
        name: row.name,
        expected: row.version,
        found: found.map((candidate) => candidate.version).join(', '),
      })
      continue
    }
    if (sameVersion.licence !== row.licence) {
      drift.push({
        kind: 'licence-changed',
        name: row.name,
        expected: row.licence,
        found: sameVersion.licence,
      })
    }
    if (sameVersion.scope !== row.scope) {
      drift.push({
        kind: 'scope-changed',
        name: row.name,
        expected: row.scope,
        found: sameVersion.scope,
      })
    }
  }
  for (const row of listed) {
    if (!requiredNames.has(row.name)) {
      drift.push({ kind: 'extra-row', name: row.name, found: row.version })
    }
  }
  if (counts && counts.claimed !== counts.lock) {
    drift.push({
      kind: 'count-changed',
      name: 'scope line',
      expected: String(counts.lock),
      found: counts.claimed === null ? 'missing' : String(counts.claimed),
    })
  }
  return drift
}

/** One table, written the way the notices file holds it. Column widths follow the longest cell. */
export function renderNoticeTable(rows: readonly NoticeRow[]): string {
  const head = ['Package', 'Version', 'Licence', 'Scope']
  const body = rows.map((row) => [`\`${row.name}\``, row.version, row.licence, row.scope])
  const widths = head.map((title, column) =>
    Math.max(title.length, ...body.map((cells) => cells[column]!.length)),
  )
  const line = (cells: readonly string[]) =>
    `| ${cells.map((cell, column) => cell.padEnd(widths[column]!)).join(' | ')} |`
  const rule = `| ${widths.map((width) => '-'.repeat(width)).join(' | ')} |`
  return [line(head), rule, ...body.map(line)].join('\n')
}

/**
 * The notices file with its table and scope count rewritten from the lockfile.
 * The prose around the table is kept byte for byte; only the table block (the
 * run of lines that start with `|`) and the entry count change. Returns null
 * when the file has no table to replace.
 */
export function rewriteNotices(
  markdown: string,
  required: readonly NoticeRow[],
  entryCount: number,
): string | null {
  const lines = markdown.split('\n')
  const first = lines.findIndex((line) => line.startsWith('|'))
  if (first === -1) return null
  let last = first
  while (last + 1 < lines.length && lines[last + 1]!.startsWith('|')) last += 1
  const table = renderNoticeTable(required).split('\n')
  const next = [...lines.slice(0, first), ...table, ...lines.slice(last + 1)].join('\n')
  return next.replace(/(\d[\d,]*)(\s+package entries)/, `${entryCount}$2`)
}
