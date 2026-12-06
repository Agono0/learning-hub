/**
 * `workspace.access.changed` on the workspace bus (spec 11 PRM-102, rule 3).
 *
 * Rule 3 says the client re-reads its access on window focus and on a server-sent invalidation
 * event. The revision counter is what makes a re-read cheap and correct; this is the nudge that
 * tells the tabs, integrations and open editors that there is something to re-read. It carries no
 * role of its own for the person affected: the answer belongs to `GET /api/me/access`, which checks
 * who is asking, and an event that shipped a role would be a second place to keep right.
 *
 * Best effort, like the site events next door: the role write is already committed and its audit
 * entry already written, so a delivery problem must not turn a successful change into an error.
 */
import { publishEvent, type Sender } from '@learning-hub/db/webhook-delivery'
import { getPinnedSender } from '@/server/pinned-sender'

const send: Sender = async (req) => {
  const started = Date.now()
  // A stored destination is only delivered through the address-pinned transport: with none
  // registered the send is refused, never sent with the global fetch (#2752).
  const pinned = getPinnedSender()
  if (!pinned) return { error: 'blocked', durationMs: Date.now() - started }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), req.timeoutMs)
  try {
    const res = await pinned(req.url, {
      method: 'POST',
      headers: req.headers,
      body: req.body,
      redirect: 'manual',
      signal: controller.signal,
    })
    return { status: res.status, durationMs: Date.now() - started }
  } catch (error) {
    const name = error instanceof Error ? error.name : 'network'
    return {
      error: name === 'AddressRefusedError' ? 'blocked' : name,
      durationMs: Date.now() - started,
    }
  } finally {
    clearTimeout(timer)
  }
}

/** Exported so tests can drive the sender directly, as the site-event sender is. */
export const accessEventSender = send

export const ACCESS_CHANGED_EVENT = 'workspace.access.changed'

export interface AccessChangedPayload {
  /** The member row whose access moved. */
  memberId: string
  /** The role after the write, or null when the member was removed. */
  role: string | null
  /** What happened, so a listener can tell a promotion from a removal without guessing. */
  change: 'role' | 'removed'
  /** The revision the write produced, so a listener can compare it with what it last saw. */
  revision: number | null
}

/**
 * Publish one access change. `ownHost` is the request's own hostname, so an endpoint on our own
 * origin cannot be pointed back at our own API by this event.
 */
export async function emitAccessChanged(
  workspaceId: string,
  payload: AccessChangedPayload,
  ownHost: string,
): Promise<void> {
  try {
    await publishEvent(
      { workspaceId, type: ACCESS_CHANGED_EVENT, data: payload },
      { send, ownHosts: [ownHost] },
    )
  } catch {
    // The change is committed; the event is a courtesy to whoever is listening.
  }
}
