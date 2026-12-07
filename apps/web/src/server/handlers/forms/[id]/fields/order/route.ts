/**
 * POST /api/forms/:id/fields/order — set the field order (FFM-004). The body
 * lists every field id of the form once, in the new order. A list that drops,
 * repeats or invents an id is refused and nothing changes.
 */
import { z } from 'zod'
import { getForm, listFormFields, reorderFormFields } from '@learning-hub/db/repos/forms'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { formParams, getOwnedForm, notFound } from '../../../guard'

const bodySchema = z.object({ ids: z.array(z.string().trim().min(1).max(100)).max(200) })

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const { id } = formParams(req)
  if (!getOwnedForm(principal, id)) return notFound()
  const { ids } = await readJson(req, bodySchema)
  if (!reorderFormFields(id, ids))
    return Response.json(
      { error: 'The list must name every field of the form once' },
      { status: 400 },
    )
  return Response.json({ fields: listFormFields(id) })
})
