/**
 * The two gates every social write passes before it touches the database (spec SOC-503, SOC-505):
 * an active suspension blocks writing and never reading, and the hourly counter refuses past the
 * limit with the window and the reset time. Both are stated in the refusal, so a real person is
 * never left guessing, and neither ever applies to reading, reviews or study activity.
 */
import { statusFor } from '@learning-hub/db/repos/enforcement'
import { getOnlineIdentity } from '@learning-hub/db/repos/online'
import { getOwnerActorId } from '@learning-hub/db/repos/owner-auth'
import { consumeAction } from '@learning-hub/db/repos/social-limits'
import type { SocialAction } from '@learning-hub/core/moderation'

export interface WriteRefusal {
  status: number
  error: string
  detail: Record<string, unknown>
}

/** A suspension blocks writing; reading, reviews and study activity are untouched. */
export function suspensionRefusal(
  guildId: number | null | undefined,
  alias: string,
  now = Date.now(),
): WriteRefusal | null {
  if (!guildId) return null
  if (statusFor(guildId, alias, now).canWrite) return null
  return { status: 403, error: 'suspended', detail: { code: 'suspended' } }
}

/**
 * The counter is keyed by the account behind the alias, not by the alias text, so renaming a
 * handle never resets the hourly limit. Routes only reach this with an alias derived from the
 * verified principal (see identity.ts).
 */
function limitKey(alias: string): string {
  const owner = getOwnerActorId()
  return owner && getOnlineIdentity().alias.trim() === alias ? `actor:${owner}` : alias
}

/** Counts one social action and refuses past the limit, naming the limit and the reset time. */
export function limitRefusal(
  alias: string,
  action: SocialAction,
  now = Date.now(),
): WriteRefusal | null {
  const res = consumeAction({ actor: limitKey(alias), action, now })
  if (res.ok) return null
  return { status: 429, error: res.error.code, detail: { ...res.error } }
}

/** Both gates in the order a write meets them: suspension first, then the counter. */
export function guardWrite(input: {
  guildId?: number | null
  alias: string
  action: SocialAction
  now?: number
}): WriteRefusal | null {
  const now = input.now ?? Date.now()
  return (
    suspensionRefusal(input.guildId, input.alias, now) ??
    limitRefusal(input.alias, input.action, now)
  )
}
