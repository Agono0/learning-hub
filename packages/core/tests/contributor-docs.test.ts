/**
 * The contributor guide against the owner's gate, one fixture per rule.
 *
 * Each case is the smallest pair of documents that can show the rule firing, and the assertion names
 * the finding it expects. The false-positive cases matter as much as the true ones: a README that
 * names a command in order to rule it out is not teaching it, and a check that cannot tell the two
 * apart would be turned off within a week.
 */
import { describe, expect, it } from 'vitest'

import {
  FALLBACK_GATE,
  analyseContributorDocs,
  contributorGrowth,
  forbiddenInstructions,
  missingAllowedCommands,
  readLocalGate,
  reachableDocs,
  resolveDocLink,
  unreachableDocs,
  type ContributorAnalysis,
  type DocFile,
} from '../src/observability/contributor-docs'
import { ar, en } from '../src/i18n/catalogs/lanes/l3-designer-settings'

const AGENTS = `## 3. Hard rules

17. **No local builds, NO LOCAL TEST RUNS — ever (OWNER RULE, applies to every agent).**
    Local verification is type check + lint + format check ONLY:
    \`npm run typecheck\`, \`npm run lint\`, \`npm run format:check\`.
    NEVER run locally: \`npm test\`, \`npm run check\` (it includes tests),
    \`npm run test:e2e\`, \`npm run build\` (or \`web:tauri\`, \`app:build\`,
    \`android:build\`, \`worker:deploy\`). ALL tests (unit, e2e) and ALL builds run
    in CI/CD on GitHub — a green CI run is the only test and build gate.
`

describe('the gate the manual states', () => {
  it('reads the allowed and forbidden commands out of rule 17', () => {
    const gate = readLocalGate(AGENTS)
    expect(gate.stated).toBe(true)
    expect(gate.allowed).toEqual(['npm run typecheck', 'npm run lint', 'npm run format:check'])
    expect(gate.forbidden).toEqual(
      expect.arrayContaining(['npm test', 'npm run check', 'npm run test:e2e', 'npm run build']),
    )
  })

  it('says so when the manual no longer states the gate in the wording it reads', () => {
    const gate = readLocalGate('# A manual with no rule 17\n')
    expect(gate.stated).toBe(false)
    expect(gate).toEqual(FALLBACK_GATE)
  })
})

describe('commands a document teaches', () => {
  const gate = readLocalGate(AGENTS)

  it('blocks a guide that tells a contributor to run a forbidden command', () => {
    const problems = forbiddenInstructions(
      [{ path: 'CONTRIBUTING.md', text: '```bash\nnpm run check\n```\n' }],
      gate,
    )
    expect(problems).toHaveLength(1)
    expect(problems[0]).toMatchObject({ kind: 'forbidden-command-taught', line: 2 })
    expect(problems[0]?.params).toEqual({ command: 'npm run check' })
  })

  it('does not flag a line that rules the command out in words', () => {
    const problems = forbiddenInstructions(
      [
        {
          path: 'README.md',
          text: [
            'npm test        # unit tests — CI ONLY',
            'NEVER run locally: `npm test`',
            'Tests run in CI; do not run `npm run build` here.',
          ].join('\n'),
        },
      ],
      gate,
    )
    expect(problems).toEqual([])
  })

  it('keeps a longer command that merely starts with a forbidden one', () => {
    const problems = forbiddenInstructions(
      [{ path: 'CONTRIBUTING.md', text: 'npm run check:i18n   # catalog parity\n' }],
      gate,
    )
    expect(problems).toEqual([])
  })

  it('names an allowed command the guide never mentions', () => {
    const problems = missingAllowedCommands(
      [{ path: 'CONTRIBUTING.md', text: 'Run `npm run typecheck` and `npm run lint`.\n' }],
      gate,
    )
    expect(problems.map((problem) => problem.params.command)).toEqual(['npm run format:check'])
  })

  it('stays quiet when the guide names the whole gate', () => {
    const problems = missingAllowedCommands(
      [
        {
          path: 'CONTRIBUTING.md',
          text: '`npm run typecheck`, `npm run lint`, `npm run format:check`\n',
        },
      ],
      gate,
    )
    expect(problems).toEqual([])
  })
})

describe('the docs index', () => {
  const docs: DocFile[] = [
    { path: 'README.md', text: '- [Plans](plans/README.md)\n- [One](one.md)\n' },
    { path: 'one.md', text: '- [Two](two.md)\n' },
    { path: 'two.md', text: 'leaf\n' },
    { path: 'plans/README.md', text: '- [Deep](deep.md)\n' },
    { path: 'plans/deep.md', text: 'leaf\n' },
    { path: 'orphan.md', text: 'nobody links here\n' },
  ]

  it('follows links transitively from the index', () => {
    expect([...reachableDocs(docs, 'README.md')].sort()).toEqual([
      'README.md',
      'one.md',
      'plans/README.md',
      'plans/deep.md',
      'two.md',
    ])
  })

  it('reports a top-level doc nothing reaches', () => {
    expect(unreachableDocs(docs, 'README.md').map((problem) => problem.path)).toEqual(['orphan.md'])
  })

  it('resolves a relative target against the file it appears in', () => {
    expect(resolveDocLink('plans/README.md', '../one.md')).toBe('one.md')
    expect(resolveDocLink('README.md', 'plans/deep.md')).toBe('plans/deep.md')
  })
})

describe('the analysis as a whole', () => {
  const guides: DocFile[] = [{ path: 'CONTRIBUTING.md', text: '```bash\nnpm run build\n```\n' }]
  const docs: DocFile[] = [{ path: 'README.md', text: '# Docs\n' }]

  it('counts what each rule found, and says when the gate was not stated', () => {
    const stated = analyseContributorDocs({ agents: AGENTS, guides, docs })
    expect(stated.counts).toMatchObject({ gateStated: 1, forbiddenTaught: 1, unreachableDocs: 0 })
    const unstated = analyseContributorDocs({ agents: 'nothing here', guides, docs })
    expect(unstated.counts.gateStated).toBe(0)
    expect(unstated.problems.map((problem) => problem.kind)).toContain('gate-not-stated')
  })

  it('reports a count that grew past the baseline, with both numbers', () => {
    const analysis = analyseContributorDocs({ agents: AGENTS, guides, docs })
    const baseline = {
      ...analysis.counts,
      forbiddenTaught: 0,
    } as ContributorAnalysis['counts']
    expect(contributorGrowth(analysis, baseline)).toEqual([
      { key: 'forbiddenTaught', was: 0, now: 1 },
    ])
  })
})

describe("the panel speaks the reader's language", () => {
  const ARABIC = /[\u0600-\u06FF]/
  const KEYS = Object.keys(en).filter(
    (key) => key.startsWith('diagnostics.contrib.') || key.startsWith('diagnostics.hub.contrib.'),
  )

  it('has an Arabic string for every key the panel renders, and every one of them is Arabic', () => {
    // Same guard the registry panel carries: an Arabic screen with an English sentence in it is the
    // failure. Commands, paths and ids stay Latin by design and travel in params, not in the sentence.
    expect(KEYS.length).toBeGreaterThanOrEqual(15)
    for (const key of KEYS) {
      const value = ar[key]
      expect(value, key).toBeTruthy()
      expect(ARABIC.test(value ?? ''), `${key} is not Arabic: ${value}`).toBe(true)
    }
  })

  it('carries the same placeholders in both locales', () => {
    // The failure this guards is a translated sentence that drops or invents a hole: the screen then
    // shows the raw brace or silently loses the count. Compare the sets, not the order.
    const holes = (text: string): string[] =>
      [...text.matchAll(/\{([a-zA-Z][\w-]*)/g)].map((match) => match[1] ?? '').sort()
    for (const key of KEYS) {
      expect(holes(ar[key] ?? ''), key).toEqual(holes(en[key] ?? ''))
    }
  })

  it('keeps every finding sentence different from its English original', () => {
    const details = Object.keys(en).filter((key) => key.startsWith('diagnostics.contrib.detail.'))
    expect(details.length).toBeGreaterThanOrEqual(4)
    for (const key of details) {
      expect(ar[key], key).not.toBe(en[key])
      expect(ARABIC.test(ar[key] ?? ''), key).toBe(true)
    }
  })
})
