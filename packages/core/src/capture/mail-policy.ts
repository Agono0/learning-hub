/**
 * Mail is untrusted and never drives automation on its own (spec 17.04, EML-005).
 *
 * This is the entry that decides what a mail body may cause. Nothing in a captured mail runs, links
 * are stored and not prefetched, and a sentence in the body that reads like an instruction is text
 * like any other. A rule that names mail has to be made by the person, and the editor says so.
 */

/** No automation from mail unless the person made a rule (rule 1). */
export function automationFromMailDefault(): { automation: false } {
  return { automation: false }
}

/**
 * Whether a trigger event is a mail event, which is what makes a rule a rule that reads mail.
 * Kept here beside `mailRule` so the vocabulary of "names mail" is one function, not a string
 * check copied into the automation model.
 */
export function namesMailEvent(event: string): boolean {
  return event.startsWith('capture.mail.')
}

/** A rule that names mail can only be created by the person, with a warning on save (rule 2). */
export function mailRule(
  source: 'person' | 'imported' | 'template',
  namesMail: boolean,
): { allowed: boolean; warning: string | null; reason: string | null } {
  if (!namesMail) return { allowed: true, warning: null, reason: null }
  if (source !== 'person') {
    return { allowed: false, warning: null, reason: 'capture.mail.ruleNeedsPerson' }
  }
  return { allowed: true, warning: 'capture.mail.ruleWarning', reason: null }
}

/**
 * A body that reads like an instruction is stored as text and has no effect (rule 3). This function
 * exists to make that explicit at the boundary: it returns the body unchanged and says nothing ran.
 */
export function instructionLikeText(body: string): {
  stored: string
  executed: false
  effects: []
} {
  return { stored: body, executed: false, effects: [] }
}

/** Links in a mail body are stored as plain links and never prefetched (rule 4). */
export function mailLinks(body: string): { links: string[]; prefetched: 0; plain: true } {
  const links = Array.from(body.matchAll(/https?:\/\/[^\s<>"')]+/gi)).map((match) => match[0])
  return { links, prefetched: 0, plain: true }
}

/** An allow-listed sender still does not trigger automation unless the rule names that sender (rule 5). */
export function allowListedAutomation(
  sender: string,
  allow: string[],
  ruleNamesSender: boolean,
): {
  runs: boolean
} {
  if (!allow.includes(sender)) return { runs: false }
  return { runs: ruleNamesSender }
}

/** What a captured mail may cause, in one answer the UI can show before saving. */
export function mailSideEffects(): {
  automation: false
  prefetch: false
  scripts: false
  stored: true
} {
  return { automation: false, prefetch: false, scripts: false, stored: true }
}
