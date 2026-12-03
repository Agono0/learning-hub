'use client'

/**
 * The workspace the billing sections act on. The panel above reads the same list, so the sections
 * and the panel always name the same workspace (unit C5).
 */
import { useEffect, useState } from 'react'
import { readBillingWorkspace } from '@/lib/billing-workspace-read'

export interface BillingWorkspace {
  workspaceId: string
  error: string | null
}

export function useBillingWorkspace(): BillingWorkspace {
  const [workspaceId, setWorkspaceId] = useState('')
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    // One shared read for the whole page: fourteen sections asking the same question is fourteen GETs.
    readBillingWorkspace().then((read) => {
      if (!alive) return
      setWorkspaceId(read.workspaceId)
      setError(read.error)
    })
    return () => {
      alive = false
    }
  }, [])
  return { workspaceId, error }
}
