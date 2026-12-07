/**
 * What counts as a correct answer has one owner: `isCorrectGrade` in `packages/core/src/grades.ts`.
 *
 * A grade of 3 or 4 is a correct recall. That rule was written as the literal `rating >= 3` in nine
 * places across core and in the review route, and as `rating < 3` in the metacognition route. A
 * threshold is worse than a predicate to duplicate, because moving it is a one-character edit: an
 * accuracy, a fatigue curve, a metacognition outcome and a streak would each have answered
 * differently about the same review depending on which copy the author was looking at.
 *
 * The ratchet scans the packages and apps for the comparison itself, and the behaviour test pins the
 * boundary: 2 is a miss, 3 is a hit. `retention-planner/timing.ts` compares `rating >= 2` for a
 * different question - whether a review passed at all, where Hard counts - so that one is left alone.
 */
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-grades-')), 'g.db')

const ROOT = resolve(__dirname, '../../..')
const OWNER = 'packages/core/src/grades.ts'

function walk(dir: string, match: (name: string) => boolean): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full, match))
    else if (match(entry.name)) out.push(full)
  }
  return out
}

const code = (file: string) =>
  readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

describe('the correct-answer threshold has one owner', () => {
  it('is compared in no package or app outside the owner', () => {
    const sources = [
      ...walk(join(ROOT, 'packages/core/src'), (name) => name.endsWith('.ts')),
      ...walk(join(ROOT, 'packages/db/src'), (name) => name.endsWith('.ts')),
      ...walk(join(ROOT, 'apps'), (name) => name.endsWith('.ts')),
    ].filter((file) => !file.includes('.test.') && !file.includes('/tests/'))

    const offenders = sources
      .filter((file) => file.slice(ROOT.length + 1) !== OWNER)
      .filter((file) => /rating\s*(>=|>)\s*3\b|rating\s*(<|<=)\s*3\b/.test(code(file)))
      .map((file) => file.slice(ROOT.length + 1))

    expect(offenders).toEqual([])
  })

  it('names its threshold once', () => {
    const owners = [
      ...walk(join(ROOT, 'packages/core/src'), (name) => name.endsWith('.ts')),
      ...walk(join(ROOT, 'packages/db/src'), (name) => name.endsWith('.ts')),
      ...walk(join(ROOT, 'apps'), (name) => name.endsWith('.ts')),
    ]
      .filter((file) => !file.includes('.test.') && !file.includes('/tests/'))
      .filter((file) => /CORRECT_GRADE\s*(:\s*[A-Za-z]+\s*)?=\s*3\b/.test(code(file)))
      .map((file) => file.slice(ROOT.length + 1))
    expect(owners).toEqual([OWNER])
  })
})

describe('the boundary itself', () => {
  type Grades = typeof import('@learning-hub/core/grades')
  let grades: Grades

  beforeAll(async () => {
    grades = await import('@learning-hub/core/grades')
  })

  it('counts 3 and 4 as correct, and 1 and 2 as not', () => {
    expect(grades.isCorrectGrade(1)).toBe(false)
    expect(grades.isCorrectGrade(2)).toBe(false)
    expect(grades.isCorrectGrade(3)).toBe(true)
    expect(grades.isCorrectGrade(4)).toBe(true)
  })

  it('names Good as the lowest correct grade', () => {
    expect(grades.CORRECT_GRADE).toBe(3)
  })
})
