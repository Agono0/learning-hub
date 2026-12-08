/**
 * /api/one-time/[id]/open — claim a read and hand back the ciphertext (ENC-542, ENC-543).
 *
 * This route is public: the link is the capability and the reader needs no account, because a secret
 * often goes to someone outside the workspace (ENC-543 rule 1). The count moves in the same request
 * that returns the ciphertext, so a reader cannot fetch the content without counting, and the count
 * moves before the caller decrypts (ENC-542 rules 2 and 3). No reader identity is written.
 */
import { claimOneTimeReadById } from '@learning-hub/db/repos/one-time-secrets'
import { ApiError, withRoute } from '@/lib/api'
import { oneTimeId } from '../../_shared'

export const access = { public: true, scope: 'possession' } as const

const REFUSAL_STATUS: Record<string, number> = { not_found: 404, used: 409, expired: 410 }

export const POST = withRoute(async (req: Request) => {
  const id = oneTimeId(req)
  if (!id) throw new ApiError(400, 'Invalid id', undefined, 'bad_id')
  const res = claimOneTimeReadById(id)
  if (!res.ok) {
    throw new ApiError(REFUSAL_STATUS[res.reason] ?? 409, 'Refused', undefined, res.reason)
  }
  return Response.json({
    ok: true,
    ciphertext: res.row.ciphertext,
    readCount: res.header.readCount,
    readLimit: res.header.readLimit,
  })
})
