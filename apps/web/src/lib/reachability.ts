'use client'

import { useEffect, useState } from 'react'
import { REACHABLE_EVENT, UNREACHABLE_EVENT } from './transport'
import { observeConnection, type ConnectivityState, type FlapState } from '../platform/connectivity'

/**
 * Whether the app can reach its own backend.
 *
 * `navigator.onLine` is not the answer on its own: it says whether the device has a
 * network interface, not whether the server behind it answers. A phone on a captive
 * portal, a laptop on hotel Wi-Fi, or a dev server that died all report "online" while
 * every request fails. So the state here is the union of two facts: the browser's own
 * flag, and whether the last request actually got an answer.
 */
export type Reachability = 'online' | 'offline' | 'unreachable'

export type ReachabilityEvent =
  | { type: 'browser-online' }
  | { type: 'browser-offline' }
  | { type: 'request-succeeded' }
  | { type: 'request-unreachable' }

// The event names live in ./transport, which is what fires them.
export { REACHABLE_EVENT, UNREACHABLE_EVENT }

/**
 * Pure state machine, so the behaviour can be tested without a browser.
 *
 * The browser's offline flag wins over everything: with no interface, a stale success
 * is not evidence of anything. With an interface, the most recent request decides,
 * because it is the only fact about the server we have.
 */
/** The three states this store shows and the three the module decides. They are one to one. */
const CORE_STATE: Record<Reachability, ConnectivityState> = {
  online: 'online',
  offline: 'offline',
  unreachable: 'server_down',
}

const REACHABILITY: Record<ConnectivityState, Reachability> = {
  online: 'online',
  offline: 'offline',
  server_down: 'unreachable',
}

/**
 * What an event says about the three signals the module reads.
 *
 * `probeReachable` is "the device has a network interface at all", which is the question the
 * browser's flag answers: this app has no third-party probe, and adding one so a banner can be
 * more precise would be a new outbound request for a cosmetic gain. `apiReachable` is the
 * evidence, and transport already reports it as the two request events.
 */
function signalsFor(
  current: Reachability,
  event: ReachabilityEvent,
): { platformOnline: boolean; probeReachable: boolean; apiReachable: boolean } {
  switch (event.type) {
    case 'browser-offline':
      return { platformOnline: false, probeReachable: false, apiReachable: false }
    case 'browser-online':
      // Coming back online proves an interface, not a server. A state that was online stays
      // online, and one that was offline becomes unreachable because nothing has answered yet.
      return { platformOnline: true, probeReachable: true, apiReachable: current === 'online' }
    case 'request-unreachable':
      return { platformOnline: true, probeReachable: true, apiReachable: false }
    case 'request-succeeded':
      return { platformOnline: true, probeReachable: true, apiReachable: true }
  }
}

export function nextReachability(current: Reachability, event: ReachabilityEvent): Reachability {
  // The rule itself is `observeConnection`'s, which is core's `connectivityFrom` and
  // `applyConnectivity` held together. This store's API carries no clock, so the flap window cannot
  // engage here: `transitions` is empty and the module hands the observed state straight back. The
  // damping arrives the day this store keeps a clock; the state derivation is delegated today.
  const previous: FlapState = { stable: CORE_STATE[current], transitions: [] }
  const observed = observeConnection({ ...signalsFor(current, event), previous, nowMs: 0 })
  return REACHABILITY[observed.visible]
}

/** True when the user should be told that work may not reach the server. */
export function isDegraded(state: Reachability): boolean {
  return state !== 'online'
}

function initialReachability(): Reachability {
  if (typeof navigator === 'undefined') return 'online'
  return navigator.onLine === false ? 'offline' : 'online'
}

export function useReachability(): Reachability {
  const [state, setState] = useState<Reachability>(initialReachability)

  useEffect(() => {
    const apply = (event: ReachabilityEvent) => setState((prev) => nextReachability(prev, event))
    const onOnline = () => apply({ type: 'browser-online' })
    const onOffline = () => apply({ type: 'browser-offline' })
    const onUnreachable = () => apply({ type: 'request-unreachable' })
    const onReachable = () => apply({ type: 'request-succeeded' })

    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    window.addEventListener(UNREACHABLE_EVENT, onUnreachable)
    window.addEventListener(REACHABLE_EVENT, onReachable)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener(UNREACHABLE_EVENT, onUnreachable)
      window.removeEventListener(REACHABLE_EVENT, onReachable)
    }
  }, [])

  return state
}

/**
 * Which catalog message the pill shows, and the count when the message needs one.
 *
 * The key is a union rather than `string` on purpose (#5502). The pill paints each message through
 * a literal `t('...')` call, which is the only shape the surface derivation can read, so a sixth
 * message added here fails to typecheck at the switch until it is named there as well - instead of
 * reaching a screen as a raw key because no manifest could ever name its lane.
 */
export type BannerKey =
  | 'reachabilityBanner.offline'
  | 'reachabilityBanner.offline.waiting'
  | 'reachabilityBanner.sending'
  | 'reachabilityBanner.unreachable'
  | 'reachabilityBanner.unreachable.waiting'

export type BannerLine = { key: BannerKey; count?: number }

/**
 * The banner's line, as a pure function so the choice is tested rather than eyeballed.
 *
 * The point of the line is to say what will happen to the work the user is about to do:
 * "offline" alone leaves them to guess whether a save is kept or lost.
 *
 * What happens depends on the write. A page save goes through `sendOrQueue` (PageWorkspace), so it is
 * kept and replayed on reconnect; anything else on the default path throws and is lost. The line
 * therefore promises the queue for page saves and says that everything else fails, which is what
 * #1812 made true. The counted lines are different: they only render when entries really are in the
 * queue, and those really are replayed on reconnect.
 *
 * This returns a key, not a sentence. The words live in the message catalog
 * (`packages/core/src/i18n/catalogs/lanes/t4-reachability.ts`) because the counted lines are plurals
 * and Arabic needs categories a ternary cannot express. The component resolves the key for the
 * session's locale.
 */
export function bannerMessage(state: Reachability, pending: number): BannerLine | null {
  if (state === 'offline') {
    return pending > 0
      ? { key: 'reachabilityBanner.offline.waiting', count: pending }
      : { key: 'reachabilityBanner.offline' }
  }
  if (state === 'unreachable') {
    return pending > 0
      ? { key: 'reachabilityBanner.unreachable.waiting', count: pending }
      : { key: 'reachabilityBanner.unreachable' }
  }
  if (pending > 0) {
    return { key: 'reachabilityBanner.sending', count: pending }
  }
  return null
}
