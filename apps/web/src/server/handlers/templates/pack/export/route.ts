/**
 * Export templates as a pack (spec 04 PGS-125 rule 7, PGS-877 rule 4 and 8).
 *
 * GET /api/templates/pack/export?workspaceId=&ids=a,b&name=
 *   A pack of the named templates, or of every template in the workspace when no ids are given. Only
 *   templates of this workspace are read, and a template body goes in as it is stored: a pack never
 *   carries page content the template did not declare. The response is the zip as base64 with the
 *   sanitized file name, because the request tunnel carries JSON only.
 */
import { z } from 'zod'
import { listPageTemplates } from '@learning-hub/db/repos/page-templates'
import { buildPack, sanitizePackName } from '@learning-hub/core/templates/pack'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { pageScope } from '../../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const querySchema = z
  .object({
    workspaceId: z.string().optional(),
    ids: z.string().max(8000).optional(),
    name: z.string().max(200).optional(),
    license: z.string().max(120).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req, 'content.read')
  const query = readQuery(req, querySchema)
  const wanted = (query.ids ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter((id) => id.length > 0)
  const all = listPageTemplates(workspaceId)
  const chosen = wanted.length > 0 ? all.filter((template) => wanted.includes(template.id)) : all
  if (chosen.length === 0) throw new ApiError(404, 'There is no template to export')
  const name = sanitizePackName(query.name ?? 'template-pack')
  const built = buildPack({
    name: query.name ?? 'Template pack',
    ...(query.license ? { license: query.license } : {}),
    templates: chosen.map((template) => ({
      title: template.title,
      category: template.category,
      body: template.body,
      variables: template.variables,
    })),
  })
  return Response.json({
    file: `${name}.zip`,
    bytes: built.bytes.length,
    templates: built.manifest.templates.length,
    packBase64: Buffer.from(built.bytes).toString('base64'),
  })
})
