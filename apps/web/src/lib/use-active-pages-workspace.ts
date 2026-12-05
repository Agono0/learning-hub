'use client'

/**
 * The workspace the page surfaces are working in.
 *
 * The designer and the print view both read `pages-active-workspace` straight out of
 * `localStorage` in a mount effect, and neither wrote it or listened for changes, so the two
 * routes could hold different workspaces without noticing — and a print taken from one workspace
 * while the designer showed another produces the wrong artifact.
 *
 * One hook owns it: read on mount, follow `storage` events from other tabs, and write on change so
 * the next route to open starts where this one left off. A `workspaceId` in the URL still wins,
 * because a link that names a workspace is a deliberate instruction.
 */
import { useCallback, useEffect, useState } from 'react'

export const PAGES_WORKSPACE_KEY = 'pages-active-workspace'

export interface ActivePagesWorkspace {
  workspaceId: string
  setWorkspaceId: (id: string) => void
}

export function useActivePagesWorkspace(): ActivePagesWorkspace {
  const [workspaceId, setId] = useState('')

  useEffect(() => {
    let stored = ''
    try {
      stored = window.localStorage.getItem(PAGES_WORKSPACE_KEY) ?? ''
    } catch {
      stored = ''
    }
    if (stored) setId((current) => current || stored)
    const onStorage = (event: StorageEvent) => {
      if (event.key !== PAGES_WORKSPACE_KEY) return
      setId(event.newValue ?? '')
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const setWorkspaceId = useCallback((id: string) => {
    setId(id)
    try {
      window.localStorage.setItem(PAGES_WORKSPACE_KEY, id)
    } catch {
      // Private mode: the value still applies to this route, it just does not persist.
    }
  }, [])

  return { workspaceId, setWorkspaceId }
}
