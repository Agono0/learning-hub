'use client'

/**
 * The workspace the billing sections act on. The panel above reads the same list, so the sections
 * and the panel always name the same workspace (unit C5).
 */
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'

export interface BillingWorkspace {
  workspaceId: string
  error: string | null
}

export function useBillingWorkspace(): BillingWorkspace {
  // The app already has one query cache (Providers mounts a QueryClient), so this goes through it
  // with a stable key rather than a second mechanism: every section on the page asks the same
  // question and the cache answers once. Fourteen sections used to mean fourteen GETs.
  const { data, error } = useQuery({
    queryKey: ['billing', 'workspaces'],
    queryFn: () => apiGet<{ workspaces?: { id: string }[] }>('/api/admin/workspaces'),
    staleTime: 60_000,
  })
  return {
    workspaceId: data?.workspaces?.[0]?.id ?? '',
    error: error === null ? null : ((error as Error).message ?? 'the workspace list could not be read'),
  }
}
