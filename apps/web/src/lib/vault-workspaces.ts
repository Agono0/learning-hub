'use client'

/**
 * The one place the browser resolves a vault's name.
 *
 * The health screen picks a vault and the erase screen lists what it destroyed; when each resolved
 * the name itself they could disagree about what a vault is called, which on a destructive screen is
 * the difference between a history and a guess. The rule is `resolveVaultName` in core; this hook
 * fetches the list once per page load and hands both screens the same answer.
 */
import { useEffect, useState } from 'react'
import { resolveVaultName, type NamedWorkspace } from '@learning-hub/core/private-vault/vault-name'
import { apiGet } from '@/lib/transport'

let cache: NamedWorkspace[] | null = null

export interface VaultNames {
  workspaces: NamedWorkspace[] | null
  nameFor(workspaceId: string | null | undefined): string | null
}

export function useVaultWorkspaces(): VaultNames {
  const [workspaces, setWorkspaces] = useState<NamedWorkspace[] | null>(cache)

  useEffect(() => {
    if (cache) return
    let alive = true
    apiGet<{ workspaces?: NamedWorkspace[] }>('/api/workspaces')
      .then((body) => {
        cache = body.workspaces ?? []
        if (alive) setWorkspaces(cache)
      })
      .catch(() => {
        cache = []
        if (alive) setWorkspaces([])
      })
    return () => {
      alive = false
    }
  }, [])

  return { workspaces, nameFor: (workspaceId) => resolveVaultName(workspaces ?? [], workspaceId) }
}
