/**
 * GET /api/vault/export?workspaceId=... : the whole workspace as a plain Markdown vault `.zip`.
 *
 * Pages become `.md` files in folders (frontmatter, `[[wikilinks]]`, `![[embeds]]`),
 * attachments go to `attachments/`, canvases to `canvases/`. The file opens in Obsidian
 * as is, and importing it again (POST /api/vault/import) restores the same tree.
 *
 * This is the stored-pages vault and it is plaintext by design. It is NOT the encrypted private
 * vault's export: that vault's notes are sealed at rest and nothing takes them off the device yet
 * (#5936), and when it does it will be a sealed container, not a zip of Markdown. The two are
 * unrelated despite the name - see docs/private-vault.md.
 */
import { listStoredPages } from '@learning-hub/db/repos/pages'
import { exportStoredVault } from '@learning-hub/db/repos/vault'
import { contentDisposition } from '@learning-hub/core/export'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { readablePageIds } from '@learning-hub/db/repos/page-access'
import { pageAction, pageScope, requireWorkspaceOwner } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req, 'content.read')
  requireWorkspaceOwner(req, workspaceId)
  return pageAction(() => {
    const params = new URL(req.url).searchParams
    const layout = params.get('layout')
    if (layout !== null && layout !== 'flat' && layout !== 'folders')
      throw new ApiError(400, 'layout must be folders or flat')
    const links = params.get('links')
    if (links !== null && links !== 'wikilink' && links !== 'markdown')
      throw new ApiError(400, 'links must be wikilink or markdown')
    const rootPageId = params.get('rootPageId') ?? undefined
    if (rootPageId !== undefined && !/^[0-9A-HJKMNP-TV-Z]{26}$/.test(rootPageId))
      throw new ApiError(400, 'rootPageId must be a page id')
    const descendants = params.get('descendants')
    if (descendants !== null && descendants !== '0' && descendants !== '1')
      throw new ApiError(400, 'descendants must be 0 or 1')
    const readable = readablePageIds({
      workspaceId,
      pageIds: listStoredPages(workspaceId).map((p) => p.id),
      principalId: requirePrincipal(req, { allowMember: true }).actorId,
    })
    const out = exportStoredVault(workspaceId, undefined, {
      readablePageIds: readable,
      layout: layout === 'flat' ? 'flat' : 'folders',
      linkStyle: links === 'markdown' ? 'markdown' : 'wikilink',
      rootPageId,
      descendants: descendants !== '0',
    })
    // `encoding=base64` is for hosts whose request tunnel carries JSON only (worker and native).
    if (new URL(req.url).searchParams.get('encoding') === 'base64')
      return Response.json({
        fileName: out.fileName,
        counts: out.manifest.counts,
        issues: out.issues,
        dataBase64: Buffer.from(out.bytes).toString('base64'),
      })
    return new Response(out.bytes as BodyInit, {
      headers: {
        'content-type': 'application/zip',
        'content-disposition': contentDisposition(out.fileName),
        'x-vault-pages': String(out.manifest.counts.pages),
        'x-vault-files': String(out.manifest.counts.files),
        'x-vault-canvases': String(out.manifest.counts.canvases),
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
      },
    })
  })
})
