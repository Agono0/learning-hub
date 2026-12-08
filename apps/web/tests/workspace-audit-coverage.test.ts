/**
 * Audit coverage against the real handler registry (PRM-040, PRM-042, PRM-044, PRM-047).
 *
 * `workspace-audit-trail.ts` appends a hash-chained row per call, and nothing enumerates which
 * mutations call it: the coverage of the workspace audit log is a hand-kept idea of "the writers",
 * which decays the moment a route is added. This test is the enumerable version, in the shape
 * `deletion-inventory.test.ts` already uses for the deletion registry: it reads the handler
 * registry, finds the handlers that mutate, and requires each one to reach an `appendAuditEvent`
 * call site or to be named in `NOT_AUDITED` with a stated reason.
 *
 * The rule for "mutates", stated so it can be argued with rather than guessed:
 *
 * - the handler module exports `POST`, `PATCH`, `PUT` or `DELETE`, and
 * - it either contains a drizzle write call (`\.insert(`, `\.update(`, `\.delete(`) in its own
 *   source, or imports a symbol from `@learning-hub/db` whose name begins with a write verb
 *   (`create`, `update`, `delete`, `set`, `save`, `revoke`, `grant`, `remove`, `record`, `purge`,
 *   `prune`, `wipe`, `rotate`, `add`, `put`, `upsert`, `mark`, `link`, `unlink`, `transfer`,
 *   `accept`, `invite`, `settle`, `void`, `correct`, `restore`, `attach`, `detach`).
 *
 * A handler is covered when it, or one local module it imports one hop away, contains
 * `appendAuditEvent(`, or imports a symbol from a `packages/db/src` module that does.
 *
 * The exemption list is deliberately empty. The first run of this test is what fills it: the
 * failure output is the list of mutating handlers with no audit call site, and each one then needs
 * a reason or an `appendAuditEvent` call. It started empty rather than pre-populated with guesses,
 * because a guessed exemption is worse than a red test, and it was filled family by family: each
 * handler in it now carries the reason its write is not a decision the chain records.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const REPO = resolve(WEB, '..', '..')
const REGISTRY = join(WEB, 'src', 'hub', 'handlers-registry.ts')
const DB_SRC = join(REPO, 'packages', 'db', 'src')
const AUDIT_CALL = 'appendAuditEvent('

const MUTATING_METHODS = ['POST', 'PATCH', 'PUT', 'DELETE'] as const

/** Imported db symbols whose name begins with one of these are treated as a write. */
const WRITE_VERBS = [
  'create',
  'update',
  'delete',
  'set',
  'save',
  'revoke',
  'grant',
  'remove',
  'record',
  'purge',
  'prune',
  'wipe',
  'rotate',
  'add',
  'put',
  'upsert',
  'mark',
  'link',
  'unlink',
  'transfer',
  'accept',
  'invite',
  'settle',
  'void',
  'correct',
  'restore',
  'attach',
  'detach',
] as const

/**
 * Mutating handlers that reach no audit call site, each with the reason it does not.
 *
 * A handler belongs here only when the reason is a property of the handler or of what it writes:
 * the caller's own content with no second party, a state that lives in memory and expires, a row
 * that already names its actor and time, or a record whose confidentiality is the point. Never
 * because filling the list made the test pass, and never "later": a reason that means "we will get
 * to it" is the thing this list exists to prevent.
 *
 * This list is not a coverage claim. The detector behind it works at module granularity - a handler
 * counts as covered once it, or a module one hop away, contains an `appendAuditEvent(` call - so a
 * handler can be absent from this list and still write nothing to the chain. What the count below
 * holds is the number of handlers that are BOTH un-audited and unexplained, and it is therefore an
 * upper bound on coverage and a lower bound on gaps rather than a measurement of either.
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

/**
 * How many mutating handlers are both un-audited and unexplained, and where they are.
 *
 * Every handler that reaches no audit call site is now either converted or reasoned in
 * `NOT_AUDITED`, so this number is zero and it is the one number that must not grow: a handler that
 * gains a write and neither calls `appendAuditEvent` nor states its reason comes back here, in
 * whichever family it lands in.
 *
 * It was 52 when this test first ran. It came down family by family: forms and vault canvases, then
 * the integrity subset (the pass mark, the completion rules, the certificate revoke and the exam
 * attempts), and the rest as reasons rather than conversions - a decision taken deliberately per
 * family rather than one blanket exemption.
 */
const UNAUDITED_TODAY = 0
const UNAUDITED_BY_FAMILY: Record<string, number> = {
  // Empty because every family is either converted or reasoned in `NOT_AUDITED`. A family that gains
  // an unreasoned handler comes back here with its count, and the total above catches it whichever
  // family it lands in.
}

/**
 * Which way a recorded number moved, said in the failure rather than left to the assertion.
 *
 * The two directions mean opposite things and a reader who sees the same sentence for both will
 * resolve the easy one by editing the number: a fall is usually a conversion and the record should
 * follow it, a rise is a handler that lost its audit call and the handler is what to fix.
 */
function ratchetMessage(what: string, now: number, recorded: number): string {
  if (now < recorded) {
    return `${what} now has ${now} unaudited handlers, down from ${recorded} - lower the recorded count to ${now} in this PR; if the drop is a handler that stopped mutating rather than one that gained its audit call, fix the detector instead`
  }
  return `${what} now has ${now} unaudited handlers, up from ${recorded} - a handler lost its audit call, fix the handler; do not raise this number`
}

interface Registered {
  readonly name: string
  readonly file: string
}

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) walk(path, out)
    else if (path.endsWith('.ts')) out.push(path)
  }
  return out
}

/** Every module under packages/db/src that appends an audit event. */
const AUDITED_MODULES = new Set(
  walk(DB_SRC).filter((file) => readFileSync(file, 'utf8').includes(AUDIT_CALL)),
)

/** Exported symbol name → the audited module that exports it. */
const AUDITED_EXPORTS = new Map<string, string>()
for (const file of AUDITED_MODULES) {
  const source = readFileSync(file, 'utf8')
  for (const match of source.matchAll(/export\s+(?:async\s+)?(?:function|const)\s+(\w+)/g)) {
    AUDITED_EXPORTS.set(match[1]!, file)
  }
}

const REGISTRY_SOURCE = readFileSync(REGISTRY, 'utf8')

/** The registry's `import * as alias from '../server/handlers/...'` table. */
const REGISTRY_IMPORTS = new Map<string, string>()
for (const match of REGISTRY_SOURCE.matchAll(/import\s+\*\s+as\s+(\w+)\s+from\s+'([^']+)'/g)) {
  const file = `${resolve(dirname(REGISTRY), match[2]!)}.ts`
  if (existsSync(file)) REGISTRY_IMPORTS.set(match[1]!, file)
}

const REGISTERED: Registered[] = []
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
      const name = raw
        .trim()
        .split(/\s+as\s+/)[0]!
        .trim()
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

function writesInPlace(source: string): boolean {
  if (/\.\s*(?:insert|update|delete)\s*\(/.test(source)) return true
  return dbImports(source).some((name) => WRITE_VERBS.some((verb) => name.startsWith(verb)))
}

function isMutatingHandler(source: string): boolean {
  return exportsMutatingMethod(source) && writesInPlace(source)
}

/** Local modules a handler imports, resolved inside apps/web. */
function localImports(source: string, from: string): string[] {
  const out: string[] = []
  for (const match of source.matchAll(/from\s+'([^']+)'/g)) {
    const spec = match[1]!
    let base: string | null = null
    if (spec.startsWith('.')) base = resolve(dirname(from), spec)
    else if (spec.startsWith('@/')) base = resolve(WEB, 'src', spec.slice(2))
    if (!base) continue
    for (const candidate of [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts')]) {
      if (existsSync(candidate)) {
        out.push(candidate)
        break
      }
    }
  }
  return out
}

/** Does this source reach an audit call site, one hop into apps/web? */
function reachesAudit(source: string, file: string): boolean {
  if (source.includes(AUDIT_CALL)) return true
  if (dbImports(source).some((name) => AUDITED_EXPORTS.has(name))) return true
  for (const local of localImports(source, file)) {
    const nested = readFileSync(local, 'utf8')
    if (nested.includes(AUDIT_CALL)) return true
    if (dbImports(nested).some((name) => AUDITED_EXPORTS.has(name))) return true
  }
  return false
}

const MUTATING = REGISTERED.filter((entry) =>
  isMutatingHandler(readFileSync(entry.file, 'utf8')),
).sort((a, b) => a.name.localeCompare(b.name))

const UNCOVERED = MUTATING.filter(
  (entry) => !reachesAudit(readFileSync(entry.file, 'utf8'), entry.file),
).map((entry) => entry.name)

describe('PRM-040 the audit log covers the mutations the registry serves', () => {
  it('reads the registry it is checking', () => {
    expect(REGISTERED.length).toBeGreaterThan(200)
    expect(MUTATING.length).toBeGreaterThan(20)
    expect(AUDITED_MODULES.size).toBeGreaterThan(0)
  })

  it('holds the number of mutating handlers that reach no audit call site, and the families it spans', () => {
    const exempt = NOT_AUDITED.map((entry) => entry.path)
    const uncovered = UNCOVERED.filter((name) => !exempt.includes(name))
    // The ratchet. The number may fall and must never rise; the per-family counts below also catch a
    // handler that gains a write in one family while another is converted, which a bare total would
    // hide. Neither number moves until a handler is actually converted, which is the point. Both
    // failures name their direction, because a fall and a rise are a record to follow and a handler
    // to fix, and a shared assertion for both invites raising the number to get green.
    const families: Record<string, number> = {}
    for (const name of uncovered) {
      const family = name.includes('/') ? name.split('/')[0]! : name
      families[family] = (families[family] ?? 0) + 1
    }
    const total = uncovered.length
    expect(total, ratchetMessage('the registry', total, UNAUDITED_TODAY)).toBe(UNAUDITED_TODAY)
    const moved: string[] = []
    for (const family of new Set([...Object.keys(families), ...Object.keys(UNAUDITED_BY_FAMILY)])) {
      const now = families[family] ?? 0
      const recorded = UNAUDITED_BY_FAMILY[family] ?? 0
      if (now !== recorded) moved.push(ratchetMessage(family, now, recorded))
    }
    expect(moved, moved.join('\n')).toEqual([])
  })

  it('keeps the exemption list honest: every entry still names a handler with no audit call site', () => {
    const stale = NOT_AUDITED.map((entry) => entry.path).filter((name) => !UNCOVERED.includes(name))
    expect(
      stale,
      'these now reach an audit call site, or are no longer mutating - delete them from NOT_AUDITED',
    ).toEqual([])
  })
})
