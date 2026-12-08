/**
 * /api/focus/blocklist — the sites the user does not want to open (spec 37).
 *
 * The list is the user's, not the lock's: while a Max Focus session runs the
 * frozen allowlist still decides, and outside a session this list does. Every
 * route resolves the owner from the session and never from the body.
 */
import { z } from 'zod'
import {
  BLOCKLIST_LIMITS,
  blocklistConflicts,
  defaultAllowedDomains,
} from '@learning-hub/core/focus-lock'
import {
  addBlockEntry,
  listBlockEntries,
  listBlockHits,
  replaceBlockEntries,
} from '@learning-hub/db/repos/focus-blocklist'
import { getActiveFocusLock } from '@learning-hub/db/repos/focus-lock'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read', 'study.state'],
} as const

const entrySchema = z.object({
  pattern: z.string().trim().min(1).max(BLOCKLIST_LIMITS.entryMaxLength),
  scope: z.enum(['host', 'suffix']).optional(),
  note: z.string().trim().max(BLOCKLIST_LIMITS.noteMaxLength).optional(),
})

const replaceSchema = z.object({
  entries: z.array(entrySchema).max(BLOCKLIST_LIMITS.maxEntries),
})

type BlockRow = ReturnType<typeof listBlockEntries>[number]

/** Entries a saved allowlist already permits, so the editor can warn about them. */
function conflicts(entries: BlockRow[]) {
  const lock = getActiveFocusLock()
  const allowed = [...defaultAllowedDomains(), ...lock.allowlist.domains]
  return blocklistConflicts(
    entries.map((row) => ({ pattern: row.pattern, scope: row.scope })),
    allowed,
  )
}

/** GET /api/focus/blocklist — the list, the busiest blocked hosts and any allowlist conflicts. */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const entries = listBlockEntries({ actorId: principal.actorId })
  return Response.json({
    ok: true,
    entries,
    hits: listBlockHits(20),
    conflicts: conflicts(entries),
  })
})

/** POST /api/focus/blocklist — add one entry. 409 when it is already on the list. */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'study.state' })
  const body = await readJson(req, entrySchema)
  const result = addBlockEntry(body, { actorId: principal.actorId })
  if (!result.ok) {
    const status = result.error === 'duplicate' ? 409 : 400
    return Response.json({ ok: false, error: result.error }, { status })
  }
  const entries = listBlockEntries({ actorId: principal.actorId })
  return Response.json(
    { ok: true, entry: result.entry, conflicts: conflicts(entries) },
    { status: 201 },
  )
})

/** PUT /api/focus/blocklist — replace the whole list in one transaction. */
export const PUT = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'study.state' })
  const body = await readJson(req, replaceSchema)
  const result = replaceBlockEntries(body.entries, { actorId: principal.actorId })
  if (!result.ok) return Response.json({ ok: false, errors: result.errors }, { status: 422 })
  return Response.json({ ok: true, entries: result.entries, conflicts: conflicts(result.entries) })
})
