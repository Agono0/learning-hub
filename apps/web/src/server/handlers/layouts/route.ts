/**
 * /api/layouts — runtime-neutral handler for page designer layouts (spec 06.01, DSG-001, DSG-007, DSG-008).
 *
 * GET [?surface=dashboard|page]   the saved layouts, in switcher order
 * GET ?id=<layout>                one layout with the `updatedAt` the editor must send back when it saves
 * GET ?id=<layout>&bp=sm|md|lg    the resolved boxes for one breakpoint, in reading order
 * POST {action}                   create, save, duplicate, rename, archive, reorder
 *
 * Validation and overlap resolution live in core and the db repo; this route only parses and maps errors.
 */
import { z } from 'zod'
import { redactValue } from '@learning-hub/core/permissions/redact'
import { layoutFor, readingOrder, type Breakpoint } from '@learning-hub/core/layout-engine'
import {
  LayoutConflictError,
  LayoutValidationError,
  archiveLayout,
  createLayout,
  duplicateLayout,
  getLayout,
  listLayouts,
  renameLayout,
  reorderLayouts,
  saveLayout,
} from '@learning-hub/db/repos/designer-layouts'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { safeMessage } from '../errors'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

export const GET = withRoute(async (request: Request) => {
  requirePrincipal(request, { capability: 'content.read' })
  const url = new URL(request.url)
  const id = url.searchParams.get('id')
  if (id) {
    const found = getLayout(id)
    if (!found) return Response.json({ error: 'No such layout.' }, { status: 404 })
    const bp = url.searchParams.get('bp')
    if (bp === 'sm' || bp === 'md' || bp === 'lg') {
      const slots = layoutFor(found.doc, bp as Breakpoint)
      return Response.json({ id, bp, slots, order: readingOrder(slots) })
    }
    return Response.json({ doc: found.doc, updatedAt: found.updatedAt, archived: found.archived })
  }
  const surface = url.searchParams.get('surface')
  return Response.json({
    layouts: listLayouts(surface === 'dashboard' || surface === 'page' ? surface : undefined),
  })
})

const docInput = z.record(z.string(), z.unknown())
const postSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('create'), doc: docInput }),
  z.object({
    action: z.literal('save'),
    id: z.string().min(1),
    doc: docInput,
    expectedUpdatedAt: z.string().optional(),
  }),
  z.object({
    action: z.literal('duplicate'),
    id: z.string().min(1),
    newId: z.string().min(1).max(64),
    name: z.string().min(1).max(80),
  }),
  z.object({ action: z.literal('rename'), id: z.string().min(1), name: z.string().min(1).max(80) }),
  z.object({ action: z.literal('archive'), id: z.string().min(1) }),
  z.object({ action: z.literal('reorder'), order: z.array(z.string().min(1)).max(100) }),
])

function failure(error: unknown): Response {
  if (error instanceof LayoutValidationError) {
    return Response.json(
      { error: safeMessage(error), issues: redactValue(error.issues) },
      { status: 400 },
    )
  }
  if (error instanceof LayoutConflictError) {
    return Response.json({ error: safeMessage(error) }, { status: error.status })
  }
  throw error
}

export const POST = withRoute(async (request: Request) => {
  requirePrincipal(request, { capability: 'content.edit' })
  const body = await readJson(request, postSchema)
  try {
    switch (body.action) {
      case 'create':
        return Response.json(createLayout({ doc: body.doc }), { status: 201 })
      case 'save':
        return Response.json(
          saveLayout(body.id, { doc: body.doc, expectedUpdatedAt: body.expectedUpdatedAt }),
        )
      case 'duplicate':
        return Response.json(duplicateLayout(body.id, body.newId, body.name), { status: 201 })
      case 'rename':
        return Response.json({ renamed: renameLayout(body.id, body.name) })
      case 'archive':
        return Response.json({ archived: archiveLayout(body.id) })
      case 'reorder':
        reorderLayouts(body.order)
        return Response.json({ reordered: true })
    }
  } catch (error) {
    return failure(error)
  }
})
