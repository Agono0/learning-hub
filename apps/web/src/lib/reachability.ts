'use client'

import { useEffect, useState } from 'react'
import { REACHABLE_EVENT, UNREACHABLE_EVENT } from './transport'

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
export function nextReachability(current: Reachability, event: ReachabilityEvent): Reachability {
  switch (event.type) {
    case 'browser-offline':
      return 'offline'
    case 'browser-online':
      // Coming back online does not prove the server answers; ask again on the next request.
      return current === 'offline' ? 'unreachable' : current
    case 'request-unreachable':
      return 'unreachable'
    case 'request-succeeded':
      return 'online'
    default:
      return current
  }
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
 * The banner copy, as a pure function so the wording is tested rather than eyeballed.
 *
 * The point of the line is to say what will happen to the work the user is about to do:
 * "offline" alone leaves them to guess whether a save is kept or lost.
 */
export function bannerMessage(state: Reachability, pending: number): string | null {
  const waiting =
    pending > 0 ? `${pending} ${pending === 1 ? 'change is' : 'changes are'} waiting` : null
  if (state === 'offline') {
    return waiting
      ? `You are offline. ${waiting} and will be sent when the connection comes back.`
      : 'You are offline. Page saves are kept and sent when the connection comes back. Anything else fails until it does.'
  }
  if (state === 'unreachable') {
    return waiting
      ? `Cannot reach the server. ${waiting}.`
      : 'Cannot reach the server. Page saves are kept until it answers. Anything else fails until it does.'
  }
  if (pending > 0) {
    return `Sending ${pending} waiting ${pending === 1 ? 'change' : 'changes'}…`
  }
  return null
}
