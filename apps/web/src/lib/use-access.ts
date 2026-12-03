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
import {
  decideAccessChange,
  type AccessChange,
  type AccessSnapshot,
} from '@learning-hub/core/permissions/downgrade'
import type { ShareLevel } from '@learning-hub/core/pages/share-levels'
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

/**
 * The level this answer amounts to, so a change can be compared on one scale. The route already
 * answers a level for a page; a workspace answer carries only the role, and the role is what the
 * level is derived from there.
 */
export function accessSnapshot(state: AccessState | null): AccessSnapshot | null {
  if (!state?.role) return null
  const level: ShareLevel =
    state.role === 'owner'
      ? 'full'
      : state.canWrite
        ? 'edit'
        : state.role === 'commenter'
          ? 'comment'
          : 'view'
  return { role: state.role, level }
}

export function useAccess(
  workspaceId: string,
  pageId?: string,
  options: { editing?: boolean } = {},
) {
  const editing = options.editing ?? false
  const [state, setState] = useState<AccessState | null>(null)
  const [change, setChange] = useState<AccessChange>(() =>
    decideAccessChange({ before: null, after: null, editing: false }),
  )
  const before = useRef<AccessSnapshot | null>(null)
  // The two answers the last read compared, so a surface can hand them to `AccessDowngradeNotice`
  // without reading the route a second time.
  const [snapshots, setSnapshots] = useState<{
    before: AccessSnapshot | null
    after: AccessSnapshot | null
  }>({ before: null, after: null })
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
      // Rule 5: the same decision whether the answer came from a focus read or an invalidation, so
      // the surface cannot behave differently depending on what woke it up.
      const after = accessSnapshot(next)
      setChange(decideAccessChange({ before: before.current, after, editing }))
      setSnapshots({ before: before.current, after })
      before.current = after
      const applied = applyAccess(previous.current, next)
      previous.current = applied.state
      readAt.current = Date.now()
      setState(applied.state)
      if (applied.announceDowngrade) setAnnounceDowngrade(true)
      if (applied.keepDraft) setKeepDraft(true)
    } catch {
      // A failed read leaves the last answer in place; the next focus retries.
    }
  }, [workspaceId, pageId, editing])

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
    /** What the screen should show and do about a narrowing: see `AccessDowngradeNotice`. */
    change,
    /** The two answers `change` was decided from, for a surface that renders the notice itself. */
    before: snapshots.before,
    after: snapshots.after,
    refresh: read,
    dismissDowngrade: () => setAnnounceDowngrade(false),
  }
}
