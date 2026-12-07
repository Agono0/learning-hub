/**
 * Spec registry conformance: the spec folder read as a graph, not as prose (spec 22.22 neighbour).
 *
 * The folder left main in `97ddee9` and `docs/spec-inventory.md` is its record; these rules are the
 * ones its entries followed, and a caller can still point them at any tree it hands in.
 *
 * `spec-honesty.ts` answers "is a claim still tied to the code?" — pins, definitions, citations. This
 * module answers the other half: "does the backlog still hold together as a registry?" The
 * The folder's own 00-README.md stated the rules (recorded in docs/spec-inventory.md): ids are `AREA-NNN` with `.k` sub-features,
 * an area prefix belongs to one folder, a parent box is ticked only when every child is, a dependency
 * names an entry that exists, and ADRs are numbered in order and listed in their index. Nothing
 * checked any of that, and the tree has drifted far enough that the README's own claim ("Every feature
 * entry uses this shape") is false for most of its entries — two entry shapes are in use.
 *
 * Everything here is pure text work over the files a caller hands in, so a fixture in a test is
 * checked exactly the way the real tree is, and nothing here reads the filesystem.
 *
 * Severities: `block` is a contradiction a reader can act on today (an id defined twice, a dependency
 * that points nowhere, an ADR missing from its index). `warn` is drift that a ratchet records rather
 * than fixes in one change (an entry that follows neither documented shape, a field the template asks
 * for and the entry does not carry).
 */

/** One file as the caller read it. `path` is relative to the folder the check was pointed at. */
export interface RegistryDoc {
  readonly path: string
  readonly text: string
}

/** The shape an entry's body follows. Both are in use; see 00-README.md, recorded in docs/spec-inventory.md. */
export type EntryShape = 'template' | 'bullet' | 'unknown'

/** The checkbox a heading carries, per the legend in 00-README. */
export type EntryStatus = 'open' | 'partial' | 'ticked'

export interface SpecEntry {
  readonly id: string
  readonly path: string
  readonly line: number
  readonly status: EntryStatus
  readonly title: string
  readonly shape: EntryShape
  /** Labels the entry carries, normalised to lower case ("existing code", "what it does", …). */
  readonly fields: readonly string[]
  /** Ids named on a `Depends on:` line, in the order written. */
  readonly deps: readonly string[]
}

export interface AdrRecord {
  readonly number: number
  readonly path: string
  readonly line: number
  readonly title: string
  readonly status: string | null
  readonly date: string | null
  readonly sections: readonly string[]
}

export type RegistryProblemKind =
  | 'duplicate-id'
  | 'unknown-prefix'
  | 'wrong-folder'
  | 'missing-parent'
  | 'parent-ticked-child-open'
  | 'dangling-dependency'
  | 'self-dependency'
  | 'dependency-cycle'
  | 'unknown-shape'
  | 'missing-field'
  | 'adr-number-duplicate'
  | 'adr-number-gap'
  | 'adr-heading-mismatch'
  | 'adr-status-invalid'
  | 'adr-missing-section'
  | 'adr-missing-date'
  | 'adr-missing-from-index'
  | 'docs-index-broken-link'

export interface RegistryProblem {
  readonly kind: RegistryProblemKind
  readonly severity: 'block' | 'warn'
  readonly path: string
  readonly line: number
  /** The entry or ADR the problem is about, when it has one. */
  readonly id: string | null
  /**
   * The sentence in English, for logs, the artifact and a test that wants to read it. The panel does
   * not render this: it renders `diagnostics.registry.detail.<kind>` with `params`, so an Arabic
   * screen says the finding in Arabic instead of printing an English sentence under Arabic chrome.
   */
  readonly detail: string
  /** The values that sentence needs, so the catalog can say it in either language. */
  readonly params: Readonly<Record<string, string | number>>
}

export interface RegistryCounts {
  readonly specFiles: number
  readonly entries: number
  readonly templateEntries: number
  readonly bulletEntries: number
  readonly unknownShapeEntries: number
  readonly ticked: number
  readonly partial: number
  readonly open: number
  readonly dependencies: number
  readonly danglingDependencies: number
  readonly dependencyCycles: number
  readonly unknownPrefix: number
  readonly wrongFolder: number
  readonly missingParent: number
  readonly parentChildContradictions: number
  readonly missingFields: number
  readonly adrs: number
  readonly adrProblems: number
  readonly docsIndexLinks: number
  readonly docsIndexBroken: number
}

export interface RegistryAnalysis {
  readonly entries: readonly SpecEntry[]
  readonly adrs: readonly AdrRecord[]
  readonly problems: readonly RegistryProblem[]
  readonly counts: RegistryCounts
}

/** `### BLK-014 [ ] Callout block`, and the same with `.1` / `.1.2` sub-feature ids. */
const ENTRY_HEADING = /^#{2,6}\s+([A-Z]{3}-\d{3,4}(?:\.\d+)*)\s+\[([ x~])\]\s+(.+?)\s*$/

/** A heading of any level ends the entry above it. */
const ANY_HEADING = /^#{1,6}\s/

/** The documented template's labels, which may share a line (`Priority: P1  Effort: S`). */
const TEMPLATE_LABEL =
  /(?:^|[\s|*])(source|priority|effort|depends on|existing code|summary|data model|ux|acceptance|sub-features)\s*:/gi

/** The second shape in use: `- **What it does:** …`, `- **Parent / sub-features:** …`. */
const BULLET_LABEL = /^\s*[-*]\s+\*\*([^*\n]+?)\*\*\s*:?/gm

/** Fields an entry of each shape must carry, lower case. */
export const REQUIRED_FIELDS: Record<'template' | 'bullet', readonly string[]> = {
  template: ['source', 'priority', 'effort', 'existing code', 'summary', 'acceptance'],
  bullet: ['what it does', 'rules and edge cases'],
}

/** `- Status: Accepted`, `- Date: 2026-11-05`. */
const ADR_STATUS = /^[-*]\s*Status\s*:\s*(.+?)\s*$/
const ADR_DATE = /^[-*]\s*Date\s*:\s*(\d{4}-\d{2}-\d{2})\s*$/
const ADR_SECTIONS = ['context', 'decision', 'consequences']

/** The ADR status vocabulary from the ADR template. */
const ADR_STATUS_OK = /^(proposed|accepted|rejected|deprecated|superseded by \d{4})$/i

/** A relative markdown link target in an index: `[text](target.md)`, not an external URL. */
const INDEX_LINK = /\]\(([^)\s#]+)(?:#[^)\s]*)?\)/g

/** The area table row in 00-README: `| BLK    | \`02-editor-blocks/\` | … |`. */
const AREA_ROW = /^\|\s*([A-Z]{3})\s*\|\s*`([^`]+)`/gm

/**
 * A fenced block is prose about the shape of an entry, not an entry: the template in 00-README shows a
 * heading inside one, and that heading must not be read as a definition. Characters are blanked rather
 * than removed so every line number a finding reports still points at the real line.
 */
export function withoutFences(text: string): string {
  return text.replace(/^```[\s\S]*?^```/gm, (block) => block.replace(/[^\n]/g, ' '))
}

function statusOf(mark: string): EntryStatus {
  if (mark === 'x') return 'ticked'
  if (mark === '~') return 'partial'
  return 'open'
}

/** The area-prefix → folder map the spec states about itself, read from its own README table. */
export function areaMapFrom(readme: string): Map<string, string> {
  const map = new Map<string, string>()
  for (const match of readme.matchAll(AREA_ROW)) {
    const prefix = match[1]
    const folder = match[2]
    if (prefix && folder) map.set(prefix, folder.replace(/^\.?\//, '').replace(/\/+$/, ''))
  }
  return map
}

/** The labels an entry body carries, in either documented shape. */
export function fieldsIn(body: string): readonly string[] {
  const found = new Set<string>()
  for (const match of body.matchAll(TEMPLATE_LABEL)) {
    const label = match[1]
    if (label) found.add(label.trim().toLowerCase())
  }
  for (const match of body.matchAll(BULLET_LABEL)) {
    const label = match[1]
    if (label) found.add(label.trim().replace(/:$/, '').toLowerCase().replace(/\s+/g, ' '))
  }
  return [...found]
}

/** Ids named on the entry's `Depends on:` line(s); `none` and dashes name nothing. */
export function depsIn(body: string): readonly string[] {
  const out: string[] = []
  for (const match of body.matchAll(/Depends on\s*:\s*([^\n]*)/g)) {
    const rest = match[1] ?? ''
    for (const id of rest.matchAll(/[A-Z]{3}-\d{3,4}(?:\.\d+)*/g)) {
      if (id[0]) out.push(id[0])
    }
  }
  return out
}

function shapeOf(body: string, fields: readonly string[]): EntryShape {
  if (BULLET_LABEL.test(body)) {
    BULLET_LABEL.lastIndex = 0
    return 'bullet'
  }
  BULLET_LABEL.lastIndex = 0
  if (fields.some((field) => REQUIRED_FIELDS.template.includes(field))) return 'template'
  return 'unknown'
}

/** Every entry the tree defines, in file order. A definition is a heading that carries an id. */
export function parseEntries(docs: readonly RegistryDoc[]): readonly SpecEntry[] {
  const entries: SpecEntry[] = []
  for (const doc of docs) {
    const lines = withoutFences(doc.text).split('\n')
    let start = -1
    let head: RegExpExecArray | null = null
    const flush = (end: number): void => {
      if (start < 0 || !head) return
      const body = lines.slice(start, end).join('\n')
      const fields = fieldsIn(body)
      entries.push({
        id: head[1] ?? '',
        path: doc.path,
        line: start + 1,
        status: statusOf(head[2] ?? ' '),
        title: (head[3] ?? '').trim(),
        shape: shapeOf(body, fields),
        fields,
        deps: depsIn(body),
      })
    }
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index] ?? ''
      const match = ENTRY_HEADING.exec(line)
      if (match) {
        flush(index)
        start = index + 1
        head = match
      } else if (start >= 0 && ANY_HEADING.test(line)) {
        flush(index)
        start = -1
        head = null
      }
    }
    flush(lines.length)
  }
  return entries
}

/** Every ADR in `docs/adr`, by file name; `path` is relative to `docs/`. */
export function parseAdrs(docs: readonly RegistryDoc[]): readonly AdrRecord[] {
  const adrs: AdrRecord[] = []
  for (const doc of docs) {
    const name = /(\d{4})-[^/]+\.md$/.exec(doc.path)
    if (!name?.[1]) continue
    const lines = doc.text.split('\n')
    let title = ''
    let titleLine = 1
    let status: string | null = null
    let date: string | null = null
    const sections: string[] = []
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index] ?? ''
      if (!title) {
        const heading = /^#\s+(.*)$/.exec(line)
        if (heading?.[1]) {
          title = heading[1].trim()
          titleLine = index + 1
        }
        continue
      }
      const statusMatch = ADR_STATUS.exec(line)
      if (statusMatch?.[1]) status = statusMatch[1]
      const dateMatch = ADR_DATE.exec(line)
      if (dateMatch?.[1]) date = dateMatch[1]
      const section = /^##\s+(.*)$/.exec(line)
      if (section?.[1]) sections.push(section[1].trim().toLowerCase())
    }
    adrs.push({
      number: Number(name[1]),
      path: doc.path,
      line: titleLine,
      title,
      status,
      date,
      sections,
    })
  }
  return adrs.sort((left, right) => left.number - right.number)
}

/** Numbers that appear in the ADR index table, so a file without a row is visible. */
export function adrIndexNumbers(index: string): ReadonlySet<number> {
  const numbers = new Set<number>()
  for (const match of index.matchAll(/\[(\d{4})\]\(/g)) {
    if (match[1]) numbers.add(Number(match[1]))
  }
  return numbers
}

/**
 * Relative links in a docs index that do not resolve against the paths the caller supplied.
 * `docs` carries the tree the caller read - the spec folder, while a checkout had one - and `extra`
 * carries every other file the index may point at, as paths relative to `docs/`.
 */
export function brokenIndexLinks(
  index: string,
  base: string,
  known: ReadonlySet<string>,
): readonly { target: string; line: number }[] {
  const broken: { target: string; line: number }[] = []
  const lines = index.split('\n')
  for (let number = 0; number < lines.length; number += 1) {
    const line = lines[number] ?? ''
    for (const match of line.matchAll(INDEX_LINK)) {
      const target = match[1]
      if (!target || target.startsWith('http') || target.startsWith('mailto:')) continue
      // Links that climb out of docs/ point at repo-root files; this check is scoped to the docs tree.
      if (target.startsWith('../')) continue
      const resolved = resolveRegistryLink(base, target)
      if (!known.has(resolved)) broken.push({ target: resolved, line: number + 1 })
    }
  }
  return broken
}

/** `adr/0001-x.md` from base `docs/README.md` resolves to `adr/0001-x.md`. */
export function resolveRegistryLink(base: string, target: string): string {
  const from = base.split('/').slice(0, -1)
  const parts = [...from, ...target.split('/')]
  const out: string[] = []
  for (const part of parts) {
    if (part === '' || part === '.') continue
    if (part === '..') out.pop()
    else out.push(part)
  }
  return out.join('/')
}

function cycleNodes(edges: ReadonlyMap<string, readonly string[]>): readonly string[][] {
  const cycles: string[][] = []
  const state = new Map<string, 'visiting' | 'done'>()
  const stack: string[] = []
  const walk = (node: string): void => {
    const seen = state.get(node)
    if (seen === 'done') return
    if (seen === 'visiting') {
      const at = stack.indexOf(node)
      if (at >= 0) cycles.push([...stack.slice(at), node])
      return
    }
    state.set(node, 'visiting')
    stack.push(node)
    for (const next of edges.get(node) ?? []) walk(next)
    stack.pop()
    state.set(node, 'done')
  }
  for (const node of edges.keys()) walk(node)
  return cycles
}

export interface RegistryInput {
  /** The spec pages as the caller read them, paths relative to the folder they came from. */
  readonly specFiles: readonly RegistryDoc[]
  /** `docs/adr/*.md`, paths relative to `docs`. */
  readonly adrFiles: readonly RegistryDoc[]
  /** `docs/adr/README.md`. */
  readonly adrIndex: string
  /** `docs/README.md`. */
  readonly docsIndex: string
  /** Every path under `docs/`, relative to `docs/`, for the docs-index link check. */
  readonly docsPaths?: ReadonlySet<string>
}

/** Run every rule over a tree and return the entries, the ADRs, the problems and the counts. */
export function analyseRegistry(input: RegistryInput): RegistryAnalysis {
  const problems: RegistryProblem[] = []
  const entries = parseEntries(input.specFiles)
  const readme = input.specFiles.find((doc) => doc.path === '00-README.md')?.text ?? ''
  const areas = areaMapFrom(readme)

  // `00-README.md` carries the template example and the area table; its entries illustrate the shape
  // rather than name work, so the per-entry rules skip it. Its area table is read above.
  const illustrative = (entry: SpecEntry): boolean => entry.path.startsWith('00-')

  const byId = new Map<string, SpecEntry>()
  for (const entry of entries) {
    if (illustrative(entry)) continue
    const first = byId.get(entry.id)
    if (first) {
      problems.push({
        kind: 'duplicate-id',
        severity: 'block',
        path: entry.path,
        line: entry.line,
        id: entry.id,
        detail: `already defined at ${first.path}:${first.line}`,
        params: { first: `${first.path}:${first.line}` },
      })
    } else {
      byId.set(entry.id, entry)
    }

    const folder = areas.get(entry.id.slice(0, 3))
    if (!folder) {
      problems.push({
        kind: 'unknown-prefix',
        severity: 'block',
        path: entry.path,
        line: entry.line,
        id: entry.id,
        detail: `area ${entry.id.slice(0, 3)} is not in the id-scheme table`,
        params: { area: entry.id.slice(0, 3) },
      })
    } else if (!entry.path.startsWith(`${folder}/`)) {
      problems.push({
        kind: 'wrong-folder',
        severity: 'block',
        path: entry.path,
        line: entry.line,
        id: entry.id,
        detail: `area ${entry.id.slice(0, 3)} belongs in ${folder}/`,
        params: { area: entry.id.slice(0, 3), folder },
      })
    }

    if (entry.id.includes('.')) {
      const parentId = entry.id.slice(0, entry.id.lastIndexOf('.'))
      if (!entries.some((other) => other.id === parentId)) {
        problems.push({
          kind: 'missing-parent',
          severity: 'block',
          path: entry.path,
          line: entry.line,
          id: entry.id,
          detail: `parent ${parentId} is not defined`,
          params: { parent: parentId },
        })
      }
    }

    if (entry.shape === 'unknown') {
      problems.push({
        kind: 'unknown-shape',
        severity: 'warn',
        path: entry.path,
        line: entry.line,
        id: entry.id,
        detail: 'body follows neither documented entry shape',
        params: {},
      })
    } else {
      for (const field of REQUIRED_FIELDS[entry.shape]) {
        if (!entry.fields.includes(field)) {
          problems.push({
            kind: 'missing-field',
            severity: 'warn',
            path: entry.path,
            line: entry.line,
            id: entry.id,
            detail: `${entry.shape} entry has no "${field}:"`,
            params: { shape: entry.shape, field },
          })
        }
      }
    }
  }

  // A parent box is ticked only when every child is ticked (00-README, "How to pick up a feature").
  const children = new Map<string, SpecEntry[]>()
  for (const entry of entries) {
    if (!entry.id.includes('.')) continue
    const parentId = entry.id.slice(0, entry.id.lastIndexOf('.'))
    const list = children.get(parentId)
    if (list) list.push(entry)
    else children.set(parentId, [entry])
  }
  for (const [parentId, list] of children) {
    const parent = byId.get(parentId)
    if (!parent || parent.status !== 'ticked') continue
    const open = list.filter((child) => child.status !== 'ticked')
    if (open.length === 0) continue
    problems.push({
      kind: 'parent-ticked-child-open',
      severity: 'block',
      path: parent.path,
      line: parent.line,
      id: parent.id,
      detail: `${open.length} child ${open.length === 1 ? 'entry is' : 'entries are'} not ticked: ${open
        .slice(0, 5)
        .map((child) => child.id)
        .join(', ')}`,
      params: {
        count: open.length,
        children: open
          .slice(0, 5)
          .map((child) => child.id)
          .join(', '),
      },
    })
  }

  // Dependencies name entries that exist, never themselves, and never form a cycle.
  const edges = new Map<string, readonly string[]>()
  for (const entry of entries) {
    edges.set(entry.id, entry.deps)
    for (const dep of entry.deps) {
      if (dep === entry.id) {
        problems.push({
          kind: 'self-dependency',
          severity: 'block',
          path: entry.path,
          line: entry.line,
          id: entry.id,
          detail: 'depends on itself',
          params: {},
        })
      } else if (!byId.has(dep)) {
        problems.push({
          kind: 'dangling-dependency',
          severity: 'block',
          path: entry.path,
          line: entry.line,
          id: entry.id,
          detail: `depends on ${dep}, which is not defined`,
          params: { dependency: dep },
        })
      }
    }
  }
  const cycles = cycleNodes(edges)
  for (const cycle of cycles) {
    const first = byId.get(cycle[0] ?? '')
    problems.push({
      kind: 'dependency-cycle',
      severity: 'block',
      path: first?.path ?? '',
      line: first?.line ?? 0,
      id: cycle[0] ?? null,
      detail: cycle.join(' → '),
      params: { cycle: cycle.join(' → ') },
    })
  }

  const adrs = parseAdrs(input.adrFiles)
  const listed = adrIndexNumbers(input.adrIndex)
  const seenNumbers = new Set<number>()
  for (const adr of adrs) {
    if (seenNumbers.has(adr.number)) {
      problems.push({
        kind: 'adr-number-duplicate',
        severity: 'block',
        path: adr.path,
        line: adr.line,
        id: String(adr.number).padStart(4, '0'),
        detail: `number ${adr.number} is used by more than one record`,
        params: { number: String(adr.number).padStart(4, '0') },
      })
    }
    seenNumbers.add(adr.number)
    const headingNumber = /^(\d{4})\./.exec(adr.title)?.[1]
    if (!headingNumber || Number(headingNumber) !== adr.number) {
      problems.push({
        kind: 'adr-heading-mismatch',
        severity: 'block',
        path: adr.path,
        line: adr.line,
        id: String(adr.number).padStart(4, '0'),
        detail: `heading reads "${adr.title}", file name says ${adr.number}`,
        params: { heading: adr.title, number: String(adr.number).padStart(4, '0') },
      })
    }
    if (!adr.status || !ADR_STATUS_OK.test(adr.status)) {
      problems.push({
        kind: 'adr-status-invalid',
        severity: 'block',
        path: adr.path,
        line: adr.line,
        id: String(adr.number).padStart(4, '0'),
        detail: adr.status
          ? `status "${adr.status}" is not in the template vocabulary`
          : 'no Status line',
        params: { status: adr.status ?? '' },
      })
    }
    if (!adr.date) {
      problems.push({
        kind: 'adr-missing-date',
        severity: 'warn',
        path: adr.path,
        line: adr.line,
        id: String(adr.number).padStart(4, '0'),
        detail: 'no Date line',
        params: {},
      })
    }
    for (const section of ADR_SECTIONS) {
      if (!adr.sections.includes(section)) {
        problems.push({
          kind: 'adr-missing-section',
          severity: 'block',
          path: adr.path,
          line: adr.line,
          id: String(adr.number).padStart(4, '0'),
          detail: `no "## ${section}" section`,
          params: { section },
        })
      }
    }
    if (!listed.has(adr.number)) {
      problems.push({
        kind: 'adr-missing-from-index',
        severity: 'block',
        path: adr.path,
        line: adr.line,
        id: String(adr.number).padStart(4, '0'),
        detail: 'no row in docs/adr/README.md',
        params: {},
      })
    }
  }
  for (let number = 1; number <= adrs.length; number += 1) {
    if (!seenNumbers.has(number)) {
      problems.push({
        kind: 'adr-number-gap',
        severity: 'block',
        path: 'adr',
        line: 0,
        id: String(number).padStart(4, '0'),
        detail: `no ADR numbered ${number}; numbering is contiguous from 0001`,
        params: { number: String(number).padStart(4, '0') },
      })
    }
  }

  const known = input.docsPaths ?? new Set<string>()
  const broken = brokenIndexLinks(input.docsIndex, 'README.md', known)
  for (const link of broken) {
    problems.push({
      kind: 'docs-index-broken-link',
      severity: 'block',
      path: 'README.md',
      line: link.line,
      id: null,
      detail: `link target ${link.target} does not exist`,
      params: { target: link.target },
    })
  }

  const counts: RegistryCounts = {
    specFiles: input.specFiles.length,
    entries: entries.length,
    templateEntries: entries.filter((entry) => entry.shape === 'template').length,
    bulletEntries: entries.filter((entry) => entry.shape === 'bullet').length,
    unknownShapeEntries: entries.filter((entry) => entry.shape === 'unknown').length,
    ticked: entries.filter((entry) => entry.status === 'ticked').length,
    partial: entries.filter((entry) => entry.status === 'partial').length,
    open: entries.filter((entry) => entry.status === 'open').length,
    dependencies: entries.reduce((total, entry) => total + entry.deps.length, 0),
    danglingDependencies: problems.filter((problem) => problem.kind === 'dangling-dependency')
      .length,
    dependencyCycles: cycles.length,
    unknownPrefix: problems.filter((problem) => problem.kind === 'unknown-prefix').length,
    wrongFolder: problems.filter((problem) => problem.kind === 'wrong-folder').length,
    missingParent: problems.filter((problem) => problem.kind === 'missing-parent').length,
    parentChildContradictions: problems.filter(
      (problem) => problem.kind === 'parent-ticked-child-open',
    ).length,
    missingFields: problems.filter((problem) => problem.kind === 'missing-field').length,
    adrs: adrs.length,
    adrProblems: problems.filter((problem) => problem.kind.startsWith('adr-')).length,
    docsIndexLinks: [...input.docsIndex.matchAll(INDEX_LINK)].length,
    docsIndexBroken: broken.length,
  }

  return { entries, adrs, problems, counts }
}

/** Counts that may not grow without the baseline being raised on purpose. */
export const RATCHETED: readonly (keyof RegistryCounts)[] = [
  'unknownShapeEntries',
  'danglingDependencies',
  'dependencyCycles',
  'unknownPrefix',
  'wrongFolder',
  'missingParent',
  'parentChildContradictions',
  'missingFields',
  'adrProblems',
  'docsIndexBroken',
]

/** Which ratcheted counts grew past the baseline, with the numbers a reader needs to see why. */
export function registryGrowthSinceCounts(
  analysis: RegistryAnalysis,
  baseline: RegistryCounts,
): readonly { key: keyof RegistryCounts; was: number; now: number }[] {
  const grown: { key: keyof RegistryCounts; was: number; now: number }[] = []
  for (const key of RATCHETED) {
    const now = analysis.counts[key]
    const was = baseline[key]
    if (now > was) grown.push({ key, was, now })
  }
  return grown
}

/** The measurement the panel reads: counts plus the lists a reader can click through. */
export interface SpecRegistryArtifact {
  readonly measuredAt: string
  readonly commit: string
  readonly counts: RegistryCounts
  readonly problems: readonly RegistryProblem[]
}

export function buildRegistryArtifact(
  analysis: RegistryAnalysis,
  meta: { measuredAt: string; commit: string },
): SpecRegistryArtifact {
  return {
    measuredAt: meta.measuredAt,
    commit: meta.commit,
    counts: analysis.counts,
    problems: analysis.problems,
  }
}
