/**
 * Every `rating` threshold in the codebase is documented, or it is a new rule nobody has stated.
 *
 * `rating` carries three different questions - recalled (`> 1`), good-or-better (`>= 3`) and passed
 * (`>= 2`) - and two of them reach a learner under the same noun. The `>= 3` family is owned by
 * `correct-grade-single-source.test.ts`, which forbids a second copy of it. This ratchet covers the
 * rest: the recall rule, the pass rule and the range checks, so a tenth copy of any of them fails
 * here instead of quietly answering a different question.
 *
 * The allowlist is the full set of approved sites, one entry per comparison, and each one has its
 * question written down in `docs/thresholds.md`. Both directions are asserted: an undocumented site
 * fails, and an entry that no longer exists fails too, so the list cannot rot into a blanket permit.
 *
 * Exact-grade comparisons (`=== 3`, `!== 2`) are grade identities rather than thresholds and are not
 * policed here; `docs/thresholds.md` says why.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(__dirname, '../../..')
const DOC = 'docs/thresholds.md'

/**
 * file -> the threshold comparisons it is allowed to contain, as `operator literal`.
 * Every entry answers the question named in `docs/thresholds.md`.
 */
const ALLOWED: Record<string, string[]> = {
  // recall rule: did the learner retrieve this at all?
  'packages/core/src/analytics.ts': ['> 1', '> 1', '> 1', '> 1'],
  'packages/core/src/fsrs-optimizer.ts': ['> 1'],
  'packages/core/src/weekly.ts': ['> 1', '> 1'],
  'packages/db/src/client.ts': ['> 1', '> 1', '> 1'],
  'packages/db/src/migrations/004-fsrs-and-undo.ts': ['> 1', '> 1', '> 1'],
  'packages/db/src/repos/insights.ts': ['> 1'],
  'packages/db/src/repos/stats.ts': ['> 1'],

  // pass rule: did the review pass at all, where Hard counts?
  'packages/core/src/retention-planner/timing.ts': ['>= 2'],

  // range checks on the four-point scale, not policy boundaries
  'packages/core/src/focus/session-record.ts': ['>= 1', '<= 5'],
  'packages/core/src/forms/rating.ts': ['< 1'],
  'packages/core/src/session-fatigue/sessions.ts': ['>= 1', '<= 4'],
  'packages/core/src/world/verification.ts': ['< 1', '> 4'],
  'packages/db/src/repos/retention-planner.ts': ['>= 1', '<= 4'],
}

function walk(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full))
    else if (entry.name.endsWith('.ts')) out.push(full)
  }
  return out
}

const code = (file: string) =>
  readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    // a trailing `//` comment is prose about the rule, not a site: `correct: number // rating > 1`
    .replace(/(^|\s)\/\/.*$/gm, '')

/** `rating` against a numeric literal with a threshold operator, but never literal 3 (owned elsewhere). */
const THRESHOLD = /\brating\s*(>=|<=|>|<)\s*(\d+)\b/g

describe('every rating threshold is documented', () => {
  it('has no undocumented comparison, and no stale allowlist entry', () => {
    const found: Record<string, string[]> = {}
    const sources = [
      ...walk(join(ROOT, 'packages/core/src')),
      ...walk(join(ROOT, 'packages/db/src')),
      ...walk(join(ROOT, 'apps')),
    ].filter((file) => !file.includes('.test.') && !file.includes('/tests/'))

    for (const file of sources) {
      for (const match of code(file).matchAll(THRESHOLD)) {
        const literal = match[2]!
        if (literal === '3') continue
        const rel = file.slice(ROOT.length + 1)
        ;(found[rel] ??= []).push(`${match[1]} ${literal}`)
      }
    }

    const normalise = (map: Record<string, string[]>) =>
      Object.fromEntries(
        Object.entries(map)
          .filter(([, list]) => list.length > 0)
          .map(([file, list]) => [file, [...list].sort()]),
      )

    expect(
      normalise(found),
      `A rating threshold changed. If this is a new rule, name its question in ${DOC} and add it ` +
        'to ALLOWED in this test. If it is a copy of a rule that already exists, call the owner ' +
        '(`isCorrectGrade` in packages/core/src/grades.ts) instead.',
    ).toEqual(normalise(ALLOWED))
  })

  it('keeps the document the allowlist points at', () => {
    expect(code(join(ROOT, DOC)).length).toBeGreaterThan(0)
  })
})
