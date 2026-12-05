/**
 * Context Variability CLI command (`ctxv`).
 *
 *   ctxv status [--json]                          open session and recent sessions
 *   ctxv start <place> [--noise quiet|moderate|loud] [--tags a,b]
 *   ctxv end [--id N]
 *   ctxv log <place> <startISO> <endISO> [--noise N] [--tags a,b]   record a past session
 *   ctxv audit [--days 7..365] [--tz MINUTES] [--json]   recall by place and time of day
 *   ctxv goal add <label> <place> <fromHour> <toHour> [--noise N]
 *   ctxv goal archive <id>
 *
 * Calls the same repository functions as the web handler and the MCP tools.
 */
import {
  ContextLimitError,
  ContextValidationError,
  addContextGoal,
  archiveContextGoal,
  endContextSession,
  getOpenContextSession,
  listContextGoals,
  listContextSessions,
  logContextSession,
  runContextAuditDb,
  startContextSession,
} from '@learning-hub/db/repos/context-variability'
import type { RegisteredCommand } from './registry'

const USAGE =
  'usage: ctxv status | start <place> [--noise N] [--tags a,b] | end [--id N] | log <place> <startISO> <endISO> [--noise N] [--tags a,b] | audit [--days 7..365] [--tz MINUTES] | goal add <label> <place> <from> <to> [--noise N] | goal archive <id>'

function flag(args: string[], name: string): string | undefined {
  const i = args.indexOf(name)
  return i !== -1 && i + 1 < args.length ? args[i + 1] : undefined
}

function positionals(args: string[]): string[] {
  const out: string[] = []
  for (let i = 0; i < args.length; i++) {
    const a = args[i] as string
    if (a === '--json') continue
    if (a.startsWith('--')) {
      i++
      continue
    }
    out.push(a)
  }
  return out
}

function fail(message: string): void {
  console.error(message)
  process.exitCode = 1
}

/** `--tags a,b` as a list; undefined when absent. Limits are checked by the repository. */
function tagsFlag(args: string[]): string[] | undefined {
  const raw = flag(args, '--tags')
  return raw === undefined
    ? undefined
    : raw
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
}

/** An integer flag within [min, max]. Out of range or not a number is a validation error, never clamped. */
function intFlag(args: string[], name: string, min: number, max: number): number | undefined {
  const raw = flag(args, name)
  if (raw === undefined) return undefined
  const n = Number(raw)
  if (raw.trim() === '' || !Number.isInteger(n) || n < min || n > max)
    throw new ContextValidationError(`${name} must be a whole number from ${min} to ${max}`)
  return n
}

const pct = (n: number | null) => (n === null ? 'n/a' : `${Math.round(n * 100)}%`)

/** Run one `ctxv` invocation. Exported for tests. */
export async function contextVariabilityCommand(args: string[]): Promise<void> {
  const [sub = 'status', ...rest] = args
  const asJson = args.includes('--json')
  const pos = positionals(rest)
  try {
    if (sub === 'status') {
      const open = getOpenContextSession()
      const sessions = listContextSessions(10)
      if (asJson) return console.log(JSON.stringify({ ok: true, open, sessions }, null, 2))
      console.log(open ? `Studying at ${open.place} since ${open.startedAt}` : 'No open session.')
      for (const s of sessions)
        console.log(`  ${s.startedAt}  ${s.place}${s.endedAt ? '' : ' (open)'}`)
      return
    }
    if (sub === 'start') {
      if (!pos[0]) return fail(USAGE)
      const r = startContextSession({
        place: pos[0],
        noise: flag(rest, '--noise') ?? null,
        tags: tagsFlag(rest),
      })
      if (asJson) return console.log(JSON.stringify({ ok: true, ...r }, null, 2))
      console.log(
        r.created ? `Started at ${r.session.place}.` : `Already studying at ${r.session.place}.`,
      )
      return
    }
    if (sub === 'end') {
      const s = endContextSession(intFlag(rest, '--id', 1, Number.MAX_SAFE_INTEGER))
      if (!s) return fail('No open session to end.')
      if (asJson) return console.log(JSON.stringify({ ok: true, session: s }, null, 2))
      console.log(`Ended session at ${s.place}.`)
      return
    }
    if (sub === 'log') {
      const [place, startedAt, endedAt] = pos
      if (!place || !startedAt || !endedAt) return fail(USAGE)
      const r = logContextSession({
        place,
        startedAt,
        endedAt,
        noise: flag(rest, '--noise') ?? null,
        tags: tagsFlag(rest),
      })
      if (asJson) return console.log(JSON.stringify({ ok: true, ...r }, null, 2))
      console.log(r.created ? 'Logged.' : 'Already logged.')
      return
    }
    if (sub === 'audit') {
      // Out-of-range values are rejected like the web API and the MCP tool, not clamped.
      const run = runContextAuditDb({
        windowDays: intFlag(rest, '--days', 7, 365) ?? 60,
        tzOffsetMinutes: intFlag(rest, '--tz', -840, 840),
      })
      if (asJson) return console.log(JSON.stringify({ ok: true, ...run }, null, 2))
      console.log(run.report.headline)
      for (const g of run.audit.byPlace)
        console.log(`  ${g.key.padEnd(18)} ${String(g.n).padStart(5)} reviews  ${pct(g.rate)}`)
      for (const a of run.report.advice) console.log(`- ${a}`)
      for (const g of run.audit.goals)
        console.log(`Goal ${g.label}: ${g.status}, ${g.reviewsToFamiliar} reviews to familiar`)
      return
    }
    if (sub === 'goal') {
      const [action, ...gp] = pos
      if (action === 'add') {
        const [label, place, from, to] = gp
        if (!label || !place || from === undefined || to === undefined) return fail(USAGE)
        const r = addContextGoal({
          label,
          place,
          startHour: Number(from),
          endHour: Number(to),
          noise: flag(rest, '--noise') ?? null,
        })
        if (asJson) return console.log(JSON.stringify({ ok: true, ...r }, null, 2))
        console.log(`${r.created ? 'Added' : 'Updated'} goal #${r.goal.id}.`)
        return
      }
      if (action === 'archive') {
        const id = Number(gp[0])
        if (!Number.isInteger(id)) return fail(USAGE)
        if (!archiveContextGoal(id)) return fail('Goal not found.')
        console.log('Archived.')
        return
      }
      if (!action) {
        const goals = listContextGoals()
        if (asJson) return console.log(JSON.stringify({ ok: true, goals }, null, 2))
        for (const g of goals)
          console.log(`#${g.id} ${g.label} ${g.place} ${g.startHour}-${g.endHour}`)
        return
      }
    }
    fail(USAGE)
  } catch (e) {
    if (e instanceof ContextValidationError || e instanceof ContextLimitError)
      return fail(e.message)
    throw e
  }
}

export const contextVariabilityCommands: RegisteredCommand[] = [
  {
    name: 'ctxv',
    description: 'Context variability: log where you study and audit recall across places',
    usage: '[status|start|end|log|audit|goal]',
    run: (runArgs) => contextVariabilityCommand(runArgs),
  },
]
