'use client'
import { useCallback, useEffect, useState } from 'react'
import { pinFailureKey } from '@learning-hub/core/pages/pins'
import { apiGet, apiSend, HubApiError } from '@/lib/transport'

export interface PinRow {
  pageId: string
  position: number
}

/**
 * The actor's favorites for one workspace (spec 04 PGS-089, PGS-270). The tree menu and the
 * Favorites section both use this, so they call the same endpoint (rule 7). `failure` is the message
 * key of the last refused change, or empty.
 */
export function usePins(workspaceId: string) {
  const [pins, setPins] = useState<PinRow[]>([])
  const [failure, setFailure] = useState('')
  const url = `/api/nav/pins?workspaceId=${encodeURIComponent(workspaceId)}`
  const call = useCallback(
    async (method: 'GET' | 'POST' | 'PATCH' | 'DELETE', body?: unknown) => {
      try {
        const json =
          method === 'GET'
            ? await apiGet<{ pins?: PinRow[] }>(url)
            : await apiSend<{ pins?: PinRow[] }>(url, method, body)
        if (json.pins) setPins(json.pins)
        setFailure('')
      } catch (e) {
        setFailure(pinFailureKey(e instanceof HubApiError ? e.code : undefined))
      }
    },
    [url],
  )
  useEffect(() => {
    if (workspaceId) void call('GET')
  }, [workspaceId, call])
  return {
    pins,
    failure,
    clearFailure: () => setFailure(''),
    pin: (pageId: string) => call('POST', { pageId }),
    unpin: (pageId: string) => call('DELETE', { pageId }),
    move: (pageId: string, index: number) => call('PATCH', { pageId, index }),
  }
}
