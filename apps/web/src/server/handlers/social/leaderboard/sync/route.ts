/**
 * POST /api/social/leaderboard/sync — fetch every friend's shared stats gist and
 * refresh the local leaderboard rows. First callers of the previously-dead
 * `updateFriendSync`: friends are read-only public gists, no auth, no server.
 */
import type { FriendStats } from '@learning-hub/core/share'
import { listFriends, updateFriendSync } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { BoundedFetchError, boundedFetchText } from '@/server/bounded-fetch'
import { gistSource } from '@/server/gist-source'

interface GistFile {
  content?: string
  raw_url?: string
}

/** A friend's stats envelope is a few kilobytes; anything larger is not one. */
const MAX_STATS_BYTES = 512 * 1024

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    throw new Error('gist is not JSON')
  }
}

/** Pulls the `lh-stats/v1` envelope out of a gist URL (API or raw form). */
async function fetchFriendStats(gistUrl: string): Promise<FriendStats> {
  // The host is compared, not searched for: a URL that merely mentions the raw host is not it.
  const source = gistSource(gistUrl)
  if (!source) throw new Error('unrecognized gist url')

  let json: unknown
  try {
    const res = await boundedFetchText(source.url, {
      maxBytes: MAX_STATS_BYTES,
      timeoutMs: 6000,
      // A redirect is the one way a validated host can hand the fetch to another one, and both
      // GitHub hosts answer directly, so none is followed.
      maxRedirects: 0,
      ...(source.kind === 'api'
        ? { headers: { accept: 'application/vnd.github+json', 'user-agent': 'learning-hub' } }
        : {}),
    })
    if (!res.ok) throw new Error('gist fetch failed')
    if (source.kind === 'raw') {
      json = parseJson(res.text)
    } else {
      const data = parseJson(res.text) as { files?: Record<string, GistFile> }
      const file = Object.values(data.files ?? {}).find((f) => f?.content)
      if (!file?.content) throw new Error('gist has no files')
      json = parseJson(file.content)
    }
  } catch (err) {
    // The transport message is never echoed: it can carry the host the caller asked for.
    if (err instanceof BoundedFetchError) throw new Error('gist fetch refused')
    throw err
  }

  const stats = json as FriendStats
  if (!stats || stats.schema !== 'lh-stats/v1') {
    throw new Error('not an lh-stats/v1 envelope')
  }
  return stats
}

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'social.leaderboard' })
  const friends = listFriends()
  let synced = 0
  const failed: Array<{ alias: string; reason: string }> = []

  for (const friend of friends) {
    try {
      const stats = await fetchFriendStats(friend.gistUrl)
      updateFriendSync(friend.id, JSON.stringify({ ...stats, username: friend.alias }))
      synced++
    } catch (err) {
      failed.push({ alias: friend.alias, reason: (err as Error).message })
    }
  }

  return Response.json({ ok: true, synced, failed })
})
