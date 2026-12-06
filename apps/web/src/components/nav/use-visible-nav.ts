'use client'

/**
 * The nav list as this viewer may see it.
 *
 * One entry, `/settings/admin`, opens a console that acts on a workspace it resolves through
 * `useConsoleWorkspace` -> `GET /api/workspaces`, which is owner-only. Rather than re-deriving a
 * role in the nav, this asks the console's own question through the same query key: no workspace
 * means the console would render refusals panel by panel, so the entry is not offered at all. The
 * shared key means the console page and the nav cost one request, not two.
 */
import { useMemo } from 'react'
import { navForViewer, type NavGroup } from '../nav'
import { useConsoleWorkspace } from '@/lib/console-workspace'

export function useVisibleNav(): NavGroup[] {
  const { workspaceId } = useConsoleWorkspace()
  return useMemo(() => navForViewer(workspaceId !== null), [workspaceId])
}
