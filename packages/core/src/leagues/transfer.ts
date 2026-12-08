/**
 * League transfer envelopes (`lh-leagues-transfer/v1`) — portable full-state
 * export/import of a competitive league: config, players, closed rounds,
 * duels, tournaments, season archives and Elo history. Used to move a league
 * between devices (local-first has no server authority) or to back one up.
 * Pure domain logic; persistence mapping lives in packages/db repos/leagues.
 */
import { hashString } from '../math'
import { LeagueSchema, type League } from './engine'
import { DuelSchema, type Duel } from './duels'
import { TournamentSchema, type Tournament } from './tournaments'

export const LEAGUE_TRANSFER_SCHEMA = 'lh-leagues-transfer/v1'

/** One validation problem: the field, and what is wrong with it. */
export interface LeagueTransferIssue {
  path: readonly PropertyKey[]
  message: string
}

export type LeagueTransferParseResult<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: LeagueTransferIssue[] } }

/**
 * What every caller used on this module's schemas: `parse` returns the value or
 * throws, `safeParse` returns the issues. A zod schema satisfies this shape
 * structurally, so a caller can pass either.
 */
export interface LeagueTransferValidator<T> {
  parse(raw: unknown): T
  safeParse(raw: unknown): LeagueTransferParseResult<T>
}

/**
 * The part of a nested schema this module composes: its `safeParse`. A zod
 * schema and a hand-written validator both satisfy it, so a payload field can
 * be either while the modules are converted one at a time.
 */
interface FieldSchema<T> {
  safeParse(
    raw: unknown,
  ):
    | { success: true; data: T }
    | {
        success: false
        error: { issues: readonly { path: readonly PropertyKey[]; message: string }[] }
      }
}

/** One closed round, in the shape the db stores it. */
export interface TransferRoundRow {
  round: number
  closedAt: string
  promotionsJson: { handle: string; from: string; to: string }[]
  relegationsJson: { handle: string; from: string; to: string }[]
  winnersJson: { tier: string; handle: string }[]
}

/** One league player row, in the shape the db stores it. */
export interface TransferPlayerRow {
  handle: string
  tier: string
  points: number
  seasonPoints: number
  roundsWon: number
  duelsWon: number
  duelsLost: number
  elo: number
  joinedAt: string
}

/** One player's final standing in an archived season. */
export interface TransferStanding {
  handle: string
  tier: string
  seasonPoints: number
  roundsWon: number
  elo: number
}

/** One archived season with its final standings. */
export interface TransferSeasonRow {
  season: number
  champion: string | null
  finalStandingsJson: TransferStanding[]
  closedAt: string
}

/** One Elo rating change, keyed by duel slug rather than a foreign id. */
export interface TransferEloEventRow {
  /** Slug of the duel this event belongs to (ids are remapped on import). */
  duelSlug: string
  handle: string
  opponent: string
  result: 'win' | 'loss' | 'draw'
  eloBefore: number
  eloAfter: number
  createdAt: string
}

/** A duel plus the db-side status fields that travel with it. */
export interface TransferDuelRow {
  duel: Duel
  status: 'open' | 'complete'
  winner: string | null
  completedAt: string | null
  createdAt: string
}

/** A tournament plus the db-side status fields that travel with it. */
export interface TransferTournamentRow {
  tournament: Tournament
  status: 'open' | 'complete'
  createdAt: string
}

/**
 * The transferable payload. Duels and tournaments travel as their core
 * schema payloads (id = public slug) plus the db-side status fields, so an
 * import can rebuild rows without trusting foreign autoincrement ids.
 */
export interface LeagueTransferPayload {
  league: League
  players: TransferPlayerRow[]
  rounds: TransferRoundRow[]
  duels: TransferDuelRow[]
  tournaments: TransferTournamentRow[]
  seasons: TransferSeasonRow[]
  eloEvents: TransferEloEventRow[]
}

/** A checksummed transfer envelope. */
export interface LeagueTransfer {
  v: 1
  schema: typeof LEAGUE_TRANSFER_SCHEMA
  exportedAt: string
  payload: LeagueTransferPayload
  checksum: string
}

type Checked<T> = { ok: true; data: T } | { ok: false; issues: LeagueTransferIssue[] }

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

function text(
  value: unknown,
  path: readonly PropertyKey[],
  min = 0,
  max?: number,
): LeagueTransferIssue[] {
  if (typeof value !== 'string') return [{ path, message: 'Expected a string' }]
  if (value.length < min) {
    return [{ path, message: `String must contain at least ${min} character(s)` }]
  }
  if (max !== undefined && value.length > max) {
    return [{ path, message: `String must contain at most ${max} character(s)` }]
  }
  return []
}

/** A nullable string: `null` is a value here, `undefined` is not. */
function nullableText(value: unknown, path: readonly PropertyKey[]): LeagueTransferIssue[] {
  if (value === null) return []
  if (typeof value !== 'string') return [{ path, message: 'Expected a string or null' }]
  return []
}

function integer(
  value: unknown,
  path: readonly PropertyKey[],
  rule: { atLeast?: number } = {},
): LeagueTransferIssue[] {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return [{ path, message: 'Expected a number' }]
  }
  if (!Number.isInteger(value)) return [{ path, message: 'Expected an integer' }]
  if (rule.atLeast !== undefined && value < rule.atLeast) {
    return [{ path, message: `Number must be greater than or equal to ${rule.atLeast}` }]
  }
  return []
}

function oneOf<T extends string>(
  value: unknown,
  path: readonly PropertyKey[],
  allowed: readonly T[],
): LeagueTransferIssue[] {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? []
    : [{ path, message: `Invalid enum value. Expected one of ${allowed.join(' | ')}` }]
}

/** Every element checked, every issue kept. */
function listOf<T>(
  value: unknown,
  path: readonly PropertyKey[],
  item: (raw: unknown, path: readonly PropertyKey[]) => Checked<T>,
): Checked<T[]> {
  if (!Array.isArray(value)) return { ok: false, issues: [{ path, message: 'Expected an array' }] }
  const issues: LeagueTransferIssue[] = []
  const data: T[] = []
  value.forEach((raw, index) => {
    const result = item(raw, [...path, index])
    if (result.ok) data.push(result.data)
    else issues.push(...result.issues)
  })
  return issues.length > 0 ? { ok: false, issues } : { ok: true, data }
}

/** Run a nested schema and re-root its issues under this field's path. */
function field<T>(
  schema: FieldSchema<T>,
  raw: unknown,
  path: readonly PropertyKey[],
): Checked<T> {
  const result = schema.safeParse(raw)
  if (result.success) return { ok: true, data: result.data }
  return {
    ok: false,
    issues: result.error.issues.map((issue) => ({
      path: [...path, ...issue.path],
      message: issue.message,
    })),
  }
}

function plainTexts(
  keys: readonly string[],
): (raw: unknown, path: readonly PropertyKey[]) => Checked<Record<string, string>> {
  return (raw, path) => {
    if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
    const issues: LeagueTransferIssue[] = []
    const data: Record<string, string> = {}
    for (const key of keys) {
      issues.push(...text(raw[key], [...path, key]))
      if (typeof raw[key] === 'string') data[key] = raw[key] as string
    }
    return issues.length > 0 ? { ok: false, issues } : { ok: true, data }
  }
}

const checkPromotion = plainTexts(['handle', 'from', 'to'])
const checkRelegation = plainTexts(['handle', 'from', 'to'])
const checkWinner = plainTexts(['tier', 'handle'])

function checkRoundRow(raw: unknown, path: readonly PropertyKey[]): Checked<TransferRoundRow> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: LeagueTransferIssue[] = []
  issues.push(...integer(raw.round, [...path, 'round'], { atLeast: 0 }))
  issues.push(...text(raw.closedAt, [...path, 'closedAt']))
  const promotions = listOf(raw.promotionsJson, [...path, 'promotionsJson'], checkPromotion)
  if (!promotions.ok) issues.push(...promotions.issues)
  const relegations = listOf(raw.relegationsJson, [...path, 'relegationsJson'], checkRelegation)
  if (!relegations.ok) issues.push(...relegations.issues)
  const winners = listOf(raw.winnersJson, [...path, 'winnersJson'], checkWinner)
  if (!winners.ok) issues.push(...winners.issues)
  if (issues.length > 0 || !promotions.ok || !relegations.ok || !winners.ok) {
    return { ok: false, issues }
  }
  return {
    ok: true,
    data: {
      round: raw.round as number,
      closedAt: raw.closedAt as string,
      promotionsJson: promotions.data as TransferRoundRow['promotionsJson'],
      relegationsJson: relegations.data as TransferRoundRow['relegationsJson'],
      winnersJson: winners.data as TransferRoundRow['winnersJson'],
    },
  }
}

function checkPlayerRow(raw: unknown, path: readonly PropertyKey[]): Checked<TransferPlayerRow> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: LeagueTransferIssue[] = []
  issues.push(...text(raw.handle, [...path, 'handle'], 1))
  issues.push(...text(raw.tier, [...path, 'tier']))
  issues.push(...integer(raw.points, [...path, 'points']))
  issues.push(...integer(raw.seasonPoints, [...path, 'seasonPoints']))
  issues.push(...integer(raw.roundsWon, [...path, 'roundsWon'], { atLeast: 0 }))
  issues.push(...integer(raw.duelsWon, [...path, 'duelsWon'], { atLeast: 0 }))
  issues.push(...integer(raw.duelsLost, [...path, 'duelsLost'], { atLeast: 0 }))
  issues.push(...integer(raw.elo, [...path, 'elo']))
  issues.push(...text(raw.joinedAt, [...path, 'joinedAt']))
  if (issues.length > 0) return { ok: false, issues }
  return {
    ok: true,
    data: {
      handle: raw.handle as string,
      tier: raw.tier as string,
      points: raw.points as number,
      seasonPoints: raw.seasonPoints as number,
      roundsWon: raw.roundsWon as number,
      duelsWon: raw.duelsWon as number,
      duelsLost: raw.duelsLost as number,
      elo: raw.elo as number,
      joinedAt: raw.joinedAt as string,
    },
  }
}

function checkStanding(raw: unknown, path: readonly PropertyKey[]): Checked<TransferStanding> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: LeagueTransferIssue[] = []
  issues.push(...text(raw.handle, [...path, 'handle']))
  issues.push(...text(raw.tier, [...path, 'tier']))
  issues.push(...integer(raw.seasonPoints, [...path, 'seasonPoints']))
  issues.push(...integer(raw.roundsWon, [...path, 'roundsWon'], { atLeast: 0 }))
  issues.push(...integer(raw.elo, [...path, 'elo']))
  if (issues.length > 0) return { ok: false, issues }
  return {
    ok: true,
    data: {
      handle: raw.handle as string,
      tier: raw.tier as string,
      seasonPoints: raw.seasonPoints as number,
      roundsWon: raw.roundsWon as number,
      elo: raw.elo as number,
    },
  }
}

function checkSeasonRow(raw: unknown, path: readonly PropertyKey[]): Checked<TransferSeasonRow> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: LeagueTransferIssue[] = []
  issues.push(...integer(raw.season, [...path, 'season'], { atLeast: 1 }))
  issues.push(...nullableText(raw.champion, [...path, 'champion']))
  const standings = listOf(raw.finalStandingsJson, [...path, 'finalStandingsJson'], checkStanding)
  if (!standings.ok) issues.push(...standings.issues)
  issues.push(...text(raw.closedAt, [...path, 'closedAt']))
  if (issues.length > 0 || !standings.ok) return { ok: false, issues }
  return {
    ok: true,
    data: {
      season: raw.season as number,
      champion: raw.champion as string | null,
      finalStandingsJson: standings.data,
      closedAt: raw.closedAt as string,
    },
  }
}

const ELO_RESULTS = ['win', 'loss', 'draw'] as const

function checkEloEventRow(
  raw: unknown,
  path: readonly PropertyKey[],
): Checked<TransferEloEventRow> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: LeagueTransferIssue[] = []
  issues.push(...text(raw.duelSlug, [...path, 'duelSlug']))
  issues.push(...text(raw.handle, [...path, 'handle']))
  issues.push(...text(raw.opponent, [...path, 'opponent']))
  issues.push(...oneOf(raw.result, [...path, 'result'], ELO_RESULTS))
  issues.push(...integer(raw.eloBefore, [...path, 'eloBefore']))
  issues.push(...integer(raw.eloAfter, [...path, 'eloAfter']))
  issues.push(...text(raw.createdAt, [...path, 'createdAt']))
  if (issues.length > 0) return { ok: false, issues }
  return {
    ok: true,
    data: {
      duelSlug: raw.duelSlug as string,
      handle: raw.handle as string,
      opponent: raw.opponent as string,
      result: raw.result as TransferEloEventRow['result'],
      eloBefore: raw.eloBefore as number,
      eloAfter: raw.eloAfter as number,
      createdAt: raw.createdAt as string,
    },
  }
}

const TRANSFER_STATUSES = ['open', 'complete'] as const

function checkDuelRow(raw: unknown, path: readonly PropertyKey[]): Checked<TransferDuelRow> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: LeagueTransferIssue[] = []
  const duel = field(DuelSchema, raw.duel, [...path, 'duel'])
  if (!duel.ok) issues.push(...duel.issues)
  issues.push(...oneOf(raw.status, [...path, 'status'], TRANSFER_STATUSES))
  issues.push(...nullableText(raw.winner, [...path, 'winner']))
  issues.push(...nullableText(raw.completedAt, [...path, 'completedAt']))
  issues.push(...text(raw.createdAt, [...path, 'createdAt']))
  if (issues.length > 0 || !duel.ok) return { ok: false, issues }
  return {
    ok: true,
    data: {
      duel: duel.data,
      status: raw.status as TransferDuelRow['status'],
      winner: raw.winner as string | null,
      completedAt: raw.completedAt as string | null,
      createdAt: raw.createdAt as string,
    },
  }
}

function checkTournamentRow(
  raw: unknown,
  path: readonly PropertyKey[],
): Checked<TransferTournamentRow> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: LeagueTransferIssue[] = []
  const tournament = field(TournamentSchema, raw.tournament, [...path, 'tournament'])
  if (!tournament.ok) issues.push(...tournament.issues)
  issues.push(...oneOf(raw.status, [...path, 'status'], TRANSFER_STATUSES))
  issues.push(...text(raw.createdAt, [...path, 'createdAt']))
  if (issues.length > 0 || !tournament.ok) return { ok: false, issues }
  return {
    ok: true,
    data: {
      tournament: tournament.data,
      status: raw.status as TransferTournamentRow['status'],
      createdAt: raw.createdAt as string,
    },
  }
}

function checkPayload(raw: unknown, path: readonly PropertyKey[]): Checked<LeagueTransferPayload> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: LeagueTransferIssue[] = []
  const league = field(LeagueSchema, raw.league, [...path, 'league'])
  if (!league.ok) issues.push(...league.issues)
  const players = listOf(raw.players, [...path, 'players'], checkPlayerRow)
  if (!players.ok) issues.push(...players.issues)
  const rounds = listOf(raw.rounds, [...path, 'rounds'], checkRoundRow)
  if (!rounds.ok) issues.push(...rounds.issues)
  const duels = listOf(raw.duels, [...path, 'duels'], checkDuelRow)
  if (!duels.ok) issues.push(...duels.issues)
  const tournaments = listOf(raw.tournaments, [...path, 'tournaments'], checkTournamentRow)
  if (!tournaments.ok) issues.push(...tournaments.issues)
  const seasons = listOf(raw.seasons, [...path, 'seasons'], checkSeasonRow)
  if (!seasons.ok) issues.push(...seasons.issues)
  const eloEvents = listOf(raw.eloEvents, [...path, 'eloEvents'], checkEloEventRow)
  if (!eloEvents.ok) issues.push(...eloEvents.issues)
  if (
    issues.length > 0 ||
    !league.ok ||
    !players.ok ||
    !rounds.ok ||
    !duels.ok ||
    !tournaments.ok ||
    !seasons.ok ||
    !eloEvents.ok
  ) {
    return { ok: false, issues }
  }
  return {
    ok: true,
    data: {
      league: league.data,
      players: players.data,
      rounds: rounds.data,
      duels: duels.data,
      tournaments: tournaments.data,
      seasons: seasons.data,
      eloEvents: eloEvents.data,
    },
  }
}

function checkEnvelope(raw: unknown, path: readonly PropertyKey[]): Checked<LeagueTransfer> {
  if (!isPlainObject(raw)) return { ok: false, issues: [{ path, message: 'Expected an object' }] }
  const issues: LeagueTransferIssue[] = []
  if (raw.v !== 1) {
    issues.push({ path: [...path, 'v'], message: 'Invalid literal value, expected 1' })
  }
  if (raw.schema !== LEAGUE_TRANSFER_SCHEMA) {
    issues.push({
      path: [...path, 'schema'],
      message: `Invalid literal value, expected "${LEAGUE_TRANSFER_SCHEMA}"`,
    })
  }
  issues.push(...text(raw.exportedAt, [...path, 'exportedAt']))
  const payload = checkPayload(raw.payload, [...path, 'payload'])
  if (!payload.ok) issues.push(...payload.issues)
  issues.push(...text(raw.checksum, [...path, 'checksum'], 4))
  if (issues.length > 0 || !payload.ok) return { ok: false, issues }
  return {
    ok: true,
    data: {
      v: 1,
      schema: LEAGUE_TRANSFER_SCHEMA,
      exportedAt: raw.exportedAt as string,
      payload: payload.data,
      checksum: raw.checksum as string,
    },
  }
}

function describe(issues: readonly LeagueTransferIssue[]): string {
  return issues
    .map((issue) => `${issue.path.map(String).join('.') || '(root)'}: ${issue.message}`)
    .join('; ')
}

/** Wrap a check into the parse/safeParse pair the module's callers use. */
function schemaOf<T>(
  check: (raw: unknown, path: readonly PropertyKey[]) => Checked<T>,
): LeagueTransferValidator<T> {
  return {
    parse(raw: unknown): T {
      const result = check(raw, [])
      if (!result.ok) throw new Error(describe(result.issues))
      return result.data
    },
    safeParse(raw: unknown): LeagueTransferParseResult<T> {
      const result = check(raw, [])
      return result.ok
        ? { success: true, data: result.data }
        : { success: false, error: { issues: result.issues } }
    },
  }
}

export const leagueTransferPayloadSchema = schemaOf(checkPayload)

export const leagueTransferSchema = schemaOf(checkEnvelope)

/** Stable JSON for checksumming (key order is fixed by construction). */
export function checksumTransferPayload(payload: LeagueTransferPayload): string {
  return hashString(JSON.stringify(payload)).toString(16).padStart(8, '0')
}

/** Wrap a gathered payload into a checksummed transfer envelope. */
export function createLeagueTransfer(input: LeagueTransferPayload): LeagueTransfer {
  // Normalize through the schema first so the checksum is computed over the
  // same canonical key order that parseLeagueTransfer re-serializes.
  const payload = leagueTransferPayloadSchema.parse(input)
  return {
    v: 1,
    schema: LEAGUE_TRANSFER_SCHEMA,
    exportedAt: new Date().toISOString(),
    payload,
    checksum: checksumTransferPayload(payload),
  }
}

/**
 * Parse and verify a transfer envelope (JSON string or already-parsed
 * object). Throws on schema violations and on checksum mismatch — a
 * hand-edited export is rejected, not silently half-imported.
 */
export function parseLeagueTransfer(raw: string | unknown): LeagueTransfer {
  const value = typeof raw === 'string' ? JSON.parse(raw) : raw
  const transfer = leagueTransferSchema.parse(value)
  if (transfer.checksum !== checksumTransferPayload(transfer.payload)) {
    throw new Error('league transfer checksum mismatch — the file was edited or corrupted')
  }
  return transfer
}
