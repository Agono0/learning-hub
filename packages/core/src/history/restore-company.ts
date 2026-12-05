/**
 * HIS-021 rule 7: restoring a version while other people are on the page asks the owner to wait or
 * to tell them, and only then applies through the merge model (COL-010).
 *
 * Pure and runtime-neutral: it reads the collapsed presence list and says what the prompt should be.
 * The host owns the dialog, the notification and the restore itself.
 */
import type { Participant } from '../collab-presence/state'

export type RestoreChoice = 'wait' | 'notify'

export interface RestoreCompany {
  /** People other than the restorer who are on the page right now. */
  others: string[]
  /** The subset of `others` whose state is `editing`, so they hold work a restore would replace. */
  editors: string[]
  /** True when the restore has to ask before it applies. */
  needsPrompt: boolean
  /** What the prompt may offer. Empty when the restorer is alone on the page. */
  choices: RestoreChoice[]
}

/**
 * A person who is `offline` is on the page in the tab list but not in front of it, so they are left
 * out, the same way an expired tab is. The restorer is always left out: their own presence never
 * makes them wait for themselves.
 */
export function restoreCompany(
  participants: readonly Participant[],
  restorerId: string,
): RestoreCompany {
  const others = participants.filter((p) => p.userId !== restorerId && p.state !== 'offline')
  const editors = others.filter((p) => p.state === 'editing').map((p) => p.userId)
  const needsPrompt = others.length > 0
  return {
    others: others.map((p) => p.userId),
    editors,
    needsPrompt,
    choices: needsPrompt ? ['wait', 'notify'] : [],
  }
}
