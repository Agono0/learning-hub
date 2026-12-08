/**
 * /api/notes/import/mappings — saved import mappings (IPT-003).
 *
 * A mapping is saved under a name with the shape of the source it was made for
 * (the lower-cased CSV header). Reusing it on a different shape is detected by
 * comparing the shape, not by trusting the name, so a saved mapping is never
 * silently applied to the wrong file.
 */
import { z } from 'zod'
import { listImportMappings, saveImportMapping } from '@learning-hub/db/repos/notes-import'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.create', 'content.read'],
} as const

const saveSchema = z.object({
  name: z.string().trim().min(1, 'name required').max(80),
  sourceKind: z.enum(['markdown', 'obsidian', 'csv', 'archive']),
  sourceShape: z.string().min(1).max(4000),
  mapping: z.record(z.string(), z.unknown()),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  return Response.json({
    mappings: listImportMappings().map((row) => ({
      id: row.id,
      name: row.name,
      sourceKind: row.sourceKind,
      sourceShape: row.sourceShape,
      mapping: row.mapping,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    })),
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.create' })
  const body = await readJson(req, saveSchema)
  const row = saveImportMapping({
    name: body.name,
    sourceKind: body.sourceKind,
    sourceShape: body.sourceShape,
    mapping: body.mapping,
  })
  return Response.json({
    ok: true,
    mapping: {
      id: row.id,
      name: row.name,
      sourceKind: row.sourceKind,
      sourceShape: row.sourceShape,
      updatedAt: row.updatedAt,
    },
  })
})
