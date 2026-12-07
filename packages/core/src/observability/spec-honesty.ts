/**
 * The checks that keep a specification tied to the code it describes (spec 22.22, REL-2401..2404).
 *
 * A spec file is a snapshot: its header names the commit its claims were checked against (rule 1), an
 * id is defined by exactly one heading and cited only when it is defined (REL-2402), a range citation
 * is read at its ends (rule 4), and prose that merely shows the shape of an id is not a citation
 * (rule 5). Everything here is pure text work over the files a caller hands in, so the same checks run
 * over one writer's folder and over the whole spec before a merge (rule 6).
 *
 * Nothing here reads the filesystem: the caller does that, and passes `{ path, text }` pairs, so a
 * fixture in a test is checked exactly the way the real folder is.
 */

/** REL-2401 rule 1: the pin is stated in the same wording in every file, so it is found in one place. */
export const PIN_PATTERN = /^Header:.*?checked at commit ([0-9a-f]{7,40})\b/m

/** An id is a three letter area prefix and a number (REL-2402 rule 1). */
export const ID_PATTERN = /\b[A-Z]{3}-\d{3,4}\b/g

/**
 * A heading is a definition: `### REL-2401 The wording` (REL-2402 rule 1). A dotted sub-feature
 * heading (`### HIS-1170.1 What a change means`) defines its own sub-id and does not redefine the
 * parent, so the number must not be followed by a dot or another digit.
 */
const DEFINITION_HEADING = /^#{1,6}\s+([A-Z]{3}-\d{3,4})(?![\d.])/

/** A range citation such as `REL-401..408`, read at its ends (REL-2402 rule 4). */
const RANGE_CITATION = /\b([A-Z]{3})-(\d{3,4})\s*\.\.\s*(?:([A-Z]{3})-)?(\d{3,4})\b/g

export interface SpecFile {
  readonly path: string
  readonly text: string
}

export interface SpecPin {
  readonly path: string
  /** The commit the file's claims were checked against, or null when the header has no pin. */
  readonly commit: string | null
}

export interface IdDefinition {
  readonly id: string
  readonly path: string
  readonly line: number
}

export interface IdCitation {
  readonly id: string
  readonly path: string
  readonly line: number
}

export interface SpecProblem {
  readonly kind: 'missing-pin' | 'duplicate-definition' | 'dangling-citation' | 'range-end-missing'
  readonly path: string
  readonly line: number
  readonly detail: string
}

export interface SpecAnalysis {
  readonly pins: readonly SpecPin[]
  readonly definitions: readonly IdDefinition[]
  readonly duplicates: readonly IdDefinition[]
  readonly citations: readonly IdCitation[]
  readonly dangling: readonly IdCitation[]
  readonly ranges: readonly {
    readonly from: string
    readonly to: string
    readonly path: string
    readonly line: number
  }[]
  readonly problems: readonly SpecProblem[]
  /** REL-2404: the counts a writer cites, measured rather than estimated. */
  readonly counts: {
    readonly files: number
    readonly pinned: number
    readonly definitions: number
    readonly citations: number
    readonly dangling: number
    readonly duplicates: number
  }
}

/** REL-2401 rule 1: read the pin from a file's header, or null when the wording is missing. */
export function readPin(text: string): string | null {
  const match = PIN_PATTERN.exec(text)
  return match?.[1] ?? null
}

/**
 * REL-2402 rule 5: an id shown inside a code span is prose about the shape of an id, not a citation,
 * so it is dropped before citations are read. Fenced blocks are dropped whole for the same reason.
 */
export function withoutCode(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/[^\n]/g, ' '))
    .replace(/`[^`\n]*`/g, (span) => ' '.repeat(span.length))
}

/**
 * The ids a file defines, by heading. A definition on a line is one definition, whatever it says.
 * A heading inside a fenced block shows the shape of an entry rather than defining one, so fences are
 * dropped here the same way rule 5 drops them before citations are read.
 */
export function definitionsIn(file: SpecFile): readonly IdDefinition[] {
  const found: IdDefinition[] = []
  const lines = withoutCode(file.text).split('\n')
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? ''
    const match = DEFINITION_HEADING.exec(line)
    if (match?.[1]) found.push({ id: match[1], path: file.path, line: index + 1 })
  }
  return found
}

/** The ids a file cites, excluding its own definition headings and anything inside a code span. */
export function citationsIn(file: SpecFile): readonly IdCitation[] {
  const found: IdCitation[] = []
  const lines = withoutCode(file.text).split('\n')
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? ''
    if (DEFINITION_HEADING.test(line)) continue
    for (const match of line.matchAll(ID_PATTERN)) {
      if (match[0]) found.push({ id: match[0], path: file.path, line: index + 1 })
    }
  }
  return found
}

/** The range citations in a file, so their ends can be checked rather than the range (rule 4). */
export function rangesIn(file: SpecFile): readonly {
  from: string
  to: string
  path: string
  line: number
}[] {
  const found: { from: string; to: string; path: string; line: number }[] = []
  const lines = withoutCode(file.text).split('\n')
  for (let index = 0; index < lines.length; index += 1) {
    for (const match of (lines[index] ?? '').matchAll(RANGE_CITATION)) {
      const [, prefix, from, toPrefix, to] = match
      if (!prefix || !from || !to) continue
      found.push({
        from: `${prefix}-${from}`,
        to: `${toPrefix ?? prefix}-${to}`,
        path: file.path,
        line: index + 1,
      })
    }
  }
  return found
}

/**
 * REL-2401, REL-2402 and REL-2404 together: every pin read, every definition found once, every
 * citation resolved, and the counts measured rather than estimated.
 */
export function analyseSpec(files: readonly SpecFile[]): SpecAnalysis {
  const pins = files.map((file) => ({ path: file.path, commit: readPin(file.text) }))
  const definitions = files.flatMap((file) => definitionsIn(file))
  const citations = files.flatMap((file) => citationsIn(file))
  const ranges = files.flatMap((file) => rangesIn(file))

  const defined = new Map<string, IdDefinition>()
  const duplicates: IdDefinition[] = []
  for (const definition of definitions) {
    if (defined.has(definition.id)) duplicates.push(definition)
    else defined.set(definition.id, definition)
  }

  const dangling = citations.filter((citation) => !defined.has(citation.id))

  const problems: SpecProblem[] = []
  for (const pin of pins) {
    if (!pin.commit) {
      problems.push({
        kind: 'missing-pin',
        path: pin.path,
        line: 1,
        detail: 'the header does not name the commit its claims were checked against',
      })
    }
  }
  for (const duplicate of duplicates) {
    problems.push({
      kind: 'duplicate-definition',
      path: duplicate.path,
      line: duplicate.line,
      detail: `${duplicate.id} is defined more than once`,
    })
  }
  for (const citation of dangling) {
    problems.push({
      kind: 'dangling-citation',
      path: citation.path,
      line: citation.line,
      detail: `${citation.id} is cited but never defined`,
    })
  }
  for (const range of ranges) {
    for (const end of [range.from, range.to]) {
      if (!defined.has(end)) {
        problems.push({
          kind: 'range-end-missing',
          path: range.path,
          line: range.line,
          detail: `the range ${range.from}..${range.to} names ${end}, which is never defined`,
        })
      }
    }
  }

  return {
    pins,
    definitions,
    duplicates,
    citations,
    dangling,
    ranges,
    problems,
    counts: {
      files: files.length,
      pinned: pins.filter((pin) => pin.commit !== null).length,
      definitions: definitions.length,
      citations: citations.length,
      dangling: dangling.length,
      duplicates: duplicates.length,
    },
  }
}

/** REL-2402 rule 3: a failure names the citing file and the missing id, so a reader can go there. */
export function describeProblems(problems: readonly SpecProblem[]): readonly string[] {
  return problems.map(
    (problem) => `${problem.path}:${problem.line}: ${problem.kind}: ${problem.detail}`,
  )
}

/** REL-2401 rule 3: a pin is only a pin if the commit exists, and the caller resolves it. */
export function unresolvedPins(
  analysis: SpecAnalysis,
  commitExists: (commit: string) => boolean,
): readonly SpecPin[] {
  return analysis.pins.filter((pin) => pin.commit !== null && !commitExists(pin.commit))
}

/** REL-2403 rule 7: a finding carries the path or module the search looked at, not only a negative. */
export function findingsWithoutAPath(text: string): readonly number[] {
  const lines = text.split('\n')
  const bare: number[] = []
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? ''
    if (!/not found|no .* was found|does not exist/i.test(line)) continue
    const namesAPath = /`[^`]+`|packages\/|apps\/|docs\//.test(line)
    if (!namesAPath) bare.push(index + 1)
  }
  return bare
}

/**
 * REL-2404 with a surface: the same analysis, written down once, so a screen and a test read one
 * number instead of computing two. The artifact is produced by the check that fails on growth
 * (`UPDATE_SPEC_HONESTY=1`), carries the commit and the instant it measured, and is the only thing a
 * reader needs to see how the spec stands.
 */
export interface SpecHonestyArtifact {
  readonly measuredAt: string
  readonly commit: string
  readonly counts: SpecAnalysis['counts']
  readonly dangling: readonly IdCitation[]
  readonly duplicates: readonly IdDefinition[]
  readonly unpinned: readonly { readonly path: string }[]
}

export function buildArtifact(
  files: readonly SpecFile[],
  meta: { readonly measuredAt: string; readonly commit: string },
): SpecHonestyArtifact {
  const analysis = analyseSpec(files)
  return {
    measuredAt: meta.measuredAt,
    commit: meta.commit,
    counts: analysis.counts,
    dangling: analysis.dangling,
    duplicates: analysis.duplicates,
    unpinned: analysis.pins.filter((pin) => pin.commit === null).map((pin) => ({ path: pin.path })),
  }
}

/**
 * The same growth check against the recorded counts alone, which is what the baseline file holds.
 * Kept beside `growthSinceArtifact` so the two cannot say different things about the same comparison.
 */
export function growthSinceCounts(
  analysis: SpecAnalysis,
  counts: SpecAnalysis['counts'],
  root: string,
): readonly SpecProblem[] {
  return growthSinceArtifact(
    analysis,
    {
      measuredAt: '',
      commit: '',
      counts,
      dangling: [],
      duplicates: [],
      unpinned: [],
    },
    root,
  )
}

/**
 * A growth check that reads a written artifact rather than a constant, so the two cannot drift.
 *
 * `root` is the tree the analysis was measured over, and it is what a finding names. The record this
 * compares against was measured over the spec folder, which main no longer has (removed in `97ddee9`;
 * `docs/spec-inventory.md` is its record), so the caller names the tree it did measure: a finding that
 * points at a path no checkout has is a line a reader cannot go to.
 */
export function growthSinceArtifact(
  analysis: SpecAnalysis,
  artifact: SpecHonestyArtifact,
  root: string,
): readonly SpecProblem[] {
  const problems: SpecProblem[] = []
  if (analysis.counts.dangling > artifact.counts.dangling) {
    problems.push({
      kind: 'dangling-citation',
      path: root,
      line: 0,
      detail: `dangling citations grew from ${artifact.counts.dangling} to ${analysis.counts.dangling}`,
    })
  }
  if (analysis.counts.duplicates > artifact.counts.duplicates) {
    problems.push({
      kind: 'duplicate-definition',
      path: root,
      line: 0,
      detail: `duplicate definitions grew from ${artifact.counts.duplicates} to ${analysis.counts.duplicates}`,
    })
  }
  return problems
}
