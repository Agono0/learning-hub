'use client'

/**
 * The workspace the billing sections act on. The panel above reads the same list, so the sections
 * and the panel always name the same workspace (unit C5).
 */
import { useEffect, useState } from 'react'
import { apiGet } from '@/lib/transport'

export interface BillingWorkspace {
  workspaceId: string
  error: string | null
}

export function useBillingWorkspace(): BillingWorkspace {
  const [workspaceId, setWorkspaceId] = useState('')
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    apiGet<{ workspaces?: { id: string }[] }>('/api/admin/workspaces')
      .then((body) => {
        if (alive) setWorkspaceId(body.workspaces?.[0]?.id ?? '')
      })
      .catch((err: Error) => {
        if (alive) setError(err.message)
      })
    return () => {
      alive = false
    }
  }, [])
  return { workspaceId, error }
}
