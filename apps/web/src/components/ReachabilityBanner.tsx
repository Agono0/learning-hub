'use client'

import React, { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import type { Translator } from '@learning-hub/core/i18n'

import {
  bannerMessage,
  useReachability,
  type BannerLine,
  type Reachability,
} from '@/lib/reachability'
import { usePendingWrites } from '@/lib/offline-writes'
import { useStoredSetting } from '@/lib/settings-store'
import { useAnnounce } from '@/ui/LiveAnnouncer'
import { announcementForVisibility } from '@/ui/offline-banner-announce'
import { offlineBannerTexts } from '@/ui/offline-banner-strings'
import { useAppTranslator } from '@/lib/use-app-translator'
// The five messages of t4-reachability, and nothing else. This pill used to import
// `./shared-lane-catalogs`, the registry of all ninety lanes, to reach five keys (#5502).
import '@/ui/lane-catalogs/subsets/src-components--t4-reachability'

/**
 * Whether the pill is on screen: there is something to say, and this state has not been dismissed.
 *
 * Dismissal is per state on purpose. "You are offline" and "cannot reach the server" are different
 * messages, and a person who dismissed the first has not dismissed the second, so a state change
 * brings the pill back. A new session starts with nothing dismissed, which is the `null` case.
 */
export function bannerVisible(
  message: string | null,
  state: Reachability,
  dismissedFor: Reachability | null,
): boolean {
  if (!message) return false
  return dismissedFor !== state
}

/**
 * The pill's line, one literal `t('...')` call per message.
 *
 * The key arrives from `bannerMessage` as data, and a key handed to the translator as a variable is
 * invisible to the surface derivation: `t4-reachability` was named by no manifest and registered by
 * no module, so its five keys had no registration path in the browser at all and could print raw in
 * English as well as Arabic (#5502). Naming each one here is what lets the manifest carry the lane
 * and the subset module register exactly these five keys.
 */
function bannerLine(t: Translator['t'], line: BannerLine): string {
  switch (line.key) {
    case 'reachabilityBanner.offline':
      return t('reachabilityBanner.offline')
    case 'reachabilityBanner.unreachable':
      return t('reachabilityBanner.unreachable')
    case 'reachabilityBanner.offline.waiting':
      return t('reachabilityBanner.offline.waiting', { count: line.count ?? 0 })
    case 'reachabilityBanner.unreachable.waiting':
      return t('reachabilityBanner.unreachable.waiting', { count: line.count ?? 0 })
    case 'reachabilityBanner.sending':
      return t('reachabilityBanner.sending', { count: line.count ?? 0 })
  }
}

/**
 * The line for writes the queue dropped as too old to replay, one literal call for the same reason
 * `bannerLine` names each of its five: a key passed as a variable is invisible to the surface
 * derivation, and this lane is registered by a module that lists its keys (#5502, #5036).
 */
function bannerExpiredLine(t: Translator['t'], count: number): string {
  return t('reachabilityBanner.expired', { count })
}

/**
 * One line, only when something is wrong or something is waiting. It says what will
 * happen to work the user is about to do, because "offline" alone leaves them to guess.
 *
 * The words come from the message catalog for the session's locale. This surface used to compute
 * English sentences in `lib/reachability.ts` and render them as they came, so an Arabic session read
 * English here while the provider's announcement beside it was already in Arabic.
 *
 * Dismissible for the session, and it speaks through the shared announcer exactly once per
 * appearance: the rule for that lives in `offline-banner-announce`, which the banner this pill
 * replaces used to own. The container is not a live region of its own any more, because two live
 * channels for one line is two announcements.
 */
export function ReachabilityBanner() {
  const state = useReachability()
  const { count, expired, acknowledgeExpired } = usePendingWrites()
  const announce = useAnnounce()
  const locale = useStoredSetting<string>('language.locale')
  const { dismiss } = offlineBannerTexts(locale)
  const line = bannerMessage(state, count)
  const { t } = useAppTranslator(locale)
  // Writes the queue dropped because they were too old to replay come first: they are the one thing
  // on this pill the person cannot act on later, because the edit is already gone (#5036).
  const expiredText = expired.length > 0 ? bannerExpiredLine(t, expired.length) : null
  const text = expiredText ?? (line === null ? null : bannerLine(t, line))
  const [dismissedFor, setDismissedFor] = useState<Reachability | null>(null)

  // A fresh drop speaks even when the pill was dismissed for this connection state: that dismissal
  // was about a different line.
  useEffect(() => {
    if (expired.length > 0) setDismissedFor(null)
  }, [expired])

  // Dismissing the pill also clears the expired report, so the same drop cannot come back on the next
  // state change and the next drop still speaks.
  useEffect(() => {
    if (dismissedFor !== null) acknowledgeExpired()
  }, [dismissedFor, acknowledgeExpired])

  const visible = bannerVisible(text, state, dismissedFor)

  // One announcement per appearance, not one per render and not one per state while dismissed.
  const previousVisible = useRef(false)
  useEffect(() => {
    const announcement = announcementForVisibility(
      { wasVisible: previousVisible.current, isVisible: visible },
      text ?? '',
    )
    previousVisible.current = visible
    if (announcement) announce(announcement)
  }, [visible, announce, text])

  if (!visible) return null

  return (
    <div
      data-testid="reachability-banner"
      className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3"
    >
      <p className="pointer-events-auto flex items-center gap-2 rounded-full bg-neutral-900/90 py-1.5 pe-1.5 ps-3 text-xs text-white shadow-lg dark:bg-neutral-100/90 dark:text-neutral-900">
        {text}
        <button
          type="button"
          onClick={() => setDismissedFor(state)}
          aria-label={dismiss}
          className="inline-flex h-6 w-6 shrink-0 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 items-center justify-center rounded-full text-white/70 transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white dark:text-neutral-900/60 dark:hover:text-neutral-900"
        >
          <X className="h-3 w-3" aria-hidden />
        </button>
      </p>
    </div>
  )
}
