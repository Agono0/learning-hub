/**
 * /api/themes/collections — the list and the create (spec 07 MKT-1400).
 *
 * A collection is parsed by the rules, so 1 item, 21 items, a price anywhere or a nested collection is
 * refused with the reason named rather than stored and sorted out later. The owner is the caller: the
 * body says whether it is a personal or a team collection, never who the person is.
 */
import { z } from 'zod'
import {
  createThemeCollection,
  listThemeCollections,
} from '@learning-hub/db/repos/theme-collections'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

// Passthrough on purpose: the rules refuse a price or a nested collection by looking at the keys that
// are there, and a schema that strips unknown keys first would hide exactly those from them.
const bodySchema = z
  .object({
    title: z.string().min(1).max(80),
    description: z.string().max(400).optional(),
    ownerKind: z.enum(['user', 'team']),
    items: z.array(
      z.object({ themeId: z.string().min(1), note: z.string().max(140).optional() }).passthrough(),
    ),
  })
  .passthrough()

const STATUS: Record<string, number> = {
  too_few_items: 422,
  too_many_items: 422,
  nested_collection: 422,
  price_not_allowed: 422,
  not_a_theme: 422,
  invalid: 400,
  not_found: 404,
  stored_invalid: 422,
}

export const GET = withRoute(async (req: Request) => {
  await requirePrincipal(req, { capability: 'content.read' })
  return Response.json({ collections: listThemeCollections() })
})

export const POST = withRoute(async (req: Request) => {
  const principal = await requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  const { ownerKind, ...rest } = body
  const created = createThemeCollection({
    ...rest,
    owner: { kind: ownerKind, id: principal.actorId },
  })
  if (!created.ok) {
    const error = created.error
    return Response.json(
      { error: error.code, detail: error },
      { status: STATUS[error.code] ?? 400 },
    )
  }
  return Response.json({ collection: created.collection }, { status: 201 })
})
