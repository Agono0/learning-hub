/**
 * /api/diagnostics/note-card-links — links between a note and a card whose other side is gone
 * (spec 22.9 REL-1001, the two relations this pair keeps without a foreign key).
 *
 * GET answers with what a bounded read found: the ids of cards that name a note or a bullet that no
 * longer exists, and of note bullets that name a card that no longer exists. It writes nothing.
 *
 * POST clears those dead pointers in one transaction and re-runs the read afterwards, so the answer
 * is the count it measured rather than the count it intended. The rows themselves stay: a card is
 * still the person's card after the note it came from is deleted, and a bullet is still their
 * bullet after its card is gone.
 *
 * Neither verb is on a path a learner waits behind: the screen that calls them is the diagnostics
 * screen, and the read is three indexed lookups capped at NOTE_CARD_LINK_LIMIT ids.
 */
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import {
  findDanglingNoteCardLinks,
  repairDanglingNoteCardLinks,
} from '@learning-hub/db/repos/note-card-links'
import { NOTE_CARD_LINK_LIMIT, summarizeNoteCardLinks } from '@learning-hub/core/integrity'
import { readJson, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'settings.read' } as const

export const GET = withRoute(async (req: Request) => {
  const principal = requireSessionOnly(req, {
    capability: 'settings.read',
    message: "The diagnostics screens report this install's own state. Use a signed-in session.",
  })
  // The findings name card ids, so the read is the caller's own rows (#7089): their workspace plus
  // the install's own content, and never another workspace's. The repair below takes the same
  // scope, so the screen and the button on it ask one question; with only this side scoped they
  // would have disagreed about what is broken, and the screen is what the person acts on.
  const findings = findDanglingNoteCardLinks(db, undefined, writeScope(principal))
  return Response.json({
    ok: true,
    checkedAt: new Date().toISOString(),
    limit: NOTE_CARD_LINK_LIMIT,
    summary: summarizeNoteCardLinks(findings),
    findings,
  })
})

/** The body a repair requires: the person saw the count and said yes to clearing the pointers. */
const repairSchema = z.object({ confirm: z.literal(true) })

export const POST = withRoute(async (req: Request) => {
  const principal = requireSessionOnly(req, {
    capability: 'settings.read',
    message: "The diagnostics screens report this install's own state. Use a signed-in session.",
  })
  await readJson(req, repairSchema)
  const result = repairDanglingNoteCardLinks(db, undefined, writeScope(principal))
  return Response.json({
    ok: true,
    checkedAt: new Date().toISOString(),
    cleared: { cards: result.clearedCards, bullets: result.clearedBullets },
    before: summarizeNoteCardLinks(result.before),
    after: summarizeNoteCardLinks(result.after),
    deferred: result.plan.deferred,
    record: result.plan.record,
  })
})
