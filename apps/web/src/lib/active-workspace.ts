import { apiGet } from './transport'

/**
 * The workspace the reader is in, resolved the way the databases screen resolves it.
 *
 * The databases screen remembers the last workspace the reader picked under this key and falls
 * back to the first one the account can see; the automations and sites screens need the same
 * answer, and before this they had none, so both handed a literal `'local'` to panels that take a
 * real id. This is a plain function rather than a hook on purpose: its callers are pages that need
 * the id once, before they render anything that fetches.
 */
export const ACTIVE_WORKSPACE_KEY = 'databases-active-workspace'

export async function loadActiveWorkspaceId(): Promise<string> {
  const { workspaces } = await apiGet<{ workspaces: { id: string }[] }>('/api/workspaces')
  // A blocked profile throws SecurityError from getItem; the workspace list is still usable.
  let remembered: string | null = null
  try {
    remembered =
      typeof localStorage === 'undefined' ? null : localStorage.getItem(ACTIVE_WORKSPACE_KEY)
  } catch {
    remembered = null
  }
  return workspaces.find((w) => w.id === remembered)?.id ?? workspaces[0]?.id ?? ''
}
