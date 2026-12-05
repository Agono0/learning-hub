/**
 * Parses a friend's `lh-stats/v1` envelope out of the text a fetch returned.
 *
 * The document is written by another install and arrives over the network, so it is untrusted
 * input: every field the leaderboard reads has to be the type the reader assumes. `friendStatsSchema`
 * has described the envelope since it was written; this module is where it is applied. Zod strips
 * the keys it does not know, so a document cannot smuggle extra fields into the stored row.
 */
import { friendStatsSchema, type FriendStats } from '@learning-hub/core/share'

export function parseFriendStats(text: string): FriendStats {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error('gist is not JSON')
  }
  const parsed = friendStatsSchema.safeParse(json)
  if (!parsed.success) throw new Error('not an lh-stats/v1 envelope')
  return parsed.data
}
