/**
 * Course teaching system — the per-course choice and the learner's own adaptation.
 *
 * GET  ?courseId=  the course's system, the config resolved for THIS caller (with the layer that set
 *                  each field), the systems a course may name with their evidence, the approaches
 *                  that were rejected and why, and the caller's own adaptation.
 * POST { action: 'course' }            set the course's system and overrides — course staff only.
 * POST { action: 'adaptation' }        set the caller's own adaptation — never another learner's.
 * POST { action: 'clear-adaptation' }  drop the caller's own adaptation.
 *
 * The learner's record is keyed on the verified account, never on an id in the body: a course owner
 * can neither read nor write it. That is the line the profile research drew, and this route is where
 * it would be lost if it were lost.
 */
import { z } from 'zod'
import {
  REJECTED_APPROACHES,
  TEACHING_PROFILES,
  TEACHING_SYSTEMS,
  describeResolution,
  mergeTeachingConfig,
  resolveTeachingConfig,
  teachingProfileById,
  teachingSystemById,
  DEFAULT_TEACHING_CONFIG,
} from '@learning-hub/core/teaching-systems/index'
import {
  clearTeachingAdaptation,
  courseForDeck,
  courseTeaching,
  setCourseTeaching,
  setTeachingAdaptation,
  teachingAdaptation,
} from '@learning-hub/db/repos/teaching-systems'
import { readJson, withRoute } from '@/lib/api'
import { requireKeyHolds } from '@/lib/auth'
import { authorityRefusal } from '@/server/authority'
import { isCourseStaff } from '@/server/classroom'
import { COURSE_STAFF_CAPABILITY, courseActor } from '@/server/curriculum-identity'
import { requireCourseStanding } from '@/server/course-scope'

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const patchSchema = z.record(z.string(), z.unknown())

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('course'),
    courseId: z.number().int().positive(),
    systemId: z.string().nullable(),
    patch: patchSchema.optional(),
  }),
  z.object({
    action: z.literal('adaptation'),
    courseId: z.number().int().positive(),
    /** A profile this app ships. Its fields are the base; an explicit patch on top still wins. */
    profile: z.string().max(64).optional(),
    teaching: patchSchema.optional(),
    presentation: patchSchema.optional(),
    label: z.string().max(120).nullable().optional(),
  }),
  z.object({
    action: z.literal('clear-adaptation'),
    courseId: z.number().int().positive(),
  }),
])

/**
 * Resolve the config for one caller in one course. Read fresh after every write so the screen shows
 * the state it just saved, with provenance, rather than the values it hoped for.
 */
function view(courseId: number, actorId: string) {
  const chosen = courseTeaching(courseId)
  const adaptation = teachingAdaptation(courseId, actorId)
  const resolution = resolveTeachingConfig({
    systemId: chosen?.systemId ?? null,
    system: teachingSystemById(chosen?.systemId ?? null),
    course: chosen ? { patch: chosen.patch } : null,
    profile: adaptation ? { label: adaptation.label, patch: adaptation.teaching } : null,
  })
  return {
    course: { systemId: chosen?.systemId ?? null, patch: chosen?.patch ?? {} },
    resolved: resolution.config,
    why: describeResolution(resolution),
    adaptation,
  }
}

export const GET = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'content.read')
  const params = new URL(req.url).searchParams
  const asked = Number(params.get('courseId'))
  const deckId = Number(params.get('deckId'))
  const hasDeck = Number.isInteger(deckId) && deckId > 0
  let courseId: number | null = Number.isInteger(asked) && asked > 0 ? asked : null
  // A studio that works on one deck asks with `deckId`: a course's exercise cards live in one deck
  // (`courses.deckId`), so the deck names the course. A deck that belongs to no course is an answer,
  // not a bad request: the studio leaves that deck alone.
  if (courseId === null && hasDeck) courseId = courseForDeck(deckId)
  if (courseId === null) {
    if (hasDeck) return Response.json({ ok: true, courseId: null, resolved: null })
    return Response.json({ ok: false, error: 'pass courseId or deckId' }, { status: 400 })
  }
  // The course's teaching system and its overrides are course content, and the id came from the
  // request: a course the caller is not on answers the same refusal as any other course read
  // (#7089). A deck id resolves to its course first, so naming a deck reaches the same guard.
  requireCourseStanding(actor, courseId)
  const state = view(courseId, actor.actorId)
  return Response.json({
    ok: true,
    courseId,
    ...state,
    // Changing the course's system is course staff work on THIS course (#7580): the install owner,
    // a teacher on its roster, or a live staff grant on it.
    canManage: isCourseStaff(actor, courseId),
    systems: TEACHING_SYSTEMS,
    rejected: REJECTED_APPROACHES,
    // The profiles' cited reasoning (`mechanisms`, `notYet`) stays in core as the note for
    // whoever gives the panel something to teach with. It used to cross the wire here to a client
    // that declared it and never rendered it (#5937); the payload carries only what the panel paints.
    profiles: TEACHING_PROFILES.map(({ id, label, blurb, teaching }) => ({
      id,
      label,
      blurb,
      teaching,
    })),
    default: DEFAULT_TEACHING_CONFIG,
  })
})

export const POST = withRoute(async (req: Request) => {
  const actor = await courseActor(req, 'content.read')
  const body = await readJson(req, bodySchema)
  // Every action here names one course, so every action asks the same question first: is this the
  // caller's course (#7089). The adaptation row is the caller's own, and it still belongs to a
  // course they are on.
  requireCourseStanding(actor, body.courseId)
  // #7580: the question is this course, not whether the capability is held somewhere.
  const staff = isCourseStaff(actor, body.courseId)

  if (body.action === 'course') {
    // The adaptation branch below is the caller's own row and stays open to a key; changing how
    // the course teaches is staff work, so a key has to hold the capability itself.
    requireKeyHolds(actor.principal, COURSE_STAFF_CAPABILITY)
    if (!staff) return authorityRefusal('Changing how this course teaches')
    const merged = mergeTeachingConfig(DEFAULT_TEACHING_CONFIG, body.patch ?? {})
    if (!merged.ok) {
      return Response.json({ ok: false, error: merged.error, field: merged.field }, { status: 400 })
    }
    if (body.systemId !== null && !teachingSystemById(body.systemId)) {
      return Response.json({ ok: false, error: 'unknown teaching system' }, { status: 400 })
    }
    const saved = setCourseTeaching(body.courseId, {
      systemId: body.systemId,
      patch: merged.config,
    })
    if (!saved.ok) {
      return Response.json({ ok: false, error: saved.error, field: saved.field }, { status: 400 })
    }
    return Response.json({ ok: true, ...view(body.courseId, actor.actorId) })
  }

  if (body.action === 'adaptation') {
    // Keyed on the verified account. There is deliberately no way to name another learner here.
    let teaching = body.teaching ?? {}
    let label = body.label ?? null
    if (body.profile) {
      const profile = teachingProfileById(body.profile)
      if (!profile) {
        return Response.json({ ok: false, error: 'unknown profile' }, { status: 400 })
      }
      // The profile is the base and the learner's own fields sit on top: choosing a profile never
      // overwrites a value the learner set by hand in the same request.
      teaching = { ...profile.teaching, ...teaching }
      label = profile.label
    }
    // #2238: the `presentation` half is deprecated (docs/adr/0006). Nothing ever read it, so the
    // route no longer writes one; `body.presentation` stays accepted and ignored so an older client
    // cannot 400, and the stored value is carried forward untouched by the repo.
    const saved = setTeachingAdaptation(body.courseId, actor.actorId, { teaching, label })
    if (!saved.ok) {
      return Response.json({ ok: false, error: saved.error, field: saved.field }, { status: 400 })
    }
    return Response.json({ ok: true, ...view(body.courseId, actor.actorId) })
  }

  clearTeachingAdaptation(body.courseId, actor.actorId)
  return Response.json({ ok: true, ...view(body.courseId, actor.actorId) })
})
