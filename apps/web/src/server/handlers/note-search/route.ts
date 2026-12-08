import { searchStoredNotes } from '@learning-hub/db/repos/note-system'
import { pageAccessFor } from '@learning-hub/db/repos/page-access'
import * as pageNoCopyRepo from '@learning-hub/db/repos/page-no-copy'
import type { NoteHit } from '@learning-hub/core/note-system/index'
import { MAX_QUERY_LENGTH } from '@learning-hub/core/note-system/index'
import { roleRank } from '@learning-hub/core/access'
import { roleCan } from '@learning-hub/core/workspace/capabilities'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

/**
 * /api/note-search?q=...  (workspace scoped)
 * One query line: words, "phrases", #tag (nested tags included), tag:x, title:x,
 * [property:value] and [rating>3] clauses, and a leading - to leave a term out.
 * Returns { hits: [{ id, title, snippet, canCopy, canShare }], truncated, leftOutCount }.
 *
 * The row flags are answered HERE, once, and not guessed by the panel: `canCopy` is the page's
 * no-copy mark (COL-431 rule 4), `canShare` is the reader's share capability on the page
 * (COL-434 rule 5), and a hit this reader may not open is not a hit at all. Those dropped rows are
 * counted rather than forgotten, because the toolbar's "left out" number is the only thing that
 * tells a reader the set is bigger than what they can see.
 */
export interface NoteSearchHit extends NoteHit {
  canCopy: boolean
  canShare: boolean
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  return pageAction(() => {
    // LH-AUTH: a member reaches note search with their page role. 'content.read' is the
    // workspace capability this surface asks for; the per-hit role check below decides what
    // they actually see.
    const workspaceId = pageScope(req, 'content.read')
    const url = new URL(req.url)
    const q = url.searchParams.get('q') ?? ''
    if (q.length > MAX_QUERY_LENGTH * 2) throw new ApiError(400, 'The search is too long')
    const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit') ?? 100) || 100))
    const found = searchStoredNotes(workspaceId, q, { limit })

    const hits: NoteSearchHit[] = []
    for (const hit of found.hits) {
      // The page resolver, the one the page routes use: it honours a deny row, which the older
      // grants-only reading did not. A resolver error is no access, never a guess.
      const role = pageAccessFor({ pageId: hit.id, workspaceId, principalId: principal.actorId })
      if (typeof role === 'string') continue
      const name = role.role
      if (name === null || roleRank(name) < roleRank('viewer')) continue
      hits.push({
        ...hit,
        canCopy: !pageNoCopyRepo.isPageNoCopy(hit.id),
        canShare: roleCan({ baseRole: name }, 'sharing.invite'),
      })
    }

    return Response.json({
      hits,
      truncated: found.truncated,
      leftOutCount: found.hits.length - hits.length,
    })
  })
})
