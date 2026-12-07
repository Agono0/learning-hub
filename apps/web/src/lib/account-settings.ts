'use client'

/**
 * The account settings the shell reads on every page, and what a member session's refusal means.
 *
 * `/api/settings` is one install-wide row holding the owner's settings (the AI key among them),
 * so it asks for `settings.read` and stays owner-only. A member session carries no capabilities of
 * its own - the resolver gives the owner everything and everyone else nothing, on purpose - so the
 * route answers 403 `capability_missing` for a member. That 403 is the signal rather than a
 * failure: it says "this session has no account settings", which is exactly true, and both callers
 * already fall back to the defaults they use when the row is empty (the palette's own mode in
 * `ThemeSync`, the stored or default collapsed groups in the shell).
 *
 * Read here so the answer is asked for once and cached: both components share `queryKeys.settings`,
 * so the member's 403 is one request per load, not one per component, and the cache holds the
 * answer for a reload or a second tab the same way. Nothing is retried: a 403 will not change.
 */
import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query-keys'
import { HubApiError, apiGet } from '@/lib/transport'

/** The settings fields the shell reads. The row carries more; only these are named here. */
interface AccountSettings {
  theme?: string
  hapticsEnabled?: boolean
  sidebarCollapsedGroups?: string[] | null
}

/**
 * A member session's answer: `null` means the session has no account settings and the caller should
 * use its defaults. An owner gets `{ settings }`, whose fields may still be absent.
 */
type AccountSettingsAnswer = { settings?: AccountSettings } | null

/** True when an error is the member refusal rather than a real failure to read the row. */
function isMemberRefusal(err: unknown): boolean {
  return err instanceof HubApiError && err.status === 403 && err.code === 'capability_missing'
}

/** The query both shell components read `/api/settings` through. */
function accountSettingsQuery() {
  return {
    queryKey: queryKeys.settings,
    queryFn: async (): Promise<AccountSettingsAnswer> => {
      try {
        return await apiGet<{ settings?: AccountSettings }>('/api/settings')
      } catch (err) {
        if (isMemberRefusal(err)) return null
        throw err
      }
    },
    // The member answer is final, and so is any other 403; a retry would only delay the defaults.
    retry: false,
    staleTime: 30_000,
  } as const
}

/** `true` once the answer says this is a member session (not while it is still loading). */
export function isMemberSession(answer: AccountSettingsAnswer | undefined): boolean {
  return answer === null
}

/** The shell's read of the account settings, through {@link accountSettingsQuery}. */
export function useAccountSettings() {
  return useQuery<AccountSettingsAnswer>(accountSettingsQuery())
}
