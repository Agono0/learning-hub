/**
 * Embed gate (PRM-057 rule 3 for media). An embed is a network call made by the frame, so the
 * only place to stop it is before the frame renders. This module answers that question from the
 * privacy setting, and `SceneBackground` renders its still fallback instead of the frame.
 */
import { isBlocked } from '@learning-hub/core/permissions/network-inventory'
import { useStoredSetting } from '@/lib/settings-store'
import { parseBlocked } from '@/lib/network-policy'

/** True when an embed may load. */
export function embedAllowed(
  raw: string | null,
  url = 'https://www.youtube-nocookie.com/embed/',
): boolean {
  return !isBlocked(url, parseBlocked(raw))
}

/** Reactive form for components that render an embed. */
export function useEmbedAllowed(url?: string): boolean {
  const raw = useStoredSetting<string>('privacy.network.blocked')
  return embedAllowed(raw, url)
}
