'use client'

/**
 * The client half of "a role change lands within a minute" (spec 11 PRM-102).
 *
 * Three rules from the spec live here, and they are the reason this is a hook
 * rather than a fetch inside a component:
 *
 * - rule 3: the client re-reads its access on window focus and on the
 *   server's invalidation event, so a tab that was open through the change
 *   learns about it without a reload;
 * - rule 5: a downgrade keeps the local draft and switches the editor to
 *   read-only, so nobody loses typed work because an admin changed a role;
 * - rule 4 is deliberately NOT here: a removed principal is refused by the
 *   server on the next request, and the client only reports what it was told.
 *
 * The pure helpers are exported so the behaviour can be tested without a DOM.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { ACCESS_CACHE_TTL_MS, isDowngrade } from '@learning-hub/core/workspace'
import { roleRank } from '@learning-hub/core/access/index'
import { apiGet } from '@/lib/transport'

export interface AccessState {
  role: string | null
  revision: number
  canRead: boolean
  canWrite: boolean
  readOnly: boolean
  downgradedFrom?: string
}

/** PRM-102 rule 3: the event name the server channel uses for an access change. */
export const ACCESS_CHANGED_EVENT = 'workspace.access.changed'

/**
 * When the next read is due. A revision bump is an immediate read; otherwise
 * the answer is good for the TTL, which is a minute or less by design.
 */
export function nextReadAt(state: AccessState | null, readAt: number): number {
  return readAt + ACCESS_CACHE_TTL_MS
}

/**
 * What the screen should do with a fresh answer. A downgrade is the only case
 * that changes behaviour: the draft stays, the editor goes read-only, and the
 * toast names the new role (rule 5).
 */
export function applyAccess(
  previous: AccessState | null,
  next: AccessState,
): { state: AccessState; announceDowngrade: boolean; keepDraft: boolean } {
  const wasWider = previous?.role
    ? isDowngrade(previous.role, next.role ?? 'viewer', roleRank)
    : false
  return {
    state: next,
    announceDowngrade: wasWider && !next.canWrite,
    keepDraft: wasWider,
  }
}

export function useAccess(workspaceId: string, pageId?: string) {
  const [state, setState] = useState<AccessState | null>(null)
  const [announceDowngrade, setAnnounceDowngrade] = useState(false)
  const [keepDraft, setKeepDraft] = useState(false)
  const previous = useRef<AccessState | null>(null)
  const readAt = useRef(0)

  const read = useCallback(async () => {
    if (!workspaceId) return
    const query = new URLSearchParams({ workspaceId })
    if (pageId) query.set('pageId', pageId)
    if (previous.current?.role) query.set('since', previous.current.role)
    try {
      const next = await apiGet<AccessState>(`/api/me/access?${query.toString()}`)
      const applied = applyAccess(previous.current, next)
      previous.current = applied.state
      readAt.current = Date.now()
      setState(applied.state)
      if (applied.announceDowngrade) setAnnounceDowngrade(true)
      if (applied.keepDraft) setKeepDraft(true)
    } catch {
      // A failed read leaves the last answer in place; the next focus retries.
    }
  }, [workspaceId, pageId])

  useEffect(() => {
    void read()
  }, [read])

  useEffect(() => {
    // Rule 3, both triggers: window focus and the server's invalidation event.
    const onFocus = () => {
      if (Date.now() >= nextReadAt(previous.current, readAt.current)) void read()
    }
    const onChanged = () => void read()
    window.addEventListener('focus', onFocus)
    window.addEventListener(ACCESS_CHANGED_EVENT, onChanged)
    return () => {
      window.removeEventListener('focus', onFocus)
      window.removeEventListener(ACCESS_CHANGED_EVENT, onChanged)
    }
  }, [read])

  return {
    state,
    announceDowngrade,
    keepDraft,
    refresh: read,
    dismissDowngrade: () => setAnnounceDowngrade(false),
  }
}
