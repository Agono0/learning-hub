/**
 * The workspace the admin console acts on, in one place.
 *
 * The console's panels and the security policy panel both need it. When each asked for it under
 * its own query key, `/api/workspaces` was read twice on a single load of /settings/admin, because
 * react-query dedupes by key and two keys for one fact are two requests. One key, one hook, one
 * request.
 */
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'

export const WORKSPACES_KEY = ['admin-console', 'workspaces'] as const

export interface WorkspaceList {
  workspaces: { id: string }[]
}

/** The workspace every console panel acts on: the first one the viewer belongs to. */
export function useConsoleWorkspace() {
  const query = useQuery<WorkspaceList>({
    queryKey: WORKSPACES_KEY,
    queryFn: () => apiGet<WorkspaceList>('/api/workspaces'),
  })
  return { query, workspaceId: query.data?.workspaces[0]?.id ?? null }
}
