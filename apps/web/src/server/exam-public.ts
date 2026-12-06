/**
 * What a learner's browser may hold of a final-exam question before it is graded.
 *
 * This is an ALLOWLIST per exercise type, not a list of fields to remove. The practice schema keeps
 * the key in a different place for each type: `answer` for mcq, `answers` for typein, the `{{blanks}}`
 * inside cloze `text`, the order of `items` for ordering and of `lines` for parsons, the pairing of
 * `pairs` for matching, the group an item sits in for categorize. A denylist of key names missed
 * five of those, so this file names every field of every type and says what happens to it. A type
 * (or a field) added to the schema without an entry here fails the type check and the test.
 *
 * Types whose key is a position or a pairing are reshaped, not hidden: the page still gets
 * everything it needs to draw the question, but shuffled, with no mapping back to the key.
 * Grading reads the stored row in POST. For ordering and matching the learner answers in terms of
 * the shuffled payload, so the page also sends the text it placed, and `restoreAnswer` turns that
 * back into positions in the stored row before grading.
 */
import type { Exercise, ExerciseType } from '@learning-hub/core/practice'

type Row = Record<string, unknown>

/** Fields of each type that reach the browser unchanged. */
export const PUBLIC_FIELDS = {
  mcq: ['options'],
  multi: ['options'],
  truefalse: [],
  numeric: ['unit'],
  typein: [],
  // `rubric` is shown to the learner after they write, by design; `modelAnswer` is not.
  freetext: ['rubric'],
  // Visible test cases are part of the task (the sandbox runs them in the browser).
  code: ['language', 'starter', 'tests'],
  cloze: [],
  ordering: [],
  parsons: ['language'],
  matching: [],
  categorize: [],
} as const satisfies Record<ExerciseType, readonly string[]>

/** Fields every type shares that reach the browser. */
export const COMMON_PUBLIC_FIELDS = ['id', 'type', 'prompt', 'hint', 'skill', 'difficulty'] as const

/** Fields rebuilt from the key into a shuffled, unmapped form. */
export const RESHAPED_FIELDS = {
  mcq: [],
  multi: [],
  truefalse: [],
  numeric: [],
  typein: [],
  freetext: [],
  code: [],
  cloze: ['text'],
  ordering: ['items'],
  parsons: ['lines', 'distractors'],
  matching: ['pairs'],
  categorize: ['categories'],
} as const satisfies Record<ExerciseType, readonly string[]>

/** Fields that never leave the server before grading. */
export const WITHHELD_FIELDS = {
  mcq: ['explanation', 'answer', 'why'],
  multi: ['explanation', 'answers'],
  truefalse: ['explanation', 'answer'],
  numeric: ['explanation', 'answer', 'tolerance', 'relTolerance'],
  typein: ['explanation', 'answers', 'exact'],
  freetext: ['explanation', 'modelAnswer'],
  code: ['explanation', 'solution'],
  cloze: ['explanation', 'exact'],
  ordering: ['explanation'],
  parsons: ['explanation'],
  matching: ['explanation'],
  categorize: ['explanation'],
} as const satisfies Record<ExerciseType, readonly string[]>

export type Random = () => number

export function secureRandom(): number {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return buf[0]! / 4294967296
}

/**
 * A generator keyed by the install's secret. The same key and context give the same sequence on
 * every request, so a refetch does not move the items under an answer already placed; without the
 * key the sequence cannot be rebuilt. `context` should name the learner and the question.
 */
export async function keyedRandom(key: string, context: string): Promise<Random> {
  // WebCrypto, not node:crypto: this module is bundled into the hub worker, which is the whole
  // backend of the native target. node:crypto resolves there through the shim, but the shim
  // throws - so a native-target learner answering an ordering question would have hit a runtime
  // failure, not a build error. subtle.sign is async, so the key is used once here to derive a
  // 128-bit seed, and the per-draw expansion below is the synchronous generator callers expect.
  const digest = new Uint8Array(
    await crypto.subtle.sign('HMAC', await hmacKey(key), new TextEncoder().encode(context)),
  )
  // sfc32 over the digest. Same key and context give the same digest and therefore the same
  // sequence, on every request and in every process; nothing here reads a clock or a salt.
  let a = readU32(digest, 0)
  let b = readU32(digest, 4)
  let c = readU32(digest, 8)
  let d = readU32(digest, 12)
  return () => {
    a >>>= 0
    b >>>= 0
    c >>>= 0
    d >>>= 0
    const t = (a + b + d) >>> 0
    d = (d + 1) >>> 0
    a = b ^ (b >>> 9)
    b = (c + (c << 3)) >>> 0
    c = (c << 21) | (c >>> 11)
    c = (c + t) >>> 0
    return t / 4294967296
  }
}

function readU32(bytes: Uint8Array, at: number): number {
  return (
    ((bytes[at]! << 24) | (bytes[at + 1]! << 16) | (bytes[at + 2]! << 8) | bytes[at + 3]!) >>> 0
  )
}

/**
 * One imported HMAC key per secret. importKey is not free, and a shuffle that re-imported the key
 * per question would put that cost on a screen the learner sits on; the promise is cached, so
 * concurrent callers share a single import.
 */
const HMAC_KEYS = new Map<string, Promise<CryptoKey>>()

function hmacKey(key: string): Promise<CryptoKey> {
  const cached = HMAC_KEYS.get(key)
  if (cached) return cached
  const imported = crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(key),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  HMAC_KEYS.set(key, imported)
  return imported
}

/**
 * Where the question is shown. A final exam withholds every key. A lesson is practice: its
 * free-text model answer and code solution are the self-check the learner compares against, and
 * their score is the learner's own, so they stay. Everything else is held back on both.
 */
export type Surface = 'exam' | 'lesson'

/** Withheld on an exam, shown in a lesson, because the self-check UI reads them. */
export const LESSON_REVEALS = {
  freetext: ['modelAnswer'],
  code: ['solution'],
} as const

function shuffle<T>(items: readonly T[], rand: Random, notIdentity = true): T[] {
  const out = [...items]
  const original = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  // A payload equal to the key would hand it over when the learner is not meant to see it.
  if (notIdentity && out.length > 1 && out.every((v, i) => v === original[i]))
    out.push(out.shift()!)
  return out
}

/** A permutation with no fixed point: one cycle through a random order of the indices. */
function derangement(n: number, rand: Random): number[] {
  const order = shuffle(
    Array.from({ length: n }, (_, i) => i),
    rand,
    false,
  )
  const sigma = new Array<number>(n)
  for (let k = 0; k < n; k++) sigma[order[k]!] = order[(k + 1) % n]!
  return sigma
}

const BLANK = /\{\{[^{}]+\}\}/g

export function publicExercise(
  exercise: Exercise,
  rand: Random = secureRandom,
  surface: Surface = 'exam',
): Exercise {
  const row = exercise as unknown as Row
  const type = exercise.type
  const out: Row = {}
  for (const key of COMMON_PUBLIC_FIELDS) if (row[key] !== undefined) out[key] = row[key]
  for (const key of PUBLIC_FIELDS[type]) if (row[key] !== undefined) out[key] = row[key]

  if (surface === 'lesson') {
    const reveals = (LESSON_REVEALS as Record<string, readonly string[]>)[type] ?? []
    for (const key of reveals) if (row[key] !== undefined) out[key] = row[key]
  }

  switch (exercise.type) {
    case 'cloze':
      out.text = exercise.text.replace(BLANK, '{{_}}')
      break
    case 'ordering':
      out.items = shuffle(exercise.items, rand)
      break
    case 'parsons':
      out.lines = shuffle([...exercise.lines, ...(exercise.distractors ?? [])], rand, false)
      break
    case 'matching': {
      const sigma = derangement(exercise.pairs.length, rand)
      out.pairs = exercise.pairs.map((p, i) => ({
        left: p.left,
        right: exercise.pairs[sigma[i]!]!.right,
      }))
      break
    }
    case 'categorize':
      out.categories = exercise.categories.map((c) => ({ name: c.name, items: [] }))
      out.pool = shuffle(
        exercise.categories.flatMap((c) => c.items),
        rand,
        false,
      )
      break
    default:
      break
  }
  return out as unknown as Exercise
}

/** Index of the first not-yet-used entry equal to `text`; `fallback` when none is left. */
function takeIndex(all: readonly string[], used: Set<number>, text: unknown, fallback: number) {
  const at = all.findIndex((v, i) => !used.has(i) && v === text)
  if (at < 0) return fallback
  used.add(at)
  return at
}

/**
 * Turn an answer given against the shuffled payload into one against the stored row.
 * Only ordering and matching need it; every other type is answered by value already.
 */
export function restoreAnswer(exercise: Exercise, answer: unknown): unknown {
  if (!answer || typeof answer !== 'object') return answer
  const a = answer as Row
  if (exercise.type === 'ordering' && Array.isArray(a.items)) {
    const used = new Set<number>()
    const none = exercise.items.length
    return { order: (a.items as unknown[]).map((s) => takeIndex(exercise.items, used, s, none)) }
  }
  if (exercise.type === 'matching' && Array.isArray(a.named)) {
    const lefts = exercise.pairs.map((p) => p.left)
    const rights = exercise.pairs.map((p) => p.right)
    const usedL = new Set<number>()
    const usedR = new Set<number>()
    const none = exercise.pairs.length
    const pairs = (a.named as unknown[]).map((n) => {
      const [l, r] = Array.isArray(n) ? n : []
      return [takeIndex(lefts, usedL, l, none), takeIndex(rights, usedR, r, none)]
    })
    return { pairs }
  }
  return answer
}
