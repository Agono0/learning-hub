/**
 * The registry rules, one fixture per rule.
 *
 * Each case is the smallest tree that can show the rule firing, and the assertion names the problem
 * the rule is for. A rule that stopped firing would leave its test green only if the fixture stopped
 * being a counter-example, so every fixture is written to fail the rule it targets.
 */
import { describe, expect, it } from 'vitest'

import { ar, en } from '../src/i18n/catalogs/lanes/l3-designer-settings'

import {
  REQUIRED_FIELDS,
  adrIndexNumbers,
  analyseRegistry,
  areaMapFrom,
  brokenIndexLinks,
  buildRegistryArtifact,
  depsIn,
  fieldsIn,
  registryGrowthSinceCounts,
  parseAdrs,
  parseEntries,
  resolveRegistryLink,
  type RegistryCounts,
  type RegistryDoc,
} from '../src/observability/spec-registry'

const README = `# Product spec

| Prefix | Folder                        | Scope      |
| ------ | ----------------------------- | ---------- |
| BLK    | \`02-editor-blocks/\`           | Blocks     |
| DBS    | \`03-databases/\`               | Databases  |
`

const ADR_INDEX = `# Architecture Decision Records

| #                                       | Decision | Status   |
| --------------------------------------- | -------- | -------- |
| [0001](0001-one-codebase.md)            | One      | Accepted |
`

function adr(number: number, status = 'Accepted', sections = ['Context', 'Decision', 'Consequences']): RegistryDoc {
  return {
    path: `adr/${String(number).padStart(4, '0')}-record.md`,
    text: [
      `# ${String(number).padStart(4, '0')}. A decision`,
      '',
      `- Status: ${status}`,
      '- Date: 2026-11-05',
      '',
      ...sections.flatMap((section) => [`## ${section}`, '', 'Text.', '']),
    ].join('\n'),
  }
}

function tree(
  entries: string,
  path = '02-editor-blocks/01-block-model.md',
): {
  specFiles: RegistryDoc[]
  adrFiles: RegistryDoc[]
  adrIndex: string
  docsIndex: string
  docsPaths: Set<string>
} {
  return {
    specFiles: [
      { path: '00-README.md', text: README },
      { path, text: entries },
    ],
    adrFiles: [adr(1)],
    adrIndex: ADR_INDEX,
    docsIndex: '# Docs\n\n- [ADR](adr/README.md)\n',
    docsPaths: new Set(['adr/README.md', 'README.md']),
  }
}

const template = (id: string, mark = ' ', title = 'A feature'): string =>
  [
    `### ${id} [${mark}] ${title}`,
    '',
    'Source: Notion',
    'Priority: P1 Effort: S Depends on: none',
    'Existing code: none',
    'Summary: what it is for.',
    'Acceptance:',
    '- It works.',
  ].join('\n')

const bullet = (id: string, mark = ' '): string =>
  [
    `### ${id} [${mark}] A feature`,
    '',
    '- **Parent / sub-features:** none.',
    '- **What it does:** the behaviour, in one paragraph.',
    '- **Rules and edge cases:**',
    '  1. A rule.',
  ].join('\n')

describe('the area table the spec states about itself', () => {
  it('reads prefix and folder from the README table, not from a copy in code', () => {
    const map = areaMapFrom(README)
    expect(map.get('BLK')).toBe('02-editor-blocks')
    expect(map.get('DBS')).toBe('03-databases')
    expect(map.get('NOPE')).toBeUndefined()
  })
})

describe('entry parsing', () => {
  it('reads the documented template shape with its status and fields', () => {
    const [entry] = parseEntries([{ path: '02-editor-blocks/a.md', text: template('BLK-001') }])
    expect(entry).toMatchObject({ id: 'BLK-001', status: 'open', shape: 'template' })
    for (const field of REQUIRED_FIELDS.template) expect(entry?.fields).toContain(field)
  })

  it('reads the second shape in use (bold bullet labels) as its own shape', () => {
    const [entry] = parseEntries([{ path: '05-linking-knowledge/a.md', text: bullet('KNW-1070') }])
    expect(entry?.shape).toBe('bullet')
    expect(entry?.fields).toContain('what it does')
  })

  it('keeps every checkbox mark from the legend', () => {
    const entries = parseEntries([
      {
        path: '02-editor-blocks/a.md',
        text: `${template('BLK-001', 'x')}\n\n${template('BLK-002', '~')}\n\n${template('BLK-003')}`,
      },
    ])
    expect(entries.map((entry) => entry.status)).toEqual(['ticked', 'partial', 'open'])
  })

  it('ends an entry at the next heading of any level, so fields do not leak across entries', () => {
    const entries = parseEntries([
      {
        path: '02-editor-blocks/a.md',
        text: '### BLK-001 [ ] A\n\nSource: x\n\n## Unrelated\n\nProse only.\n\n### BLK-002 [ ] B\n\nPriority: P1\n',
      },
    ])
    expect(entries).toHaveLength(2)
    expect(entries[0]?.fields).toEqual(['source'])
    expect(entries[1]?.fields).toEqual(['priority'])
  })

  it('reads dependencies as ids, and treats "none" as naming nothing', () => {
    expect(depsIn('Priority: P0 Effort: L Depends on: BLK-001, BLK-005')).toEqual(['BLK-001', 'BLK-005'])
    expect(depsIn('Depends on: none')).toEqual([])
    expect(depsIn('Depends on: —')).toEqual([])
  })

  it('reads a field label that shares a line with another label', () => {
    expect(fieldsIn('Priority: P1  Effort: S  Depends on: BLK-001')).toEqual(
      expect.arrayContaining(['priority', 'effort', 'depends on']),
    )
  })
})

describe('the registry rules', () => {
  it('blocks an id defined twice', () => {
    const analysis = analyseRegistry(
      tree(`${template('BLK-001')}\n\n${template('BLK-001')}`),
    )
    expect(analysis.problems.map((problem) => problem.kind)).toContain('duplicate-id')
    expect(analysis.counts.entries).toBe(2)
  })

  it('blocks an area prefix the id-scheme table does not list', () => {
    const analysis = analyseRegistry(tree(template('TSK-001')))
    const problem = analysis.problems.find((entry) => entry.kind === 'unknown-prefix')
    expect(problem?.detail).toContain('TSK')
    expect(analysis.counts.unknownPrefix).toBe(1)
  })

  it('blocks an entry filed in a folder its area does not own', () => {
    const analysis = analyseRegistry(tree(template('DBS-001'), '02-editor-blocks/01-block-model.md'))
    const problem = analysis.problems.find((entry) => entry.kind === 'wrong-folder')
    expect(problem?.detail).toContain('03-databases')
  })

  it('blocks a sub-feature whose parent is not defined', () => {
    const analysis = analyseRegistry(tree(template('BLK-900.1')))
    expect(analysis.problems.map((problem) => problem.kind)).toContain('missing-parent')
  })

  it('blocks a parent ticked while a child is still open', () => {
    const analysis = analyseRegistry(
      tree(`${template('BLK-001', 'x')}\n\n${template('BLK-001.1', ' ')}`),
    )
    const problem = analysis.problems.find((entry) => entry.kind === 'parent-ticked-child-open')
    expect(problem?.detail).toContain('BLK-001.1')
    expect(analysis.counts.parentChildContradictions).toBe(1)
  })

  it('allows a parent ticked once every child is ticked', () => {
    const analysis = analyseRegistry(
      tree(`${template('BLK-001', 'x')}\n\n${template('BLK-001.1', 'x')}`),
    )
    expect(analysis.problems.map((problem) => problem.kind)).not.toContain('parent-ticked-child-open')
  })

  it('blocks a dependency on an id that is not defined', () => {
    const analysis = analyseRegistry(
      tree(template('BLK-001').replace('Depends on: none', 'Depends on: BLK-404')),
    )
    const problem = analysis.problems.find((entry) => entry.kind === 'dangling-dependency')
    expect(problem?.detail).toContain('BLK-404')
  })

  it('blocks an entry that depends on itself', () => {
    const analysis = analyseRegistry(
      tree(template('BLK-001').replace('Depends on: none', 'Depends on: BLK-001')),
    )
    expect(analysis.problems.map((problem) => problem.kind)).toContain('self-dependency')
  })

  it('blocks a dependency cycle and names the path it walked', () => {
    const analysis = analyseRegistry(
      tree(
        [
          template('BLK-001').replace('Depends on: none', 'Depends on: BLK-002'),
          template('BLK-002').replace('Depends on: none', 'Depends on: BLK-001'),
        ].join('\n\n'),
      ),
    )
    const problem = analysis.problems.find((entry) => entry.kind === 'dependency-cycle')
    expect(problem?.detail).toBe('BLK-001 → BLK-002 → BLK-001')
    expect(analysis.counts.dependencyCycles).toBe(1)
  })

  it('warns on an entry that follows neither documented shape', () => {
    const analysis = analyseRegistry(tree('### BLK-001 [ ] A feature\n\nJust prose.\n'))
    expect(analysis.problems.find((entry) => entry.kind === 'unknown-shape')?.severity).toBe('warn')
  })

  it('warns on a field the entry shape asks for and the entry does not carry', () => {
    const analysis = analyseRegistry(
      tree(template('BLK-001').replace('Existing code: none\n', '')),
    )
    const problem = analysis.problems.find((entry) => entry.kind === 'missing-field')
    expect(problem?.detail).toContain('existing code')
  })

  it('does not judge the template example that lives in the README', () => {
    const analysis = analyseRegistry({
      specFiles: [{ path: '00-README.md', text: `${README}\n${template('BLK-014')}` }],
      adrFiles: [],
      adrIndex: '',
      docsIndex: '',
    })
    expect(analysis.problems.filter((problem) => problem.severity === 'block')).toEqual([])
  })
})

describe('architecture decision records', () => {
  it('reads the number, status, date and sections of a record', () => {
    const [record] = parseAdrs([adr(3)])
    expect(record).toMatchObject({ number: 3, status: 'Accepted', date: '2026-11-05' })
    expect(record?.sections).toEqual(['context', 'decision', 'consequences'])
  })

  it('blocks a record whose heading number disagrees with its file name', () => {
    const broken = adr(2)
    const analysis = analyseRegistry({
      specFiles: [{ path: '00-README.md', text: README }],
      adrFiles: [{ ...broken, text: broken.text.replace('# 0002.', '# 0007.') }],
      adrIndex: `| [0002](0002-record.md) | x | Accepted |`,
      docsIndex: '',
    })
    expect(analysis.problems.map((problem) => problem.kind)).toContain('adr-heading-mismatch')
  })

  it('blocks a record missing a section the template requires', () => {
    const analysis = analyseRegistry({
      specFiles: [{ path: '00-README.md', text: README }],
      adrFiles: [adr(1, 'Accepted', ['Context', 'Decision'])],
      adrIndex: ADR_INDEX,
      docsIndex: '',
    })
    const problem = analysis.problems.find((entry) => entry.kind === 'adr-missing-section')
    expect(problem?.detail).toContain('consequences')
  })

  it('blocks a status outside the template vocabulary', () => {
    const analysis = analyseRegistry({
      specFiles: [{ path: '00-README.md', text: README }],
      adrFiles: [adr(1, 'Probably fine')],
      adrIndex: ADR_INDEX,
      docsIndex: '',
    })
    expect(analysis.problems.map((problem) => problem.kind)).toContain('adr-status-invalid')
  })

  it('blocks a gap in the numbering', () => {
    const analysis = analyseRegistry({
      specFiles: [{ path: '00-README.md', text: README }],
      adrFiles: [adr(1), adr(3)],
      adrIndex: `| [0001](0001-record.md) | x | Accepted |\n| [0003](0003-record.md) | y | Accepted |`,
      docsIndex: '',
    })
    const gaps = analysis.problems.filter((problem) => problem.kind === 'adr-number-gap')
    expect(gaps).toHaveLength(1)
    expect(gaps[0]?.id).toBe('0002')
  })

  it('blocks a record that is not in its index', () => {
    const analysis = analyseRegistry({
      specFiles: [{ path: '00-README.md', text: README }],
      adrFiles: [adr(1)],
      adrIndex: '# Architecture Decision Records\n\nNo table yet.\n',
      docsIndex: '',
    })
    expect(analysis.problems.map((problem) => problem.kind)).toContain('adr-missing-from-index')
  })

  it('reads the numbers an index lists', () => {
    expect([...adrIndexNumbers(ADR_INDEX)]).toEqual([1])
  })
})

describe('the docs index', () => {
  it('resolves a relative target against the file the link is in', () => {
    expect(resolveRegistryLink('README.md', 'adr/README.md')).toBe('adr/README.md')
    expect(resolveRegistryLink('plans/README.md', '../adr/0001-x.md')).toBe('adr/0001-x.md')
  })

  it('reports a link that points at nothing in the tree', () => {
    const broken = brokenIndexLinks(
      '- [Gone](missing.md)\n- [There](adr/README.md)\n',
      'README.md',
      new Set(['adr/README.md']),
    )
    expect(broken).toEqual([{ target: 'missing.md', line: 1 }])
  })

  it('leaves links that climb out of the docs tree to the caller', () => {
    const broken = brokenIndexLinks('- [Agents](../AGENTS.md)\n', 'README.md', new Set())
    expect(broken).toEqual([])
  })

  it('counts a broken index link as a block', () => {
    const analysis = analyseRegistry({
      specFiles: [{ path: '00-README.md', text: README }],
      adrFiles: [],
      adrIndex: '',
      docsIndex: '- [Gone](missing.md)\n',
      docsPaths: new Set(['README.md']),
    })
    expect(analysis.counts.docsIndexBroken).toBe(1)
    expect(analysis.problems.find((problem) => problem.kind === 'docs-index-broken-link')?.severity).toBe(
      'block',
    )
  })
})

describe('the ratchet', () => {
  const counts = (over: Partial<RegistryCounts> = {}): RegistryCounts => ({
    specFiles: 1,
    entries: 1,
    templateEntries: 1,
    bulletEntries: 0,
    unknownShapeEntries: 0,
    ticked: 0,
    partial: 0,
    open: 1,
    dependencies: 0,
    danglingDependencies: 0,
    dependencyCycles: 0,
    unknownPrefix: 0,
    wrongFolder: 0,
    missingParent: 0,
    parentChildContradictions: 0,
    missingFields: 0,
    adrs: 0,
    adrProblems: 0,
    docsIndexLinks: 0,
    docsIndexBroken: 0,
    ...over,
  })

  const analysisOf = (docs: string) => analyseRegistry(tree(docs))

  it('reports a count that grew past the baseline, with both numbers', () => {
    const analysis = analysisOf(template('TSK-001'))
    expect(registryGrowthSinceCounts(analysis, counts())).toEqual([{ key: 'unknownPrefix', was: 0, now: 1 }])
  })

  it('stays quiet when a count is at or below the baseline', () => {
    const analysis = analysisOf(template('BLK-001'))
    expect(registryGrowthSinceCounts(analysis, counts({ unknownPrefix: 3 }))).toEqual([])
  })

  it('carries the counts and the lists into the artifact the panel reads', () => {
    const analysis = analysisOf(template('BLK-001'))
    const artifact = buildRegistryArtifact(analysis, { measuredAt: '2026-12-02T00:00:00.000Z', commit: 'abc1234' })
    expect(artifact.commit).toBe('abc1234')
    expect(artifact.counts).toEqual(analysis.counts)
    expect(artifact.problems).toEqual(analysis.problems)
  })
})

describe("the panel speaks the reader's language", () => {
  const ARABIC = /[\u0600-\u06FF]/
  const registryKeys = Object.keys(en).filter(
    (key) => key.startsWith('diagnostics.registry.') || key.startsWith('diagnostics.hub.registry.'),
  )

  it('has an Arabic string for every key the panel renders, and every one of them is Arabic', () => {
    // An Arabic screen with an English sentence in it is the failure this guards: the sentence is
    // rendered from `diagnostics.registry.detail.<kind>`, so it has to exist in the Arabic catalog
    // and it has to actually be Arabic. Ids, paths and rule names stay Latin by design and live in
    // the params, not in the sentence.
    expect(registryKeys.length).toBeGreaterThan(30)
    for (const key of registryKeys) {
      const value = ar[key]
      expect(value, key).toBeTruthy()
      expect(ARABIC.test(value ?? ''), `${key} is not Arabic: ${value}`).toBe(true)
    }
  })

  it('carries the same placeholders in both locales', () => {
    // A translated sentence that drops or invents a hole shows a raw brace or loses the count.
    const holes = (text: string): string[] =>
      [...text.matchAll(/\{([a-zA-Z][\w-]*)/g)].map((match) => match[1] ?? '').sort()
    for (const key of registryKeys) {
      expect(holes(ar[key] ?? ''), key).toEqual(holes(en[key] ?? ''))
    }
  })

  it('does not leave an English finding sentence in the Arabic catalog', () => {
    const details = Object.keys(en).filter((key) => key.startsWith('diagnostics.registry.detail.'))
    expect(details.length).toBeGreaterThanOrEqual(17)
    for (const key of details) {
      expect(ar[key], key).not.toBe(en[key])
      expect(ARABIC.test(ar[key] ?? ''), key).toBe(true)
    }
  })
})
