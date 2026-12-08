/**
 * Head-to-head study duels: two players answer the same set of prompts;
 * accuracy first, speed breaks ties. Duels feed league points (see engine)
 * and use the shared Elo exchange for duel ratings.
 */
/** One validation problem: the field, and what is wrong with it. */
export interface DuelIssue {
  path: readonly PropertyKey[]
  message: string
}

export type DuelParseResult<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: DuelIssue[] } }

/**
 * What every caller used on this module's schemas: `parse` returns the value or
 * throws, `safeParse` returns the issues. A zod schema satisfies this shape
 * structurally, so a caller can pass either.
 */
export interface DuelValidator<T> {
  parse(raw: unknown): T
  safeParse(raw: unknown): DuelParseResult<T>
}

export interface DuelPrompt {
  id: string
  question: string
  /** Accepted answers, case-insensitive. */
  answers: string[]
}

export interface DuelAnswer {
  promptId: string
  answer: string
  /** Milliseconds from prompt reveal to answer. */
  elapsedMs: number
}

export interface Duel {
  id: string
  playerA: string
  playerB: string
  prompts: DuelPrompt[]
  answersA: DuelAnswer[]
  answersB: DuelAnswer[]
  createdAt: string
}

type Checked<T> = { ok: true; data: T } | { ok: false; issues: DuelIssue[] }

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

/** A string field: the right type, and inside the length window. */
function text(value: unknown, path: readonly PropertyKey[], min = 0, max?: number): DuelIssue[] {
  if (typeof value !== 'string') return [{ path, message: 'Expected a string' }]
  if (value.length < min) {
    return [{ path, message: `String must contain at least ${min} character(s)` }]
  }
  if (max !== undefined && value.length > max) {
    return [{ path, message: `String must contain at most ${max} character(s)` }]
  }
  return []
}

function nonNegative(value: unknown, path: readonly PropertyKey[]): DuelIssue[] {
  // `z.number()` refuses NaN and accepts the infinities, so this does too.
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return [{ path, message: 'Expected a number' }]
  }
  return value < 0 ? [{ path, message: 'Number must be greater than or equal to 0' }] : []
}

function integer(
  value: unknown,
  path: readonly PropertyKey[],
  rule: { atLeast?: number; atMost?: number } = {},
): DuelIssue[] {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return [{ path, message: 'Expected a number' }]
  }
  if (!Number.isInteger(value)) return [{ path, message: 'Expected an integer' }]
  if (rule.atLeast !== undefined && value < rule.atLeast) {
    return [{ path, message: `Number must be greater than or equal to ${rule.atLeast}` }]
  }
  if (rule.atMost !== undefined && value > rule.atMost) {
    return [{ path, message: `Number must be less than or equal to ${rule.atMost}` }]
  }
  return []
}

/** Every element checked, every issue kept, the length window enforced. */
function listOf<T>(
  value: unknown,
  path: readonly PropertyKey[],
  item: (raw: unknown, path: readonly PropertyKey[]) => Checked<T>,
  rule: { atLeast?: number; atMost?: number } = {},
): Checked<T[]> {
  if (!Array.isArray(value)) return { ok: false, issues: [{ path, message: 'Expected an array' }] }
  const issues: DuelIssue[] = []
  const data: T[] = []
  value.forEach((raw, index) => {
    const result = item(raw, [...path, index])
    if (result.ok) data.push(result.data)
    else issues.push(...result.issues)
  })
  if (rule.atLeast !== undefined && value.length < rule.atLeast) {
    issues.push({ path, message: `Array must contain at least ${rule.atLeast} element(s)` })
  }
  if (rule.atMost !== undefined && value.length > rule.atMost) {
    issues.push({ path, message: `Array must contain at most ${rule.atMost} element(s)` })
  }
  return issues.length > 0 ? { ok: false, issues } : { ok: true, data }
}

function strings(min = 0) {
  return (raw: unknown, path: readonly PropertyKey[]): Checked<string> => {
    const issues = text(raw, path, min)
    return issues.length > 0 ? { ok: false, issues } : { ok: true, data: raw as string }
  }
}

function checkPrompt(raw: unknown, path: readonly PropertyKey[]): Checked<DuelPrompt> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: DuelIssue[] = []
  issues.push(...text(raw.id, [...path, 'id'], 1))
  issues.push(...text(raw.question, [...path, 'question'], 1))
  const answers = listOf(raw.answers, [...path, 'answers'], strings(1), { atLeast: 1 })
  if (!answers.ok) issues.push(...answers.issues)
  if (issues.length > 0 || !answers.ok) return { ok: false, issues }
  return {
    ok: true,
    data: {
      id: raw.id as string,
      question: raw.question as string,
      answers: answers.data,
    },
  }
}

function checkAnswer(raw: unknown, path: readonly PropertyKey[]): Checked<DuelAnswer> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: DuelIssue[] = []
  issues.push(...text(raw.promptId, [...path, 'promptId'], 1))
  issues.push(...text(raw.answer, [...path, 'answer']))
  issues.push(...nonNegative(raw.elapsedMs, [...path, 'elapsedMs']))
  if (issues.length > 0) return { ok: false, issues }
  return {
    ok: true,
    data: {
      promptId: raw.promptId as string,
      answer: raw.answer as string,
      elapsedMs: raw.elapsedMs as number,
    },
  }
}

function checkDuel(raw: unknown, path: readonly PropertyKey[]): Checked<Duel> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: DuelIssue[] = []
  issues.push(...text(raw.id, [...path, 'id'], 1))
  issues.push(...text(raw.playerA, [...path, 'playerA'], 1))
  issues.push(...text(raw.playerB, [...path, 'playerB'], 1))
  const prompts = listOf(raw.prompts, [...path, 'prompts'], checkPrompt, { atLeast: 1, atMost: 50 })
  if (!prompts.ok) issues.push(...prompts.issues)
  const answersA =
    raw.answersA === undefined
      ? ({ ok: true, data: [] as DuelAnswer[] } as const)
      : listOf(raw.answersA, [...path, 'answersA'], checkAnswer)
  if (!answersA.ok) issues.push(...answersA.issues)
  const answersB =
    raw.answersB === undefined
      ? ({ ok: true, data: [] as DuelAnswer[] } as const)
      : listOf(raw.answersB, [...path, 'answersB'], checkAnswer)
  if (!answersB.ok) issues.push(...answersB.issues)
  issues.push(...text(raw.createdAt, [...path, 'createdAt'], 1))
  if (issues.length > 0 || !prompts.ok || !answersA.ok || !answersB.ok) {
    return { ok: false, issues }
  }
  return {
    ok: true,
    data: {
      id: raw.id as string,
      playerA: raw.playerA as string,
      playerB: raw.playerB as string,
      prompts: prompts.data,
      answersA: answersA.data,
      answersB: answersB.data,
      createdAt: raw.createdAt as string,
    },
  }
}

function describe(issues: readonly DuelIssue[]): string {
  return issues
    .map((issue) => `${issue.path.map(String).join('.') || '(root)'}: ${issue.message}`)
    .join('; ')
}

/** Wrap a check into the parse/safeParse pair the module's callers use. */
function schemaOf<T>(
  check: (raw: unknown, path: readonly PropertyKey[]) => Checked<T>,
): DuelValidator<T> {
  return {
    parse(raw: unknown): T {
      const result = check(raw, [])
      if (!result.ok) throw new Error(describe(result.issues))
      return result.data
    },
    safeParse(raw: unknown): DuelParseResult<T> {
      const result = check(raw, [])
      return result.ok
        ? { success: true, data: result.data }
        : { success: false, error: { issues: result.issues } }
    },
  }
}

export const DuelPromptSchema = schemaOf(checkPrompt)

export const DuelAnswerSchema = schemaOf(checkAnswer)

export const DuelSchema = schemaOf(checkDuel)

export interface DuelScore {
  correct: number
  total: number
  accuracy: number
  /** Total time over CORRECT answers only (speed tiebreak). */
  correctTimeMs: number
}

export function scoreDuelSide(duel: Duel, side: 'A' | 'B'): DuelScore {
  const prompts = new Map(duel.prompts.map((p) => [p.id, p]))
  const answers = side === 'A' ? duel.answersA : duel.answersB
  let correct = 0
  let correctTimeMs = 0
  for (const a of answers) {
    const prompt = prompts.get(a.promptId)
    if (!prompt) continue
    const normalized = a.answer.trim().toLowerCase()
    if (prompt.answers.some((x) => x.trim().toLowerCase() === normalized)) {
      correct++
      correctTimeMs += a.elapsedMs
    }
  }
  return {
    correct,
    total: duel.prompts.length,
    accuracy: duel.prompts.length > 0 ? correct / duel.prompts.length : 0,
    correctTimeMs,
  }
}

export interface DuelResult {
  winner: string | null // null = draw
  loser: string | null
  draw: boolean
  scoreA: DuelScore
  scoreB: DuelScore
}

/** Both sides answered every prompt -> the duel is decidable. */
export function isDuelComplete(duel: Duel): boolean {
  return duel.answersA.length >= duel.prompts.length && duel.answersB.length >= duel.prompts.length
}

/**
 * Decide a duel: accuracy first, then total time on correct answers (faster
 * wins), then an honest draw.
 */
export function decideDuel(duel: Duel): DuelResult {
  const scoreA = scoreDuelSide(duel, 'A')
  const scoreB = scoreDuelSide(duel, 'B')
  let winner: string | null = null
  let loser: string | null = null
  if (scoreA.correct !== scoreB.correct) {
    winner = scoreA.correct > scoreB.correct ? duel.playerA : duel.playerB
  } else if (scoreA.correctTimeMs !== scoreB.correctTimeMs) {
    winner = scoreA.correctTimeMs < scoreB.correctTimeMs ? duel.playerA : duel.playerB
  }
  loser = winner === duel.playerA ? duel.playerB : winner === duel.playerB ? duel.playerA : null
  return { winner, loser, draw: winner === null, scoreA, scoreB }
}

/** Elo exchange for one finished duel (K=32, clamped like the review Elo). */
export function duelEloUpdate(
  winnerRating: number,
  loserRating: number,
  draw: boolean,
): { winnerAfter: number; loserAfter: number } {
  const clampR = (r: number) => Math.max(100, Math.min(3000, r))
  const expected = 1 / (1 + Math.pow(10, (loserRating - winnerRating) / 400))
  const score = draw ? 0.5 : 1
  const delta = 32 * (score - expected)
  return {
    winnerAfter: clampR(winnerRating + delta),
    loserAfter: clampR(loserRating - delta),
  }
}

// ── Duel generation from deck cards ─────────────────────────────────────────

export interface DuelCardLike {
  id: string | number
  content: Record<string, unknown>
}

/** Deterministic PRNG (mulberry32) so duel sets are reproducible by seed. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Turn study cards into duel prompts. Supports the three answerable formats:
 * - basic: question = front, answers = [back]
 * - typein: question = question, answers = acceptedAnswers
 * - mcq: question = question, answers = [the correct option's text]
 * Cards in any other format (cloze/occlusion) are skipped: they need their
 * visual or deletions context to be fair in a timed duel.
 *
 * Selection is a seeded shuffle, so the same deck + seed yields the same duel
 * on every device; omit the seed for a fresh draw each time.
 */
export function buildDuelPromptsFromCards(
  cards: DuelCardLike[],
  opts: { limit?: number; seed?: number } = {},
): DuelPrompt[] {
  const prompts: DuelPrompt[] = []
  for (const card of cards) {
    const c = card.content
    let question: string | null = null
    let answers: string[] = []
    const basic = c.basic as { front?: unknown; back?: unknown } | undefined
    const typein = c.typein as { question?: unknown; acceptedAnswers?: unknown } | undefined
    const mcq = c.mcq as
      { question?: unknown; options?: unknown; correctIndex?: unknown } | undefined
    if (basic && typeof basic.front === 'string' && typeof basic.back === 'string') {
      question = basic.front
      answers = [basic.back]
    } else if (
      typein &&
      typeof typein.question === 'string' &&
      Array.isArray(typein.acceptedAnswers)
    ) {
      question = typein.question
      answers = typein.acceptedAnswers.filter((a): a is string => typeof a === 'string')
    } else if (
      mcq &&
      typeof mcq.question === 'string' &&
      Array.isArray(mcq.options) &&
      typeof mcq.correctIndex === 'number'
    ) {
      const correct = mcq.options[mcq.correctIndex]
      if (typeof correct === 'string') {
        question = mcq.question
        answers = [correct]
      }
    }
    if (question && question.length > 0 && answers.length > 0) {
      prompts.push({ id: String(card.id), question, answers })
    }
  }
  const rand = mulberry32(opts.seed ?? Date.now())
  for (let i = prompts.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    const tmp = prompts[i]!
    prompts[i] = prompts[j]!
    prompts[j] = tmp
  }
  return prompts.slice(0, Math.max(1, opts.limit ?? 10))
}
