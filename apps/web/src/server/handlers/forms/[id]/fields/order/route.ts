/**
 * POST /api/forms/:id/fields/order — set the field order (FFM-004). The body
 * lists every field id of the form once, in the new order. A list that drops,
 * repeats or invents an id is refused and nothing changes.
 */
import { z } from 'zod'
import { listFormFields, reorderFormFields } from '@learning-hub/db/repos/forms'
import { readJson, withRoute } from '@/lib/api'
import { formInScope, notFound } from '../../../guard'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const bodySchema = z.object({ ids: z.array(z.string().trim().min(1).max(100)).max(200) })

export const POST = withRoute(async (req: Request) => {
  const form = formInScope(req, 'content.edit')
  if (!form) return notFound()
  const id = form.id
  const { ids } = await readJson(req, bodySchema)
  if (!reorderFormFields(id, ids))
    return Response.json(
      { error: 'The list must name every field of the form once' },
      { status: 400 },
    )
  return Response.json({ fields: listFormFields(id) })
})
