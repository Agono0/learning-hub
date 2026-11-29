/**
 * GET /api/vault/export?workspaceId=... : the whole workspace as a plain Markdown vault `.zip`.
 *
 * Pages become `.md` files in folders (frontmatter, `[[wikilinks]]`, `![[embeds]]`),
 * attachments go to `attachments/`, canvases to `canvases/`. The file opens in Obsidian
 * as is, and importing it again (POST /api/vault/import) restores the same tree.
 */
import { exportStoredVault } from '@learning-hub/db'
import { contentDisposition } from '@learning-hub/core/export'
import { withRoute } from '@/lib/api'
import { pageAction, pageScope } from '../../pages/route'

export const GET = withRoute(async (req: Request) =>
  pageAction(() => {
    const out = exportStoredVault(pageScope(req))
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
  }),
)
