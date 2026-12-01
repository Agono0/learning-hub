/**
 * The display name others see (spec 09 COL-1111). A member may set a workspace display name of one
 * to forty characters; the account name is the default. Names need not be unique, because the
 * avatar color helps tell them apart, and a name passes the content safety filter before it is
 * stored. A change reaches the other members within five seconds.
 */
import { filterContentSafety } from '../online/index'

export const MAX_DISPLAY_NAME = 40
export const NAME_PROPAGATION_MS = 5_000

export type NameProblem = 'name.length' | 'name.unsafe'

/** What refuses a display name, or null when it may be stored. */
export function displayNameProblem(name: string): NameProblem | null {
  const trimmed = name.trim()
  if (trimmed.length < 1 || trimmed.length > MAX_DISPLAY_NAME) return 'name.length'
  if (!filterContentSafety(trimmed).isClean) return 'name.unsafe'
  return null
}

/** The name others see: the member's own choice, or the account name. */
export function displayNameOrDefault(input: {
  displayName: string | null
  accountName: string
}): string {
  const chosen = input.displayName?.trim() ?? ''
  return chosen.length > 0 ? chosen : input.accountName
}

/** Two members may carry the same name; the color and the member id tell them apart. */
export function namesNeedNotBeUnique(): true {
  return true
}
