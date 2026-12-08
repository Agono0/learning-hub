/**
 * Audit coverage against the real handler registry, resolved per write (PRM-040, PRM-042, PRM-044, PRM-047).
 *
 * `workspace-audit-trail.ts` appends a hash-chained row per call, and nothing enumerates which
 * mutations call it. This test is the enumerable version: it reads the handler registry, finds the
 * handlers that mutate, resolves what each one writes, and requires every write to reach an
 * `appendAuditEvent` call site, to be named in `NOT_AUDITED` with its own reason, to sit under an
 * area whose reason enumerates the family it writes, or to be named in `SECOND_PARTY_QUEUE`.
 *
 * It resolves per write rather than per import. The earlier version of this test counted a handler
 * as covered once it, or a module one hop away, contained an `appendAuditEvent(` call, which is a
 * count of imports: a handler was covered because it imported `@/lib/api`, which audits something
 * else entirely. Here each `@learning-hub/db` symbol a handler writes through is resolved to its own
 * body, followed transitively and cycle-safe inside `packages/db`, and a handler is covered only
 * when every write it makes reaches a row that way, or when the handler appends one itself.
 *
 * The rule for "mutates", stated so it can be argued with rather than guessed:
 *
 * - the handler module exports `POST`, `PATCH`, `PUT` or `DELETE`, and
 * - it either contains a drizzle write call (`\.insert(`, `\.update(`, `\.delete(`) in its own
 *   source, or imports a symbol from `@learning-hub/db` whose name begins with a write verb.
 *
 * What the per-write resolution finds is that most of the tree writes with no row: 350 handlers on
 * the day this landed, 19 of which the earlier module-granularity count called gaps and which in
 * fact audit in the handler itself - the forms and vault canvases, workspaces, page permissions,
 * guests and grants, billing, backup and the admin restore points. Those 19 are the measure proving
 * itself: the detector reads the tree, not a pattern.
 *
 * The rest are split by whether a second party is on the other side of the write. `audit-coverage-
 * areas.ts` carries one row per area with the families it covers and the marker that disqualifies a
 * handler in it; the ones a marker catches are named one per row in `SECOND_PARTY_QUEUE`, which is a
 * work queue and a one-way ratchet, not a list of reasons.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { AREAS, SECOND_PARTY_QUEUE } from './audit-coverage-areas'
import type { AreaReason, QueueEntry } from './audit-coverage-areas'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const REPO = resolve(WEB, '..', '..')
const REGISTRY = join(WEB, 'src', 'hub', 'handlers-registry.ts')
const DB_SRC = join(REPO, 'packages', 'db', 'src')

/** The two ways a write appends a row: the chain itself, and the workspace wrapper over it. */
const AUDIT_CALLS = ['appendAuditEvent(', 'writeAudit(']

const MUTATING_METHODS = ['POST', 'PATCH', 'PUT', 'DELETE'] as const

/** Imported db symbols whose name begins with one of these are treated as a write. */
const WRITE_VERBS = [
  'create', 'update', 'delete', 'set', 'save', 'revoke', 'grant', 'remove', 'record', 'purge',
  'prune', 'wipe', 'rotate', 'add', 'put', 'upsert', 'mark', 'link', 'unlink', 'transfer', 'accept',
  'invite', 'settle', 'void', 'correct', 'restore', 'attach', 'detach',
] as const

/**
 * Handlers whose write carries its own reason for having no chain row.
 *
 * A handler belongs here only when the reason is a property of the handler or of what it writes:
 * the caller's own content with no second party, a state that lives in memory and expires, a row
 * that already names its actor and time, or a record whose confidentiality is the point. Never
 * because filling the list made the test pass, and never "later": a reason that means "we will get
 * to it" is the thing this list exists to prevent, and it is why the second-party writes are named
 * in `SECOND_PARTY_QUEUE` as a queue rather than reasoned here.
 */
export const NOT_AUDITED: readonly { readonly path: string; readonly reason: string }[] = [
  {
    path: 'capture/mail/inbound',
    reason:
      "The owner's own mail arriving at their capture address: the row is the message, it names no second party, and the provider's message id and receipt time are on it.",
  },
  {
    path: 'courses/teaching',
    reason:
      "A study preference, not a decision about a person: the course's teaching system changes how material is presented, and the adaptation is the learner's own choice about their own study. No access, standing or record of another person changes.",
  },
  {
    path: 'curriculum/accommodations',
    reason:
      "A grant, a withdrawal and a review decision are stored on the accommodation row itself with `grantedBy`, the term it runs to and its review state, so a chain row would duplicate a record that already names who and when. The learner's own two actions change only their own view of their own line.",
  },
  {
    path: 'curriculum/assignments',
    reason:
      "Course material: an assignment is a teacher's document and a submission is the learner's own work. The grade a submission earns is recorded by moderation, which keeps its own actor and time; nothing here grants access or changes standing.",
  },
  {
    path: 'curriculum/banks',
    reason:
      "An author's own working document. A bank keeps its own version and reach list, and no learner's record changes until a course pins a version.",
  },
  {
    path: 'curriculum/banks/[id]',
    reason:
      "Edits to an author's own bank: the version moves on the bank itself and `preview` writes nothing at all. A course taking a version is a pin on the course, which is where that decision lives.",
  },
  {
    path: 'curriculum/course-lifecycle',
    reason:
      "A retirement is stored on the course's own lifecycle row with its reason, its note and who asked; an un-retirement and a copy write the acting account into the course's change log (LMS-167), and the delete refuses a course that has records rather than cascading.",
  },
  {
    path: 'curriculum/moderation',
    reason:
      'Second marking, adjudication, release and correction each write a moderation record with `actorId`, the value before and after, and the time, and nothing here shows a held value to a learner. The row that decides a mark already names who decided it.',
  },
  {
    path: 'curriculum/submissions',
    reason:
      "A learner handing in their own work. An extension is recorded on the extension row with `grantedBy`; the submission itself is the learner's own record of their own work and grants nothing.",
  },
  {
    path: 'curriculum/teaching',
    reason:
      'Adding or removing a teacher is written to `course_teacher_audit` with the teacher, the action and the time, which is the roster every reader of the course already shows.',
  },
  {
    path: 'databases/[id]/relations',
    reason:
      "A workspace's own database content: repairing one relation cell that points at a row that no longer exists. The chain records decisions about access to the workspace's data, not the data.",
  },
  {
    path: 'databases/[id]/row-templates',
    reason:
      "A workspace's own database content: saving a shape for a new row. It is the same data the people who own the workspace fill in, and it decides nothing about who may read it.",
  },
  {
    path: 'databases/[id]/row-templates/[templateId]',
    reason:
      "A workspace's own database content: editing or deleting one of its saved row shapes, which no other workspace reads.",
  },
  {
    path: 'databases/[id]/rows',
    reason:
      "A workspace's own database content: adding a row, or one from a saved shape. The row is the workspace's data, not a decision about access to it.",
  },
  {
    path: 'designs',
    reason:
      "The user's own design systems: create, edit, archive and set-active. `setActiveDesign` is already excluded as UI state, and the rest is the same person's own documents.",
  },
  {
    path: 'exam-profiles/templates/[id]/start',
    reason:
      "Starting a profile from a template copies a structure into the caller's own profile. It records no result and decides nothing about a learner.",
  },
  {
    path: 'f/[publicId]/start',
    reason:
      "Beginning a timed attempt: the start instant is server state for that respondent's own clock, and the row written is the attempt's own start time rather than a decision about anyone.",
  },
  {
    path: 'forms/[id]/draft',
    reason:
      "A responder's own draft answers, saved so they can resume. `saveFormDraft` is already excluded as the responder's own UI state, and it decides nothing about the form or another person.",
  },
  {
    path: 'hooks/[pathToken]',
    reason:
      'A call from another service: the address is the capability and there is no principal, so a row would have no actor to name. The call lands on the workspace stream as `webhook.received`, which is the record of it.',
  },
  {
    path: 'nearby/pairing',
    reason:
      "Pairing state lives in this process's memory only, is never logged and never persisted, and expires in 120 seconds. There is nothing left to audit after the fact.",
  },
  {
    path: 'nearby/session',
    reason:
      'One bounded exchange with a paired device. The session lifecycle is in memory, and the merge it performs writes a backup before it runs, which is the recoverable record of the change.',
  },
  {
    path: 'public/pages/[token]/report',
    reason:
      "A visitor's report about a published page: unauthenticated by design, capped three ways, and the reporter stored as a non-reversible key. There is no principal to name, and naming an address would defeat the reason it is hashed.",
  },
  {
    path: 'social/buddies',
    reason:
      "A learner's own pairing and visibility switches. A buddy is named by alias only and sees no card text, grades or notes, and `setShareSettings` is already excluded as UI state.",
  },
  {
    path: 'social/community-items',
    reason:
      'The shared library: share, copy, unshare, review and report on an item. A review records its decision, its path and its reason on the item, and `setCreditVisible` is already excluded as UI state.',
  },
  {
    path: 'social/copyright',
    reason:
      'A licence statement and a copyright report. A takedown and a restore are recorded on the item with `decidedBy` and `decidedAt`, and a report waits for a person rather than being decided automatically.',
  },
  {
    path: 'social/group-messages',
    reason:
      "Messages in a room, with their mentions, replies and the reader's own unread position. `markGroupRead` and `removePreview` are already excluded as UI state; posting is the room's own content.",
  },
  {
    path: 'social/guild-invites',
    reason:
      "Guild membership: an invite, a join by code, a checked leave. A join request's decision is recorded with `decidedBy` on the request row, and a code is returned once and never stored.",
  },
  {
    path: 'social/guild-requests',
    reason:
      "Asking to join a guild that approves joins, and deciding that request: the decision is written on the request row with `decidedBy`, and an undecided request expires on the core rule's window.",
  },
  {
    path: 'social/guild-waitlist',
    reason:
      "A place in line, taking an offered place, and a leader's member limit. The offer and its window are on the waitlist row (`offeredAt`); the limit is guild configuration.",
  },
  {
    path: 'social/guilds',
    reason:
      "Creating a guild and contributing pooled XP. A guild is its members' own group, and its roster and XP are the group's own state; nothing here grants access outside it.",
  },
  {
    path: 'social/presence',
    reason:
      "A connection beat that goes stale in sixty seconds and is deleted, never a last-seen time. `setHidden` is already excluded as UI state, and the surface is a room's current occupants.",
  },
  {
    path: 'social/safeguarding',
    reason:
      "A tutor's checks, a report filed from a session, and a guardian link. A report never names its reporter to the other side and the session shows only that a report exists; a second, readable copy on a chain would defeat exactly the confidentiality the record exists for.",
  },
  {
    path: 'social/shared-decks',
    reason:
      'Sharing a deck to a guild and studying it from your own copy: the group sees counts only, never who studied what, and an update is pushed to the copies rather than rewriting them.',
  },
  {
    path: 'social/tutor-sessions',
    reason:
      'A session between two people: scheduling, confirming, marking missed, notes and ending it. Only the two can act on it, a note reaches the other side only when shared, and there is no price or rating anywhere.',
  },
  {
    path: 'social/tutors',
    reason:
      "A tutor's own availability, windows, declines and blocks: their own standing with the learners they choose to take. Nothing here stores a rating, a price or a rank.",
  },
  {
    path: 'templates/installs/[id]/rollback',
    reason:
      'Restoring a copy from its own snapshot inside thirty days: the snapshot is the record, and the update is marked `rolled_back` so the next check does not re-apply what was just undone. `setInstallPreferences` is already excluded as UI state.',
  },
  {
    path: 'templates/pack/import',
    reason:
      'Importing a template pack into a workspace: the pack is validated and written in one step with an import id for Undo, and a stale fingerprint is refused with 409. The import id is the record of what landed.',
  },
  {
    path: 'v1/telemetry/crash',
    reason:
      'A browser crash report forwarded to the error service. It answers 204 for every outcome and carries no principal; the error service holds the report itself.',
  },
]

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) walk(path, out)
    else if (path.endsWith('.ts')) out.push(path)
  }
  return out
}

/**
 * Every exported function or const in `packages/db/src`, with the body it owns.
 *
 * The body is the text from its export to the next `export`, which is enough to see the calls it
 * makes and is why the resolution below can follow one symbol to another without a parser.
 */
const DB_BODIES = new Map<string, string>()
const DB_FILE = new Map<string, string>()
for (const file of walk(DB_SRC)) {
  const source = readFileSync(file, 'utf8')
  for (const match of source.matchAll(/export\s+(?:async\s+)?(?:function|const)\s+(\w+)/g)) {
    const start = match.index ?? 0
    const next = source.indexOf('\nexport ', start + 1)
    if (!DB_BODIES.has(match[1]!)) {
      DB_BODIES.set(match[1]!, source.slice(start, next === -1 ? source.length : next))
      DB_FILE.set(match[1]!, file)
    }
  }
}

const auditedCache = new Map<string, boolean>()

/** Does this db symbol append a row, or reach one that does, inside `packages/db`? */
function auditedSymbol(name: string, seen = new Set<string>()): boolean {
  const cached = auditedCache.get(name)
  if (cached !== undefined) return cached
  if (seen.has(name)) return false
  seen.add(name)
  const body = DB_BODIES.get(name)
  if (body === undefined) return false
  if (AUDIT_CALLS.some((call) => body.includes(call))) {
    auditedCache.set(name, true)
    return true
  }
  for (const call of body.matchAll(/(?<![\w.$])(\w+)\s*\(/g)) {
    const callee = call[1]!
    if (callee !== name && DB_BODIES.has(callee) && auditedSymbol(callee, seen)) {
      auditedCache.set(name, true)
      return true
    }
  }
  auditedCache.set(name, false)
  return false
}

/** The family a write belongs to: the db module that exports it, without the extension. */
function familyOf(symbol: string): string {
  const file = DB_FILE.get(symbol)
  if (!file) return 'unknown'
  return file.slice(DB_SRC.length + 1).replace(/^repos\//, '').replace(/\.ts$/, '')
}

const FAMILY_FILE = new Map<string, string>()
for (const [symbol, file] of DB_FILE) {
  const family = familyOf(symbol)
  if (!FAMILY_FILE.has(family)) FAMILY_FILE.set(family, file)
}

const tablesCache = new Map<string, string[]>()

/** The tables a family writes, read from its own source. */
function tablesOf(family: string): readonly string[] {
  const cached = tablesCache.get(family)
  if (cached) return cached
  const file = FAMILY_FILE.get(family)
  const tables = file
    ? [...new Set([...readFileSync(file, 'utf8').matchAll(/(?:insert|update|delete)\(\s*(\w+)/g)].map((match) => match[1]!))]
    : []
  tablesCache.set(family, tables)
  return tables
}

const REGISTRY_SOURCE = readFileSync(REGISTRY, 'utf8')

/** The registry's `import * as alias from '../server/handlers/...'` table. */
const REGISTRY_IMPORTS = new Map<string, string>()
for (const match of REGISTRY_SOURCE.matchAll(/import\s+\*\s+as\s+(\w+)\s+from\s+'([^']+)'/g)) {
  const base = resolve(dirname(REGISTRY), match[2]!)
  for (const candidate of [`${base}.ts`, join(base, 'index.ts')]) {
    if (existsSync(candidate)) {
      REGISTRY_IMPORTS.set(match[1]!, candidate)
      break
    }
  }
}

const REGISTERED: { name: string; file: string }[] = []
for (const match of REGISTRY_SOURCE.matchAll(/add\('([^']+)',\s*(\w+)\)/g)) {
  const file = REGISTRY_IMPORTS.get(match[2]!)
  if (file) REGISTERED.push({ name: match[1]!, file })
}

/** The `@learning-hub/db` symbols a source imports. */
function dbImports(source: string): string[] {
  const out: string[] = []
  for (const match of source.matchAll(
    /import\s+(?:type\s+)?\{([^}]+)\}\s+from\s+'(@learning-hub\/db[^']*)'/g,
  )) {
    for (const raw of match[1]!.split(',')) {
      const name = raw.trim().split(/\s+as\s+/)[0]!.trim()
      if (name) out.push(name)
    }
  }
  return out
}

function exportsMutatingMethod(source: string): boolean {
  return MUTATING_METHODS.some((method) =>
    new RegExp(`export\\s+(?:const|async\\s+function|function)\\s+${method}\\b`).test(source),
  )
}

/**
 * The writes this handler makes that no chain row covers.
 *
 * A handler that appends a row itself is covered whatever it writes through: the row is there. One
 * that does not is covered only when every db symbol it writes through resolves to a row, and it
 * makes no raw handle write of its own.
 */
function unauditedWrites(source: string): string[] {
  const writes = dbImports(source).filter((name) => WRITE_VERBS.some((verb) => name.startsWith(verb)))
  const rawWrite = /\.\s*(?:insert|update|delete)\s*\(/.test(source)
  if (writes.length === 0 && !rawWrite) return []
  if (AUDIT_CALLS.some((call) => source.includes(call))) return []
  const unaudited = writes.filter((name) => !auditedSymbol(name))
  if (rawWrite) unaudited.push('raw')
  return unaudited
}

const UNCOVERED: HandlerWrite[] = []
for (const entry of REGISTERED) {
  const source = readFileSync(entry.file, 'utf8')
  if (!exportsMutatingMethod(source)) continue
  const writes = unauditedWrites(source)
  if (writes.length === 0) continue
  UNCOVERED.push({
    path: entry.name,
    area: entry.name.includes('/') ? entry.name.split('/')[0]! : entry.name,
    families: [...new Set(writes.map((name) => (name === 'raw' ? 'raw' : familyOf(name))))].sort(),
  })
}
UNCOVERED.sort((a, b) => a.path.localeCompare(b.path))

const OWN_REASON = new Set(NOT_AUDITED.map((entry) => entry.path))

/**
 * How many mutating handlers write with no row at all, and how many of those name a second party.
 *
 * Both numbers come from this file's own run: the first is every handler the per-write resolution
 * finds un-audited and unexplained, the second is the length of `SECOND_PARTY_QUEUE`. The first may
 * only fall; the second may only fall, and it must equal the queue exactly, so a row that stops
 * being a finding is named for removal rather than carried.
 */
const UNAUDITED_TODAY = 312
const SECOND_PARTY_TODAY = 63

interface HandlerWrite {
  readonly path: string
  readonly area: string
  readonly families: readonly string[]
}

interface Problem {
  readonly kind: string
  readonly detail: string
}

/**
 * The three things that can be wrong with the table, as a function of the tree it is read against.
 *
 * Pure so the control cases below can hand it a tree where each fault is present and watch it say
 * so, rather than trusting that the assertions would have fired.
 */
function tableProblems(
  writes: readonly HandlerWrite[],
  areas: readonly AreaReason[],
  queue: readonly QueueEntry[],
  ownReason: ReadonlySet<string>,
  tablesOf: (family: string) => readonly string[],
): Problem[] {
  const problems: Problem[] = []
  const areaBy = new Map<string, AreaReason>()
  for (const area of areas) {
    if (areaBy.has(area.area)) {
      problems.push({ kind: 'duplicate area', detail: `'${area.area}' is declared twice` })
      continue
    }
    areaBy.set(area.area, area)
  }
  const queueKeys = new Set(queue.map((entry) => `${entry.path} ${entry.family}`))
  const seenQueue = new Set<string>()

  for (const write of writes) {
    if (ownReason.has(write.path)) continue
    const area = areaBy.get(write.area)
    if (!area) {
      problems.push({ kind: 'undeclared area', detail: `'${write.path}' is in area '${write.area}', which the table does not declare` })
      continue
    }
    const hay = [write.path, ...write.families, ...write.families.flatMap(tablesOf)].join(' ')
    const markerHit = area.marker.test(hay)
    if (markerHit) {
      const named = write.families.find((family) => queueKeys.has(`${write.path} ${family}`))
      if (!named) {
        problems.push({
          kind: 'second party, unnamed',
          detail: `'${write.path}' writes through ${write.families.join(', ') || 'a raw handle'} and matches '${area.area}'s marker (${area.marker.source}), so it needs a row or a named entry in SECOND_PARTY_QUEUE`,
        })
        continue
      }
      seenQueue.add(`${write.path} ${named}`)
      continue
    }
    for (const family of write.families) {
      if (!area.families.includes(family)) {
        problems.push({
          kind: 'family not enumerated',
          detail: `'${write.path}' writes through '${family}', which area '${area.area}' does not enumerate - add the family to the area or convert the handler`,
        })
      }
    }
  }

  for (const entry of queue) {
    if (!seenQueue.has(`${entry.path} ${entry.family}`)) {
      problems.push({
        kind: 'stale queue row',
        detail: `'${entry.path}' / '${entry.family}' is no longer a second-party finding - delete the row`,
      })
    }
  }

  for (const area of areas) {
    for (const family of area.families) {
      const used = writes.some(
        (write) =>
          write.area === area.area &&
          write.families.includes(family) &&
          !ownReason.has(write.path) &&
          !area.marker.test([write.path, ...write.families, ...write.families.flatMap(tablesOf)].join(' ')),
      )
      if (!used) {
        problems.push({
          kind: 'stale family',
          detail: `area '${area.area}' enumerates '${family}', which no un-audited handler there writes - remove it`,
        })
      }
    }
  }

  return problems
}

describe('PRM-040 the audit log covers the mutations the registry serves', () => {
  it('reads the registry it is checking, and resolves writes rather than imports', () => {
    expect(REGISTERED.length).toBeGreaterThan(200)
    expect(UNCOVERED.length).toBeGreaterThan(20)
    expect(DB_BODIES.size).toBeGreaterThan(100)
    // A handler the module-granularity count called a gap and which in fact appends its own row:
    // if this stops resolving, the resolution is reading names rather than bodies.
    expect(UNCOVERED.map((write) => write.path)).not.toContain('forms/[id]')
    expect(UNCOVERED.map((write) => write.path)).toContain('admin/audit/filters')
  })

  it('holds the areas and the families they enumerate against the tree', () => {
    const problems = tableProblems(UNCOVERED, AREAS, SECOND_PARTY_QUEUE, OWN_REASON, tablesOf)
    expect(problems, problems.map((problem) => `${problem.kind}: ${problem.detail}`).join('\n')).toEqual([])
  })

  it('holds both counts one way only', () => {
    const unaccounted = UNCOVERED.filter((write) => !OWN_REASON.has(write.path))
    const expected = `the per-write detector now finds ${unaccounted.length} un-audited handlers and ${SECOND_PARTY_QUEUE.length} of them second-party, against ${UNAUDITED_TODAY} and ${SECOND_PARTY_TODAY} recorded in this file - lower the recorded numbers to match, in this PR, and if either rose, a handler lost its row and the handler is what to fix`
    expect(unaccounted.length, expected).toBe(UNAUDITED_TODAY)
    expect(SECOND_PARTY_QUEUE.length, expected).toBe(SECOND_PARTY_TODAY)
  })
})

describe('PRM-040 the table check fails when it should', () => {
  const area = (over: Partial<AreaReason> = {}): AreaReason => ({
    area: 'decks',
    families: ['decks'],
    marker: /share|invite/,
    reason: 'the actor own decks',
    ...over,
  })
  const write = (over: Partial<HandlerWrite> = {}): HandlerWrite => ({
    path: 'decks/new',
    area: 'decks',
    families: ['decks'],
    ...over,
  })
  const tables = (family: string) => (family === 'decks' ? ['decks', 'deckShares'] : [])
  const kinds = (problems: Problem[]) => problems.map((problem) => problem.kind)
  // One handler that plainly writes only its own area's family, so a case can fail for exactly one
  // reason instead of also tripping the stale-family check.
  const base = [write()]

  it('fails a handler that writes through a family its area does not enumerate', () => {
    const problems = tableProblems([...base, write({ path: 'decks/import', families: ['deck-presets'] })], [area()], [], new Set(), tables)
    expect(kinds(problems)).toEqual(['family not enumerated'])
    expect(problems[0]!.detail).toContain('deck-presets')
  })

  it('fails a second-party write inside an area whose reason covers the family', () => {
    const problems = tableProblems([...base, write({ path: 'decks/share' })], [area()], [], new Set(), tables)
    expect(kinds(problems)).toEqual(['second party, unnamed'])
    expect(problems[0]!.detail).toContain('SECOND_PARTY_QUEUE')
  })

  it('passes that same write once it is named in the queue', () => {
    const named = [{ path: 'decks/share', family: 'decks', writes: ['decks'] }]
    expect(tableProblems([...base, write({ path: 'decks/share' })], [area()], named, new Set(), tables)).toEqual([])
  })

  it('fails a queue row that stops being a finding, and names it for removal', () => {
    const named = [{ path: 'decks/share', family: 'decks', writes: ['decks'] }]
    const stale = tableProblems(base, [area()], named, new Set(), tables)
    expect(kinds(stale)).toEqual(['stale queue row'])
    expect(stale[0]!.detail).toContain('delete the row')
  })

  it('fails a handler in an undeclared area, and an enumerated family nobody writes', () => {
    const undeclared = tableProblems([...base, write({ path: 'cards/new', area: 'cards' })], [area()], [], new Set(), tables)
    expect(kinds(undeclared)).toEqual(['undeclared area'])
    const stale = tableProblems(base, [area({ families: ['decks', 'deck-presets'] })], [], new Set(), tables)
    expect(kinds(stale)).toEqual(['stale family'])
  })

  it('passes a handler that carries its own reason', () => {
    const problems = tableProblems([write({ path: 'decks/share', families: ['deck-presets'] })], [area()], [], new Set(['decks/share']), tables)
    expect(kinds(problems)).toEqual(['stale family'])
    expect(problems).toHaveLength(1)
  })
})
