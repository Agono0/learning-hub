/**
 * /api/resurface/notes — the day's older notes, fixed for the day, on the server (spec 05.42
 * KNW-550 and KNW-551).
 *
 * A sub-resource of /api/resurface: both study surfaces keep their record in `learner_study_state`,
 * one row per learner and surface, and this is the second surface. The record belongs to
 * `principal.actorId`; the body never says whose it is.
 *
 * GET returns the stored record and today's picks. The first open of a day fixes that day's picks
 * (a compare-and-set on the stored revision, so two devices opening at once agree on one list);
 * later calls the same day read what was fixed. PUT applies one tap answer and stores the record
 * when `baseRevision` is still the stored revision, answering 409 `revision_conflict` otherwise.
 */
import { z } from 'zod'
import { getStudyState, putStudyState } from '@learning-hub/db/repos/learner-study-state'
import { openResurfacePicks, resurfaceNoteCandidates } from '@learning-hub/db/repos/resurface-notes'
import {
  RESURFACE_DAILY_MAX,
  RESURFACE_DAILY_MIN,
  pickResurface,
  resurfaceDayKey,
} from '@learning-hub/core/knowledge/resurface'
import {
  EMPTY_RESURFACE_NOTES,
  applyResurfaceAnswer,
  parseResurfaceNotes,
  resurfaceNoteExcluded,
  type ResurfaceNotesState,
} from '@learning-hub/core/study-sync/resurface-notes-state'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { ROUTE_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'
import { pageScope } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read', 'study.state'],
} as const

const SURFACE = 'resurface-notes'

const putBody = z
  .object({
    baseRevision: z.number().int().min(0),
    pageId: z.string().min(1).max(64),
    response: z.enum(['open', 'later', 'never', 'undo']),
  })
  .strict()

function stored(actorId: string): { state: ResurfaceNotesState; revision: number } {
  const row = getStudyState(actorId, SURFACE)
  return {
    state:
      row.state === null
        ? EMPTY_RESURFACE_NOTES
        : (parseResurfaceNotes(row.state) ?? EMPTY_RESURFACE_NOTES),
    revision: row.revision,
  }
}

function excludedNotes(state: ResurfaceNotesState, now: number): string[] {
  return Object.keys(state.answers).filter((pageId) =>
    resurfaceNoteExcluded(state.answers, pageId, now),
  )
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, ROUTE_CAPABILITIES.studyState)
  const workspaceId = pageScope(req, 'content.read')
  const now = Date.now()
  const day = resurfaceDayKey(now)
  const raw = new URL(req.url).searchParams.get('count')
  let count: number | undefined
  if (raw !== null && raw !== '') {
    const value = Number(raw)
    if (!Number.isInteger(value) || value < RESURFACE_DAILY_MIN || value > RESURFACE_DAILY_MAX)
      throw new ApiError(400, `count must be a whole number from 0 to ${RESURFACE_DAILY_MAX}`)
    count = value
  }
  const current = stored(principal.actorId)
  let state = current.state
  let revision = current.revision
  if (state.day !== day) {
    // The reader is passed down: a pick is a title on someone's screen, and the candidates the
    // pick rules rank are only the pages this person may open.
    const candidates = resurfaceNoteCandidates(workspaceId, state.answers, now, {
      readerId: principal.actorId,
    })
    const picks = pickResurface({ candidates, now, count, history: state.shown })
    const next = { ...state, day, picks }
    const result = putStudyState(principal.actorId, SURFACE, JSON.stringify(next), revision)
    if (result.ok) {
      state = next
      revision = result.row.revision
    } else {
      // Another device fixed the day first: its list is the day's list.
      const after = stored(principal.actorId)
      state = after.state
      revision = after.revision
    }
  }
  // The day's list is fixed, so it can name a page that has since been trashed or that the reader
  // can no longer open: the stored record keeps the day, and the answer hands out only the picks
  // whose page is open to this person now.
  const picks = openResurfacePicks(workspaceId, state.picks, principal.actorId)
  return Response.json({
    learnerId: principal.actorId,
    day: state.day,
    picks,
    excluded: excludedNotes(state, now),
    state: { ...state, picks },
    revision,
  })
})

export const PUT = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, ROUTE_CAPABILITIES.studyState)
  pageScope(req, 'content.edit')
  const input = await readJson(req, putBody)
  const now = Date.now()
  const current = stored(principal.actorId)
  const next = applyResurfaceAnswer(current.state, input.pageId, input.response, now)
  const result = putStudyState(principal.actorId, SURFACE, JSON.stringify(next), input.baseRevision)
  if (!result.ok) {
    throw new ApiError(
      409,
      'Another device saved a newer version',
      {
        learnerId: principal.actorId,
        state: parseResurfaceNotes(result.current.state),
        revision: result.current.revision,
        updatedAt: result.current.updatedAt,
      },
      'revision_conflict',
    )
  }
  return Response.json({
    learnerId: principal.actorId,
    state: next,
    excluded: excludedNotes(next, now),
    revision: result.row.revision,
    updatedAt: result.row.updatedAt,
  })
})
