/**
 * /api/templates/releases/[version]: what a published release says about itself (spec 49.05,
 * VTB-500, VTB-520, VTB-540).
 *
 * GET   `?templateId=`   the release notes: level, change note, tagged entries, generated summary,
 *                        status and rights confirmation. 404 when the version does not exist.
 * PATCH `{ templateId, ... }`  sets the note and entries, or withdraws, yanks or republishes the
 *                        release. A yank needs a reason (VTB-540 rule 2) and a withdrawal never
 *                        deletes the row (rule 1).
 */
import { z } from 'zod'
import {
  getReleaseNotes,
  setReleaseNotes,
  setReleaseStatus,
  yankRelease,
  withdrawRelease,
} from '@learning-hub/db/repos/template-updates'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const querySchema = z.object({ templateId: z.string().min(1).max(120) })

const changeEntry = z.object({
  tag: z.enum(['fix', 'added', 'changed', 'removed']),
  text: z.string().trim().min(1).max(300),
})

const patchSchema = z
  .object({
    templateId: z.string().min(1).max(120),
    note: z.string().max(600).optional(),
    changes: z.array(changeEntry).max(40).optional(),
    level: z.enum(['patch', 'minor', 'major']).optional(),
    summary: z.unknown().optional(),
    status: z.enum(['published', 'withdrawn', 'yanked']).optional(),
    reason: z.string().max(500).optional(),
    rightsConfirmedAt: z.number().int().positive().nullable().optional(),
  })
  .strict()

export const GET = withRoute(
  async (req: Request, ctx: { params: Promise<{ version: string }> }) => {
    requirePrincipal(req, { capability: 'content.read' })
    const { version } = await ctx.params
    const { templateId } = readQuery(req, querySchema)
    const notes = getReleaseNotes(templateId, version)
    if (!notes) return Response.json({ error: 'Release not found' }, { status: 404 })
    return Response.json({ notes })
  },
)

export const PATCH = withRoute(
  async (req: Request, ctx: { params: Promise<{ version: string }> }) => {
    requirePrincipal(req, { capability: 'content.edit' })
    const { version } = await ctx.params
    const body = await readJson(req, patchSchema)
    if (!getReleaseNotes(body.templateId, version)) {
      return Response.json({ error: 'Release not found' }, { status: 404 })
    }
    if (body.status === 'withdrawn') {
      return Response.json({ notes: withdrawRelease(body.templateId, version) })
    }
    if (body.status === 'yanked') {
      return Response.json({ notes: yankRelease(body.templateId, version, body.reason ?? '') })
    }
    if (body.status === 'published') {
      return Response.json({
        notes: setReleaseStatus(body.templateId, version, 'published', null),
      })
    }
    if (!body.note || !body.changes) {
      return Response.json(
        { error: 'A release note and at least one tagged entry are required' },
        { status: 400 },
      )
    }
    const notes = setReleaseNotes({
      templateId: body.templateId,
      version,
      level: body.level ?? 'patch',
      note: body.note,
      changes: body.changes,
      summary: (body.summary ?? null) as never,
      rightsConfirmedAt: body.rightsConfirmedAt ?? null,
    })
    return Response.json({ notes })
  },
)
