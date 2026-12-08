/**
 * Read model for a remote league's public state, shared by the web panel and
 * the CLI. The reply comes from another
 * server, so it is treated as untrusted: parsed with a strict schema, names are
 * cleaned and capped, and anything unexpected yields null instead of a throw.
 *
 * Members are listed alphabetically, never ranked. Points are local activity
 * scoring from signed mutations, not a skill measure.
 */
export const MAX_ROSTER_ROWS = 200
export const MAX_MOD_ROWS = 20
const MAX_NAME = 40

/** One player row in the authority's league state. */
interface RemotePlayer {
  handle: string
  seasonPoints: number
  duelsWon: number
  duelsLost: number
}

/** One moderation-log row in the authority's league state. */
interface RemoteModEntry {
  at: number
  by: string
  action: 'remove' | 'unblock' | 'transfer'
  target: string
}

/** The league state the roster is read from, with every default already filled. */
interface RemoteLeagueState {
  league: { title: string; currentRound: number; players: RemotePlayer[] }
  aliases: Record<string, string>
  inviteOnly: boolean
  liveInvites: number
  blocked: string[]
  modLog: RemoteModEntry[]
}

const MOD_ACTIONS = ['remove', 'unblock', 'transfer'] as const

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

/** A string inside the length window, or null. */
function readText(value: unknown, min: number, max?: number): string | null {
  if (typeof value !== 'string') return null
  if (value.length < min) return null
  if (max !== undefined && value.length > max) return null
  return value
}

/** An integer inside the bounds, or null. */
function readInteger(value: unknown, atLeast?: number, atMost?: number): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isInteger(value)) return null
  if (atLeast !== undefined && value < atLeast) return null
  if (atMost !== undefined && value > atMost) return null
  return value
}

/** A `*Schema.default(0)` integer: absent means the default. */
function readIntegerOr(
  value: unknown,
  atLeast: number | undefined,
  atMost: number | undefined,
  fallback: number,
): number | null {
  return value === undefined ? fallback : readInteger(value, atLeast, atMost)
}

function readPlayer(raw: unknown): RemotePlayer | null {
  if (!isPlainObject(raw)) return null
  const handle = readText(raw.handle, 1, 64)
  const seasonPoints = readIntegerOr(raw.seasonPoints, 0, 10_000_000, 0)
  const duelsWon = readIntegerOr(raw.duelsWon, 0, undefined, 0)
  const duelsLost = readIntegerOr(raw.duelsLost, 0, undefined, 0)
  if (handle === null || seasonPoints === null || duelsWon === null || duelsLost === null) {
    return null
  }
  return { handle, seasonPoints, duelsWon, duelsLost }
}

function readModEntry(raw: unknown): RemoteModEntry | null {
  if (!isPlainObject(raw)) return null
  const at = readInteger(raw.at)
  const by = readText(raw.by, 0)
  const action = raw.action
  const target = readText(raw.target, 0)
  if (at === null || by === null || target === null) return null
  if (typeof action !== 'string' || !(MOD_ACTIONS as readonly string[]).includes(action)) {
    return null
  }
  return { at, by, action: action as RemoteModEntry['action'], target }
}

function readAliases(raw: unknown): Record<string, string> | null {
  if (raw === undefined) return {}
  if (!isPlainObject(raw)) return null
  const aliases: Record<string, string> = {}
  for (const [handle, alias] of Object.entries(raw)) {
    if (typeof alias !== 'string') return null
    aliases[handle] = alias
  }
  return aliases
}

function readStringList(raw: unknown, max: number): string[] | null {
  if (raw === undefined) return []
  if (!Array.isArray(raw) || raw.length > max) return null
  const values: string[] = []
  for (const value of raw) {
    if (typeof value !== 'string') return null
    values.push(value)
  }
  return values
}

/**
 * The state schema this module used to parse with, written out: every field the
 * roster reads, every default it relied on, and null for anything unexpected.
 */
function readState(raw: unknown): RemoteLeagueState | null {
  if (!isPlainObject(raw)) return null
  const league = raw.league
  if (!isPlainObject(league)) return null
  const title = readText(league.title, 1, 200)
  const currentRound = readIntegerOr(league.currentRound, 0, undefined, 0)
  const players = readPlayers(league.players)
  if (title === null || currentRound === null || players === null) return null
  const aliases = readAliases(raw.aliases)
  const inviteOnly = raw.inviteOnly === undefined ? false : raw.inviteOnly
  const liveInvites = readIntegerOr(raw.liveInvites, 0, 10_000, 0)
  const blocked = readStringList(raw.blocked, 1000)
  const modLog = readModLog(raw.modLog)
  if (aliases === null || liveInvites === null || blocked === null || modLog === null) return null
  if (typeof inviteOnly !== 'boolean') return null
  return {
    league: { title, currentRound, players },
    aliases,
    inviteOnly,
    liveInvites,
    blocked,
    modLog,
  }
}

function readPlayers(raw: unknown): RemotePlayer[] | null {
  if (!Array.isArray(raw) || raw.length > 1000) return null
  const players: RemotePlayer[] = []
  for (const value of raw) {
    const player = readPlayer(value)
    if (player === null) return null
    players.push(player)
  }
  return players
}

function readModLog(raw: unknown): RemoteModEntry[] | null {
  if (raw === undefined) return []
  if (!Array.isArray(raw) || raw.length > 1000) return null
  const entries: RemoteModEntry[] = []
  for (const value of raw) {
    const entry = readModEntry(value)
    if (entry === null) return null
    entries.push(entry)
  }
  return entries
}

export interface RosterMember {
  name: string
  activityPoints: number
  duels: number
}

export interface ModerationRow {
  at: number
  action: 'remove' | 'unblock' | 'transfer'
  /** Alias of the founder who acted, or "a founder" if unknown. */
  by: string
  /** Alias if still known, otherwise "a former member". */
  target: string
}

export interface RemoteRoster {
  blockedCount: number
  /** Newest first, at most MAX_MOD_ROWS. */
  moderation: ModerationRow[]
  title: string
  round: number
  inviteOnly: boolean
  liveInvites: number
  members: RosterMember[]
  /** Members beyond MAX_ROSTER_ROWS that are not listed. */
  hidden: number
}

/** Remove control and bidi-override characters, collapse spaces, cap length. */
export function cleanName(raw: string): string {
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return cleaned.length > MAX_NAME ? `${cleaned.slice(0, MAX_NAME - 1)}…` : cleaned
}

/**
 * Accepts the route's `{ ok, remote }` envelope or the bare authority view.
 * Returns null when the reply is not a usable league state.
 */
export function parseRemoteRoster(raw: unknown): RemoteRoster | null {
  let candidate: unknown = raw
  if (raw && typeof raw === 'object' && 'remote' in raw) {
    const env = raw as { ok?: unknown; remote?: unknown }
    if (env.ok !== true) return null
    candidate = env.remote
  }
  const parsed = readState(candidate)
  if (parsed === null) return null
  const { league, aliases, inviteOnly, liveInvites, blocked, modLog } = parsed
  const nameOf = (h: string, fallback: string) => cleanName(aliases[h] ?? '') || fallback
  const all: RosterMember[] = league.players.map((p) => ({
    name: cleanName(aliases[p.handle] ?? '') || 'member',
    activityPoints: p.seasonPoints,
    duels: p.duelsWon + p.duelsLost,
  }))
  all.sort((a, b) => a.name.localeCompare(b.name) || a.activityPoints - b.activityPoints)
  return {
    title: cleanName(league.title) || 'League',
    round: league.currentRound,
    inviteOnly,
    liveInvites,
    blockedCount: blocked.length,
    moderation: modLog
      .slice(-MAX_MOD_ROWS)
      .reverse()
      .map((e) => ({
        at: e.at,
        action: e.action,
        by: nameOf(e.by, 'a founder'),
        target: nameOf(e.target, 'a former member'),
      })),
    members: all.slice(0, MAX_ROSTER_ROWS),
    hidden: Math.max(0, all.length - MAX_ROSTER_ROWS),
  }
}

/** Plain-text lines for a terminal: the same roster, still alphabetical and never ranked. */
export function describeRosterLines(roster: RemoteRoster): string[] {
  const lines = [`${roster.title} · round ${roster.round}`]
  lines.push(
    roster.inviteOnly
      ? `Invite only · ${roster.liveInvites} live invite${roster.liveInvites === 1 ? '' : 's'}`
      : 'Open to join',
  )
  if (roster.members.length === 0) lines.push('No members yet.')
  for (const m of roster.members) {
    lines.push(`  ${m.name}  ${m.activityPoints} activity points · ${m.duels} duels`)
  }
  if (roster.hidden > 0) lines.push(`  ${roster.hidden} more not shown.`)
  if (roster.moderation.length > 0) {
    lines.push(`Moderation · ${roster.blockedCount} blocked`)
    for (const e of roster.moderation) {
      const when = new Date(e.at).toISOString().slice(0, 16).replace('T', ' ')
      const verb =
        e.action === 'remove' ? 'removed' : e.action === 'unblock' ? 'unblocked' : 'made founder'
      lines.push(`  ${when} UTC · ${e.by} ${verb} ${e.target}`)
    }
  }
  lines.push('Listed alphabetically. Activity points are not a ranking.')
  return lines
}
