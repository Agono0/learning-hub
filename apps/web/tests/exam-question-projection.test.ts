/**
 * The exam questions a learner's browser receives must not carry the answer.
 *
 * GET used to return the exercise rows whole, `answer` and `explanation` included, so the
 * graded key was in the page's payload before the learner had answered anything. The
 * projection in the route removes it; grading still reads the stored row server-side, and
 * the explanation comes back with the graded result instead.
 *
 * These are checks on the projection itself rather than on the HTTP round trip, because
 * the leak is a property of the object that leaves the route.
 *
 * Correction: the first version of this file claimed to cover "every other answer-bearing field the
 * schema allows" and checked three types. The projection was a denylist, and cloze, ordering,
 * parsons, matching and categorize still carried their key (the blanks in `text`, the order of
 * `items`/`lines`, the pairing of `pairs`, the items under each group). The second describe block
 * below is built from the schema union, so a type or field it does not know about fails here.
 */
import { describe, expect, it } from 'vitest'
import { exerciseSchema, gradeExercise } from '@learning-hub/core/practice'
import {
  COMMON_PUBLIC_FIELDS,
  PUBLIC_FIELDS,
  RESHAPED_FIELDS,
  WITHHELD_FIELDS,
  restoreAnswer,
} from '@/server/exam-public'
import { publicExercise } from '@/server/handlers/curriculum/courses/[id]/exam/route'
import type { Exercise } from '@learning-hub/core/practice'

// The row as stored, kept as a plain object so its own fields can be asserted on; `Exercise` is a
// union and does not expose `options` on every member.
const mcqRow = {
  type: 'mcq',
  prompt: 'Which index does a primary key use?',
  options: ['A clustered one', 'A heap', 'None'],
  answer: 0,
  why: ['Correct.', 'No.', 'No.'],
  explanation: 'A primary key is the clustered index in most engines.',
}
const mcq = mcqRow as unknown as Exercise

describe('the exam question projection', () => {
  it('drops the graded answer and the worked explanation', () => {
    const out = publicExercise(mcq) as unknown as Record<string, unknown>
    expect(out.answer).toBeUndefined()
    expect(out.why).toBeUndefined()
    expect(out.explanation).toBeUndefined()
  })

  it('keeps the question itself', () => {
    const out = publicExercise(mcq) as unknown as Record<string, unknown>
    expect(out.prompt).toBe(mcqRow.prompt)
    expect(out.options).toEqual(mcqRow.options)
    expect(out.type).toBe('mcq')
  })

  it('drops every other answer-bearing field the schema allows', () => {
    const multi = {
      type: 'multi',
      prompt: 'Pick the indexes',
      options: ['a', 'b', 'c'],
      answers: [0, 2],
    } as unknown as Exercise
    const code = {
      type: 'code',
      prompt: 'Write it',
      language: 'ts',
      solution: 'return 1',
    } as unknown as Exercise
    const freetext = {
      type: 'freetext',
      prompt: 'Explain it',
      rubric: ['names the index'],
      modelAnswer: 'The primary key is the clustered index.',
    } as unknown as Exercise

    for (const exercise of [multi, code, freetext]) {
      const out = publicExercise(exercise) as unknown as Record<string, unknown>
      expect(out.answers).toBeUndefined()
      expect(out.solution).toBeUndefined()
      expect(out.modelAnswer).toBeUndefined()
    }
  })

  it('does not mutate the row it was given', () => {
    const before = JSON.stringify(mcqRow)
    publicExercise(mcq)
    expect(JSON.stringify(mcq)).toBe(before)
  })
})

/** A seeded generator so a reshaped payload is the same on every run. */
function seeded(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// One stored row per exercise type, every key-bearing field filled with a marker that must not appear.
const KEY = 'KEYMARK'
const rows: Record<string, Record<string, unknown>> = {
  mcq: {
    type: 'mcq',
    prompt: 'p',
    options: ['a', 'b'],
    answer: 1,
    why: [KEY, KEY],
    explanation: KEY,
  },
  multi: {
    type: 'multi',
    prompt: 'p',
    options: ['a', 'b', 'c'],
    answers: [0, 2],
    explanation: KEY,
  },
  truefalse: { type: 'truefalse', prompt: 'p', answer: true, explanation: KEY },
  numeric: {
    type: 'numeric',
    prompt: 'p',
    answer: 424242,
    tolerance: 0.5,
    relTolerance: 0.1,
    unit: 'm',
    explanation: KEY,
  },
  typein: { type: 'typein', prompt: 'p', answers: [KEY], exact: true },
  cloze: {
    type: 'cloze',
    prompt: 'p',
    text: `The {{${KEY}1|${KEY}2}} sat on the {{${KEY}3}}.`,
    exact: true,
  },
  ordering: { type: 'ordering', prompt: 'p', items: ['first', 'second', 'third', 'fourth'] },
  parsons: {
    type: 'parsons',
    prompt: 'p',
    lines: ['let a = 1', 'let b = 2', 'return a + b'],
    distractors: ['return a - b'],
    language: 'ts',
  },
  matching: {
    type: 'matching',
    prompt: 'p',
    pairs: [
      { left: 'L1', right: 'R1' },
      { left: 'L2', right: 'R2' },
      { left: 'L3', right: 'R3' },
    ],
  },
  categorize: {
    type: 'categorize',
    prompt: 'p',
    categories: [
      { name: 'Fruit', items: ['apple', 'pear'] },
      { name: 'Tool', items: ['saw', 'drill'] },
    ],
  },
  freetext: { type: 'freetext', prompt: 'p', rubric: ['names it'], modelAnswer: KEY },
  code: {
    type: 'code',
    prompt: 'p',
    language: 'ts',
    starter: 'function f() {}',
    solution: KEY,
    tests: [{ call: 'f(1)', expected: 1 }],
  },
}

const optionKeys = (option: unknown) =>
  Object.keys((option as { shape: Record<string, unknown> }).shape)
const typeOf = (option: unknown) =>
  (option as { shape: { type: { value: string } } }).shape.type.value

describe('the exam projection is an allowlist over the whole schema', () => {
  const options = exerciseSchema.options as unknown[]

  it('names every field of every exercise type, and every type', () => {
    for (const option of options) {
      const type = typeOf(option) as keyof typeof PUBLIC_FIELDS
      expect(PUBLIC_FIELDS[type], `no entry for type ${type}`).toBeDefined()
      const known = new Set<string>([
        ...COMMON_PUBLIC_FIELDS,
        ...PUBLIC_FIELDS[type],
        ...RESHAPED_FIELDS[type],
        ...WITHHELD_FIELDS[type],
      ])
      for (const key of optionKeys(option)) {
        expect(known.has(key), `${type}.${key} has no policy in exam-public.ts`).toBe(true)
      }
      expect(rows[type], `no fixture for type ${type}`).toBeDefined()
    }
  })

  it('every fixture is a valid exercise of its type', () => {
    for (const row of Object.values(rows)) expect(exerciseSchema.safeParse(row).success).toBe(true)
  })

  it('no withheld field and no key marker survives in any type', () => {
    for (const [type, row] of Object.entries(rows)) {
      const out = publicExercise(row as unknown as Exercise, seeded(7)) as unknown as Record<
        string,
        unknown
      >
      for (const key of WITHHELD_FIELDS[type as keyof typeof WITHHELD_FIELDS]) {
        expect(out[key], `${type}.${key} reached the client`).toBeUndefined()
      }
      expect(JSON.stringify(out), type).not.toContain(KEY)
    }
    const numeric = JSON.stringify(publicExercise(rows.numeric as unknown as Exercise))
    expect(numeric).not.toContain('424242')
  })

  it('cloze arrives with its blanks empty', () => {
    const out = publicExercise(rows.cloze as unknown as Exercise) as unknown as { text: string }
    expect(out.text).toBe('The {{_}} sat on the {{_}}.')
  })

  it('ordering and parsons arrive shuffled, never in key order', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const o = publicExercise(rows.ordering as unknown as Exercise, seeded(seed)) as unknown as {
        items: string[]
      }
      expect([...o.items].sort()).toEqual([...(rows.ordering!.items as string[])].sort())
      expect(o.items).not.toEqual(rows.ordering!.items)
      const p = publicExercise(rows.parsons as unknown as Exercise, seeded(seed)) as unknown as {
        lines: string[]
        distractors?: string[]
      }
      expect(p.lines).toHaveLength(4)
      expect(p.lines).toContain('return a - b')
      expect(p.distractors).toBeUndefined()
    }
  })

  it('matching never sits a left beside its own right', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const m = publicExercise(rows.matching as unknown as Exercise, seeded(seed)) as unknown as {
        pairs: { left: string; right: string }[]
      }
      expect(m.pairs.map((p) => p.left)).toEqual(['L1', 'L2', 'L3'])
      expect([...m.pairs.map((p) => p.right)].sort()).toEqual(['R1', 'R2', 'R3'])
      m.pairs.forEach((p, i) => expect(p.right).not.toBe(`R${i + 1}`))
    }
  })

  it('categorize arrives as a flat pool with the groups empty', () => {
    const c = publicExercise(rows.categorize as unknown as Exercise, seeded(3)) as unknown as {
      categories: { name: string; items: string[] }[]
      pool: string[]
    }
    expect(c.categories).toEqual([
      { name: 'Fruit', items: [] },
      { name: 'Tool', items: [] },
    ])
    expect([...c.pool].sort()).toEqual(['apple', 'drill', 'pear', 'saw'])
  })
})

describe('a learner can still answer the reshaped questions and be graded against the stored row', () => {
  it('ordering: placing the items in the right order scores 1, a wrong order does not', () => {
    const stored = rows.ordering as unknown as Exercise
    const pub = publicExercise(stored, seeded(11)) as unknown as { items: string[] }
    const right = ['first', 'second', 'third', 'fourth']
    const wire = (texts: string[]) => ({
      order: texts.map((t) => pub.items.indexOf(t)),
      items: texts,
    })
    expect(gradeExercise(stored, restoreAnswer(stored, wire(right))).score).toBe(1)
    expect(
      gradeExercise(stored, restoreAnswer(stored, wire([...right].reverse()))).score,
    ).toBeLessThan(1)
  })

  it('matching: the right pairing scores 1, a wrong one does not', () => {
    const stored = rows.matching as unknown as Exercise
    const pub = publicExercise(stored, seeded(5)) as unknown as {
      pairs: { left: string; right: string }[]
    }
    const pairing = (rightFor: Record<string, string>) => ({
      named: pub.pairs.map((p) => [p.left, rightFor[p.left]]),
      pairs: pub.pairs.map((p, l) => [l, pub.pairs.findIndex((q) => q.right === rightFor[p.left])]),
    })
    const good = pairing({ L1: 'R1', L2: 'R2', L3: 'R3' })
    const bad = pairing({ L1: 'R2', L2: 'R1', L3: 'R3' })
    expect(gradeExercise(stored, restoreAnswer(stored, good)).score).toBe(1)
    expect(gradeExercise(stored, restoreAnswer(stored, bad)).score).toBeLessThan(1)
  })

  it('parsons, cloze, categorize and the rest are graded by value, unchanged', () => {
    const parsons = rows.parsons as unknown as Exercise
    expect(
      gradeExercise(
        parsons,
        restoreAnswer(parsons, { lines: ['let a = 1', 'let b = 2', 'return a + b'] }),
      ).score,
    ).toBe(1)
    const cloze = rows.cloze as unknown as Exercise
    expect(gradeExercise(cloze, { blanks: [`${KEY}1`, `${KEY}3`] }).score).toBe(1)
    const cat = rows.categorize as unknown as Exercise
    expect(
      gradeExercise(cat, {
        placements: { apple: 'Fruit', pear: 'Fruit', saw: 'Tool', drill: 'Tool' },
      }).score,
    ).toBe(1)
  })
})
