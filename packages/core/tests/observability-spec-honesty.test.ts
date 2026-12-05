import { describe, expect, it } from 'vitest'

import {
  analyseSpec,
  citationsIn,
  definitionsIn,
  describeProblems,
  findingsWithoutAPath,
  rangesIn,
  readPin,
  unresolvedPins,
  withoutCode,
  type SpecFile,
} from '../src/observability/spec-honesty'

const file = (path: string, text: string): SpecFile => ({ path, text })

const pinned = (body: string) =>
  `# 22.01 Something\n\nHeader: repo checked at commit 37105ab. Template: x.\n\n${body}`

describe('REL-2401 every file names the commit it was checked against', () => {
  it('reads the pin from the header wording', () => {
    expect(readPin(pinned('### REL-101 A thing\n'))).toBe('37105ab')
  })

  it('reports a file whose header has no pin', () => {
    const analysis = analyseSpec([file('a.md', '# 22.01 No pin here\n')])
    expect(analysis.counts.pinned).toBe(0)
    expect(analysis.problems.map((problem) => problem.kind)).toContain('missing-pin')
  })

  it('counts a pinned file as pinned', () => {
    const analysis = analyseSpec([file('a.md', pinned('### REL-101 A thing\n'))])
    expect(analysis.counts.pinned).toBe(1)
    expect(analysis.problems).toEqual([])
  })

  it('does not accept a pin written in different wording', () => {
    expect(readPin('# x\n\nChecked against 37105ab\n')).toBeNull()
  })

  it('resolves a pin through the caller, so a mistyped hash fails rather than reading as current', () => {
    const analysis = analyseSpec([file('a.md', pinned('### REL-101 A thing\n'))])
    expect(unresolvedPins(analysis, () => true)).toEqual([])
    expect(unresolvedPins(analysis, () => false)).toHaveLength(1)
  })
})

describe('REL-2402 an id is defined once and cited only when defined', () => {
  it('reads definitions from headings only', () => {
    const text = pinned('### REL-101 A thing\n- cites REL-102 in prose\n### REL-102 Another\n')
    const found = definitionsIn(file('a.md', text))
    expect(found.map((definition) => definition.id)).toEqual(['REL-101', 'REL-102'])
    expect(found[0]?.line).toBe(5)
  })

  it('does not read a definition out of a fenced example', () => {
    const text = pinned('```\n### REL-101 A thing\n```\n\n### REL-102 Another\n')
    const found = definitionsIn(file('a.md', text))
    expect(found.map((definition) => definition.id)).toEqual(['REL-102'])
  })

  it('fails a duplicate definition even when the texts agree', () => {
    const analysis = analyseSpec([
      file('a.md', pinned('### REL-101 A thing\n')),
      file('b.md', pinned('### REL-101 A thing\n')),
    ])
    expect(analysis.counts.duplicates).toBe(1)
    expect(analysis.problems[0]?.kind).toBe('duplicate-definition')
  })

  it('names the citing file and the missing id for a dangling citation', () => {
    const analysis = analyseSpec([file('a.md', pinned('### REL-101 A thing\n- see REL-999\n'))])
    expect(analysis.counts.dangling).toBe(1)
    const described = describeProblems(analysis.problems)
    expect(described[0]).toContain('a.md:6')
    expect(described[0]).toContain('REL-999')
  })

  it('reads a range at its ends rather than the whole range', () => {
    const text = pinned('### REL-101 A\n### REL-108 B\n- see REL-101..108\n')
    const ranges = rangesIn(file('a.md', text))
    expect(ranges).toHaveLength(1)
    expect(analyseSpec([file('a.md', text)]).problems).toEqual([])
  })

  it('fails a range whose end is not defined', () => {
    const text = pinned('### REL-101 A\n- see REL-101..108\n')
    const analysis = analyseSpec([file('a.md', text)])
    expect(analysis.problems.map((problem) => problem.kind)).toContain('range-end-missing')
  })

  it('does not cry wolf over an id shape shown in a code span', () => {
    const text = pinned('### REL-101 A\n- the prefix `REL-` and `REL-999` in a code span\n')
    expect(withoutCode(text)).not.toContain('REL-999')
    expect(citationsIn(file('a.md', text)).map((citation) => citation.id)).toEqual([])
  })

  it('drops fenced blocks whole', () => {
    const text = pinned('### REL-101 A\n```\nREL-999 in a fence\n```\n')
    expect(analyseSpec([file('a.md', text)]).counts.dangling).toBe(0)
  })
})

describe('REL-2403 an absence is a finding with the search that established it', () => {
  it('flags a finding that names no path', () => {
    expect(findingsWithoutAPath('No readiness check was found.\n')).toEqual([1])
  })

  it('accepts a finding that names the module the search looked at', () => {
    expect(
      findingsWithoutAPath('No readiness check was found in `apps/server/src/index.ts`.\n'),
    ).toEqual([])
  })
})

describe('REL-2404 counts are measured rather than estimated', () => {
  it('counts files, pins, definitions, citations and both kinds of failure', () => {
    const analysis = analyseSpec([
      file('a.md', pinned('### REL-101 A\n- cites REL-102\n')),
      file('b.md', pinned('### REL-102 B\n- cites REL-101 and REL-404\n')),
      file('c.md', '# no pin\n'),
    ])
    expect(analysis.counts).toEqual({
      files: 3,
      pinned: 2,
      definitions: 2,
      citations: 3,
      dangling: 1,
      duplicates: 0,
    })
  })
})
