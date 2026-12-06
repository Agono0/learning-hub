'use client'
import { useCallback, useEffect, useState } from 'react'
import { fetchLive, putLive } from './collab-client'

const EVENT = 'lh:collab-live'

/**
 * The live editing switch of a page workspace. Every user of the hook on the page hears a change, so
 * the switch and the editor never disagree. Off until the server says on; a failed read stays off.
 */
export function useLiveFlag(workspaceId: string, enabled = true) {
  const [live, setLive] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    // Off means no read and no listener: the hook is still called, it just does nothing.
    if (!enabled) return
    let stopped = false
    fetchLive(workspaceId)
      .then((r) => {
        if (!stopped) setLive(r.live)
      })
      .catch(() => undefined)
      .finally(() => {
        if (!stopped) setLoaded(true)
      })
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<{ workspaceId: string; live: boolean }>).detail
      if (detail.workspaceId === workspaceId) setLive(detail.live)
    }
    window.addEventListener(EVENT, onChange)
    return () => {
      stopped = true
      window.removeEventListener(EVENT, onChange)
    }
  }, [workspaceId, enabled])

  const set = useCallback(
    async (next: boolean) => {
      const r = await putLive(workspaceId, next)
      window.dispatchEvent(new CustomEvent(EVENT, { detail: { workspaceId, live: r.live } }))
      return r.live
    },
    [workspaceId],
  )

  return { live, loaded, set }
}
