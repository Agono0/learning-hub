/**
 * /api/selections — saved custom selections (spec 10.111 FDK-001).
 *
 * A selection keeps the builder's query parameters under a name; the list carries the generated
 * description parts so the line always matches the stored query (FDK-002). Nothing here holds cards.
 *
 * Access: requirePrincipal is the first call in both verbs.
 */
import { z } from 'zod'
import { describeSelection } from '@learning-hub/core/study-session/saved-selection'
import { createSavedSelection, listSavedSelections } from '@learning-hub/db/repos/saved-selections'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const createSchema = z
  .object({ name: z.string().min(1).max(60), query: z.record(z.string(), z.string()) })
  .strict()

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const selections = listSavedSelections().map((row) => ({
    ...row,
    description: describeSelection(row.query),
  }))
  return Response.json({ ok: true, selections })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, createSchema)
  const created = createSavedSelection({ name: body.name, query: body.query })
  if (!created.ok) {
    throw new ApiError(400, created.error === 'duplicate' ? 'that name is taken' : 'name required')
  }
  return Response.json(
    {
      ok: true,
      selection: { ...created.selection, description: describeSelection(created.selection.query) },
    },
    { status: 201 },
  )
})
