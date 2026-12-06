/**
 * The workspace the admin console acts on, in one place.
 *
 * The console's panels and the security policy panel both need it. When each asked for it under
 * its own query key, `/api/workspaces` was read twice on a single load of /settings/admin, because
 * react-query dedupes by key and two keys for one fact are two requests. One key, one hook, one
 * request.
 *
 * The hook used to answer with `workspaces[0]`, and that list has no order and no membership
 * filter, so the console acted on whichever row the store returned first and no panel said which
 * workspace it was. Accepting an agreement, importing members, dismissing a limit warning and
 * setting the workspace rules all ride on that id. The selection now starts from the workspace the
 * app already remembers (the key the databases screen writes), falls back to the first row, and is
 * shared by every panel through one store, so the picker and the panels cannot disagree.
 */
import { useSyncExternalStore } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ACTIVE_WORKSPACE_KEY } from '@/lib/active-workspace'
import { apiGet } from '@/lib/transport'

export const WORKSPACES_KEY = ['admin-console', 'workspaces'] as const
export const VIEWER_POWERS_KEY = ['access', 'viewer-powers'] as const

/**
 * The capabilities this person's seat holds in a workspace, from the one overview the routes answer
 * from (`/api/access/overview?workspaceId=` -> `detail.powers.held`, built by `powersFor` off the
 * same role table `requirePrincipal` checks). The nav and the admin console both read this, so a
 * destination and the screen behind it are gated on one answer rather than two copies of a rule.
 *
 * Null while unknown: an unanswered read is not a yes.
 */
export function useViewerPowers(workspaceId: string | null): string[] | null {
  const { data } = useQuery({
    queryKey: [...VIEWER_POWERS_KEY, workspaceId],
    enabled: workspaceId !== null,
    queryFn: () =>
      apiGet<{ detail?: { powers?: { held?: string[] } } | null }>('/api/access/overview', {
        workspaceId: workspaceId ?? undefined,
      }),
  })
  const held = data?.detail?.powers?.held
  return Array.isArray(held) ? held : null
}


export interface WorkspaceList {
  workspaces: { id: string; name?: string }[]
}

/* The selection lives outside React because six panels call this hook separately: state inside the
   hook would give each panel its own copy and the picker would move one of them. */
let chosen: string | null = null
const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function readChosen(): string | null {
  return chosen
}

function choose(id: string): void {
  chosen = id
  for (const listener of listeners) listener()
}

function rememberedWorkspaceId(): string | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(ACTIVE_WORKSPACE_KEY)
  } catch {
    return null
  }
}

/**
 * The workspace every console panel acts on, the list to choose from, and the chooser.
 *
 * `workspaceId` keeps its old meaning so no panel had to change: it is the id to fetch and write
 * with. It is null only when the list came back empty or could not be read, which is the state the
 * console's own no-workspace panel describes.
 */
export function useConsoleWorkspace() {
  const query = useQuery<WorkspaceList>({
    queryKey: WORKSPACES_KEY,
    queryFn: () => apiGet<WorkspaceList>('/api/workspaces'),
  })
  const selection = useSyncExternalStore(subscribe, readChosen, readChosen)
  const workspaces = query.data?.workspaces ?? []
  const candidate = selection ?? rememberedWorkspaceId()
  const workspaceId =
    (candidate !== null && workspaces.some((w) => w.id === candidate)
      ? candidate
      : workspaces[0]?.id) ?? null
  return { query, workspaceId, workspaces, select: choose }
}
