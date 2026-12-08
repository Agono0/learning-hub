/**
 * Single-elimination tournaments over league players. Brackets are generated
 * deterministically from seed order; each match is a duel.
 */
/** One validation problem: the field, and what is wrong with it. */
export interface TournamentIssue {
  path: readonly PropertyKey[]
  message: string
}

export type TournamentParseResult<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: TournamentIssue[] } }

/**
 * What every caller used on this module's schemas: `parse` returns the value or
 * throws, `safeParse` returns the issues. A zod schema satisfies this shape
 * structurally, so a caller can pass either.
 */
export interface TournamentValidator<T> {
  parse(raw: unknown): T
  safeParse(raw: unknown): TournamentParseResult<T>
}

export interface TournamentMatch {
  round: number
  position: number
  playerA?: string
  playerB?: string
  winner?: string
  duelId?: string
}

export interface Tournament {
  id: string
  title: string
  seeds: string[]
  matches: TournamentMatch[]
  champion?: string
  createdAt: string
}

type Checked<T> = { ok: true; data: T } | { ok: false; issues: TournamentIssue[] }

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

function text(
  value: unknown,
  path: readonly PropertyKey[],
  min = 0,
  max?: number,
): TournamentIssue[] {
  if (typeof value !== 'string') return [{ path, message: 'Expected a string' }]
  if (value.length < min) {
    return [{ path, message: `String must contain at least ${min} character(s)` }]
  }
  if (max !== undefined && value.length > max) {
    return [{ path, message: `String must contain at most ${max} character(s)` }]
  }
  return []
}

function integer(
  value: unknown,
  path: readonly PropertyKey[],
  rule: { atLeast?: number } = {},
): TournamentIssue[] {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return [{ path, message: 'Expected a number' }]
  }
  if (!Number.isInteger(value)) return [{ path, message: 'Expected an integer' }]
  if (rule.atLeast !== undefined && value < rule.atLeast) {
    return [{ path, message: `Number must be greater than or equal to ${rule.atLeast}` }]
  }
  return []
}

/** Every element checked, every issue kept, the length window enforced. */
function listOf<T>(
  value: unknown,
  path: readonly PropertyKey[],
  item: (raw: unknown, path: readonly PropertyKey[]) => Checked<T>,
  rule: { atLeast?: number } = {},
): Checked<T[]> {
  if (!Array.isArray(value)) return { ok: false, issues: [{ path, message: 'Expected an array' }] }
  const issues: TournamentIssue[] = []
  const data: T[] = []
  value.forEach((raw, index) => {
    const result = item(raw, [...path, index])
    if (result.ok) data.push(result.data)
    else issues.push(...result.issues)
  })
  if (rule.atLeast !== undefined && value.length < rule.atLeast) {
    issues.push({ path, message: `Array must contain at least ${rule.atLeast} element(s)` })
  }
  return issues.length > 0 ? { ok: false, issues } : { ok: true, data }
}

function optionalText(
  raw: Record<string, unknown>,
  key: string,
  path: readonly PropertyKey[],
): TournamentIssue[] {
  return raw[key] === undefined ? [] : text(raw[key], [...path, key], 1)
}

function checkMatch(raw: unknown, path: readonly PropertyKey[]): Checked<TournamentMatch> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: TournamentIssue[] = []
  issues.push(...integer(raw.round, [...path, 'round'], { atLeast: 1 }))
  issues.push(...integer(raw.position, [...path, 'position'], { atLeast: 0 }))
  issues.push(...optionalText(raw, 'playerA', path))
  issues.push(...optionalText(raw, 'playerB', path))
  issues.push(...optionalText(raw, 'winner', path))
  issues.push(...optionalText(raw, 'duelId', path))
  if (issues.length > 0) return { ok: false, issues }
  const data: TournamentMatch = {
    round: raw.round as number,
    position: raw.position as number,
  }
  if (raw.playerA !== undefined) data.playerA = raw.playerA as string
  if (raw.playerB !== undefined) data.playerB = raw.playerB as string
  if (raw.winner !== undefined) data.winner = raw.winner as string
  if (raw.duelId !== undefined) data.duelId = raw.duelId as string
  return { ok: true, data }
}

function checkTournament(raw: unknown, path: readonly PropertyKey[]): Checked<Tournament> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: TournamentIssue[] = []
  issues.push(...text(raw.id, [...path, 'id'], 1))
  issues.push(...text(raw.title, [...path, 'title'], 1, 200))
  const seeds = listOf(
    raw.seeds,
    [...path, 'seeds'],
    (value, at) => {
      const found = text(value, at, 1)
      return found.length > 0 ? { ok: false, issues: found } : { ok: true, data: value as string }
    },
    { atLeast: 2 },
  )
  if (!seeds.ok) issues.push(...seeds.issues)
  const matches = listOf(raw.matches, [...path, 'matches'], checkMatch)
  if (!matches.ok) issues.push(...matches.issues)
  issues.push(...optionalText(raw, 'champion', path))
  issues.push(...text(raw.createdAt, [...path, 'createdAt'], 1))
  if (issues.length > 0 || !seeds.ok || !matches.ok) return { ok: false, issues }
  const data: Tournament = {
    id: raw.id as string,
    title: raw.title as string,
    seeds: seeds.data,
    matches: matches.data,
    createdAt: raw.createdAt as string,
  }
  if (raw.champion !== undefined) data.champion = raw.champion as string
  return { ok: true, data }
}

function describe(issues: readonly TournamentIssue[]): string {
  return issues
    .map((issue) => `${issue.path.map(String).join('.') || '(root)'}: ${issue.message}`)
    .join('; ')
}

/** Wrap a check into the parse/safeParse pair the module's callers use. */
function schemaOf<T>(
  check: (raw: unknown, path: readonly PropertyKey[]) => Checked<T>,
): TournamentValidator<T> {
  return {
    parse(raw: unknown): T {
      const result = check(raw, [])
      if (!result.ok) throw new Error(describe(result.issues))
      return result.data
    },
    safeParse(raw: unknown): TournamentParseResult<T> {
      const result = check(raw, [])
      return result.ok
        ? { success: true, data: result.data }
        : { success: false, error: { issues: result.issues } }
    },
  }
}

export const TournamentMatchSchema = schemaOf(checkMatch)

export const TournamentSchema = schemaOf(checkTournament)

function nextPowerOfTwo(n: number): number {
  let p = 1
  while (p < n) p *= 2
  return p
}

/**
 * Build a seeded single-elimination bracket. Seeds are paired 1-vs-last,
 * 2-vs-second-to-last, and byes (when the field is not a power of two) go to
 * the top seeds: a seed with no opponent in round 1 auto-advances.
 */
export function createTournament(
  id: string,
  title: string,
  seeds: string[],
  now?: string,
): Tournament {
  if (seeds.length < 2) throw new Error('a tournament needs at least 2 seeds')
  const size = nextPowerOfTwo(seeds.length)
  const matches: TournamentMatch[] = []
  // round 1 pairings: seed i vs seed (size-1-i); missing opponent = bye
  const round1Count = size / 2
  for (let pos = 0; pos < round1Count; pos++) {
    const a = seeds[pos]
    const b = seeds[size - 1 - pos]
    const match: TournamentMatch = { round: 1, position: pos }
    if (a !== undefined) match.playerA = a
    if (b !== undefined) match.playerB = b
    if (a !== undefined && b === undefined) match.winner = a // bye
    matches.push(match)
  }
  // later rounds: empty slots waiting on winners
  for (let round = 2, count = round1Count / 2; count >= 1; round++, count /= 2) {
    for (let pos = 0; pos < count; pos++) matches.push({ round, position: pos })
  }
  const t = TournamentSchema.parse({
    id,
    title,
    seeds,
    matches,
    createdAt: now ?? new Date().toISOString(),
  })
  return propagateByes(t)
}

/** Advance any match whose winner is decided into the next round's slot. */
export function propagateByes(tournament: Tournament): Tournament {
  const matches = tournament.matches.map((m) => ({ ...m }))
  let changed = true
  while (changed) {
    changed = false
    const rounds = Math.max(...matches.map((m) => m.round))
    for (let round = 1; round < rounds; round++) {
      const current = matches
        .filter((m) => m.round === round)
        .sort((a, b) => a.position - b.position)
      for (let i = 0; i < current.length; i += 2) {
        const m1 = current[i]
        const m2 = current[i + 1]
        const next = matches.find((m) => m.round === round + 1 && m.position === i / 2)
        if (!next) continue
        if (m1?.winner && !next.playerA) {
          next.playerA = m1.winner
          changed = true
        }
        if (m2?.winner && !next.playerB) {
          next.playerB = m2.winner
          changed = true
        }
      }
    }
  }
  // a final with both players decided by bye is impossible; champion needs a played final
  return TournamentSchema.parse({ ...tournament, matches })
}

/** Record a duel result for one open match and advance the winner. */
export function recordMatchResult(
  tournament: Tournament,
  round: number,
  position: number,
  winner: string,
  duelId?: string,
): Tournament {
  const matches = tournament.matches.map((m) => ({ ...m }))
  const match = matches.find((m) => m.round === round && m.position === position)
  if (!match) throw new Error(`no match at round ${round} position ${position}`)
  if (match.winner) throw new Error('match already decided')
  if (winner !== match.playerA && winner !== match.playerB) {
    throw new Error('winner must be one of the match players')
  }
  match.winner = winner
  match.duelId = duelId
  const advanced = propagateByes(TournamentSchema.parse({ ...tournament, matches }))
  const finalRound = Math.max(...advanced.matches.map((m) => m.round))
  const final = advanced.matches.find((m) => m.round === finalRound)
  const champion = final?.winner
  return TournamentSchema.parse({ ...advanced, ...(champion ? { champion } : {}) })
}

/** Matches ready to play: both players set, no winner yet. */
export function openMatches(tournament: Tournament): TournamentMatch[] {
  return tournament.matches.filter((m) => m.playerA && m.playerB && !m.winner)
}
