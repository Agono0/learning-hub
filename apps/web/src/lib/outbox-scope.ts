'use client'

/**
 * The call that ties the offline capture outbox to the account the page is running under (CAP-007,
 * spec 17.06; the store is `capture-outbox-store.ts`).
 *
 * The store has carried the rule since it was written: items are tagged with the account they were
 * made under, so a capture queued offline on one account never drains under the next one. But
 * nothing called `setOutboxScope`, so the scope stayed null in production, `currentOutboxAccount()`
 * answered the anonymous `local` for every capture, and a capture made offline on one account
 * drained under whoever signed in next. This module is that call site, and the two pages that mount
 * capture surfaces call it once each: `/capture/share`, which also renders all eight capture panels
 * through `CaptureTools`, and `/ingest`.
 *
 * Where the id comes from: the session cookie is HttpOnly and no client surface holds the
 * principal, so the page asks `GET /api/me` - the one route that already resolves a member principal
 * for the client - and the server answers the caller's own `actorId`. A guest session needs no
 * request: its rows are tagged with the anonymous account plus the `guest` mark, which is what makes
 * them leave with the session. A kiosk session does not capture at all, so it sets no scope.
 *
 * A session can change under a page that is already open (guest in, guest out). That is what
 * `announceCaptureSessionChange` is for: the guest bar fires it, and every mounted hook re-reads the
 * session and re-scopes the queue, instead of a page keeping a scope its session no longer has.
 */
import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { SessionKind } from '@learning-hub/core/capture'
import { OUTBOX_ACCOUNT, setOutboxScope } from '@/lib/capture-outbox-store'
import { sessionKind } from '@/lib/capture-session'
import { apiGet } from '@/lib/transport'

/** The account id this page's outbox rows are tagged with. Asked once per page, then cached. */
export const OUTBOX_SCOPE_QUERY_KEY = ['me', 'account'] as const

/** Fired when the session kind changes under a page that is already open. */
export const CAPTURE_SESSION_EVENT = 'lh:capture-session-changed'

/** Tells every open capture surface to re-read the session and re-scope the outbox. */
export function announceCaptureSessionChange(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(CAPTURE_SESSION_EVENT))
}

/**
 * Sets the outbox scope for this page and clears it on the way out. Mount it once on a page that can
 * write a capture; a second mount would ask the same question twice.
 */
export function useOutboxScope(): void {
  // Read after mount, so a server render and the first client render agree - the same reason
  // `useSessionKind` waits for its effect.
  const [kind, setKind] = useState<SessionKind | null>(null)
  useEffect(() => {
    const reread = () => setKind(sessionKind())
    reread()
    window.addEventListener(CAPTURE_SESSION_EVENT, reread)
    return () => window.removeEventListener(CAPTURE_SESSION_EVENT, reread)
  }, [])

  const account = useQuery({
    queryKey: OUTBOX_SCOPE_QUERY_KEY,
    queryFn: async () => (await apiGet<{ accountId?: string | null }>('/api/me')).accountId ?? null,
    enabled: kind === 'account',
    retry: false,
    staleTime: 5 * 60_000,
  })

  useEffect(() => {
    if (kind === null) return
    if (kind === 'kiosk') {
      // A kiosk does not capture, so there is no queue to scope and no account to name.
      setOutboxScope(null)
      return
    }
    if (kind === 'guest') {
      setOutboxScope({ accountId: OUTBOX_ACCOUNT, session: 'guest' })
      return
    }
    if (typeof account.data === 'string' && account.data !== '') {
      setOutboxScope({ accountId: account.data, session: 'account' })
      return
    }
    // No id: refused, signed out, or the answer never came. The anonymous fallback is then the
    // honest answer rather than a stale account, and `local` is exactly what it means.
    if (account.isError) setOutboxScope(null)
  }, [kind, account.data, account.isError])

  // Leaving the page drops the scope. A scope that outlives the page which knew who was signed in is
  // the bug this module exists to prevent.
  useEffect(() => () => setOutboxScope(null), [])
}
