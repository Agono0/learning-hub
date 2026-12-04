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
 * The body as it is stored: unchanged, with nothing executed (rule 3).
 *
 * Named for what it answers, not for what the text says. This is an assertion about storage, not a
 * classifier: there is no test anywhere that decides whether a sentence "reads like an instruction",
 * and there must not be one. It exists so the boundary can state what happens to every body.
 */
export function storedMailBody(body: string): {
  stored: string
  executed: false
  effects: []
} {
  return { stored: body, executed: false, effects: [] }
}

/** Links as they are stored: plain text, never fetched (rule 4). An assertion, not a scan. */
export function plainMailLinks(body: string): { links: string[]; prefetched: 0; plain: true } {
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

/** What a captured mail may cause: nothing. The answer the UI shows before saving. */
export function mailStaysInert(): {
  automation: false
  prefetch: false
  scripts: false
  stored: true
} {
  return { automation: false, prefetch: false, scripts: false, stored: true }
}
