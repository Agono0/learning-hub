/**
 * Reading evidence table (spec 18/24 CIT-008).
 *
 * One table per spec folder saying, for each entry, what was actually checked and where the proof is. It is built
 * from the entry files rather than typed by hand, so an entry that moves or loses its baseline cannot silently keep
 * an old claim. Nothing is marked verified without a file that was read: a row whose evidence file was never opened
 * comes out as unverified, because the whole point of the table is that a reader of it can trust a "verified" to mean
 * someone looked. This is internal documentation and is never shown to users.
 */

export type EvidenceState = 'verified' | 'open' | 'unverified'

export interface EntryFacts {
  id: string
  /** True when the entry's baseline box is checked, i.e. something already exists in the repo. */
  hasBaseline: boolean
  /** The file the entry says it lives in, when it names one. */
  evidenceFile: string | null
}

export interface EvidenceRow {
  id: string
  state: EvidenceState
  evidenceFile: string | null
}

/** Pull the id, the baseline box and the placement path out of one spec entry. */
export function parseEntry(markdown: string): EntryFacts | null {
  const heading = markdown.match(/^###\s+([A-Z]{2,4}-\d{3})\b/m)
  if (heading === null) return null
  const id = heading[1] as string
  const baseline = markdown.match(/^-\s+\*\*Baseline:\*\*\s*`\[( |x|X)\]`/m)
  const placement = markdown.match(/^-\s+\*\*Repo placement:\*\*\s*`?([^`\n]+?)`?(?:\s*\(|$)/m)
  const file = placement === null ? null : (placement[1]?.split(',')[0]?.trim() ?? null)
  return {
    id,
    hasBaseline: baseline !== null && baseline[1] !== ' ',
    evidenceFile: file === null || file === '' ? null : file,
  }
}

/**
 * Rows for the table. `readFiles` is what this batch actually opened; an entry that claims a baseline but whose file
 * was not read is unverified rather than verified.
 */
export function evidenceRows(
  entries: readonly EntryFacts[],
  readFiles: readonly string[],
): EvidenceRow[] {
  const read = new Set(readFiles)
  return entries.map((entry) => {
    if (!entry.hasBaseline) return { id: entry.id, state: 'open', evidenceFile: null }
    if (entry.evidenceFile === null)
      return { id: entry.id, state: 'unverified', evidenceFile: null }
    return {
      id: entry.id,
      state: read.has(entry.evidenceFile) ? 'verified' : 'unverified',
      evidenceFile: entry.evidenceFile,
    }
  })
}

/** The state word as it appears in the table; an unverified item says so in the same words. */
export function stateLabel(state: EvidenceState): string {
  switch (state) {
    case 'verified':
      return 'verified'
    case 'open':
      return 'open - nothing in the repo yet'
    case 'unverified':
      return 'unverified - evidence file not read'
  }
}

export function evidenceTable(rows: readonly EvidenceRow[], opts: { batch?: string } = {}): string {
  const lines = ['| Entry | State | Evidence |', '| --- | --- | --- |']
  for (const row of rows) {
    lines.push(`| ${row.id} | ${stateLabel(row.state)} | ${row.evidenceFile ?? '-'} |`)
  }
  if (opts.batch !== undefined) lines.push('', `Updated in ${opts.batch}.`)
  return `${lines.join('\n')}\n`
}

/** Every entry in a folder document, in the order they appear. */
export function entriesIn(document: string): EntryFacts[] {
  return document
    .split(/^###\s+/m)
    .slice(1)
    .map((chunk) => parseEntry(`### ${chunk}`))
    .filter((entry): entry is EntryFacts => entry !== null)
}
