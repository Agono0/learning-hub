/**
 * What the assistant may read when someone asks about their search results (spec 09 COL-433).
 *
 * The boundary is the asker's own result set, filtered to what they can open right now. Not the
 * workspace, not the index, and not "whatever the assistant could reach on their behalf": an
 * assistant that is more capable than the person asking is the one place where being generous with
 * context quietly leaks a page, because the answer comes back in the asker's words and nobody sees
 * the read that produced it.
 *
 * Three answers, and each one is a different sentence to the person:
 *   left the workspace   refused with the membership reason, not a generic failure. They are not
 *                        being told they lack a permission; they are being told they are not in
 *                        this workspace any more, which is a different thing to do about.
 *   nothing readable     a statement, and no answer. Guessing here would be worse than silence,
 *                        because the guess would be built from pages they cannot check.
 *   answered             the readable pages only, and the footer names them. The footer is not
 *                        decoration: it is the only way the person can check the boundary held.
 *
 * Pure: the caller supplies the result set with each page's readable flag, so the rule is testable
 * without an assistant, a database or a model.
 */
export interface SearchContextPage {
  pageId: string
  title: string
  /** The asker may open this page right now. A false page is never read. */
  readable: boolean
}

export interface SearchContextInput {
  /** The asker's question, kept for the caller's prompt; this module never sends it. */
  question: string
  /** The result set the asker is looking at, in the order it is shown. */
  pages: readonly SearchContextPage[]
  /** The asker is no longer a member of the workspace the set came from (rule 5). */
  membershipEnded: boolean
}

export type SearchContextOutcome =
  | { ok: false; reason: 'left-workspace'; messageKey: string; pageIds: [] }
  | { ok: false; reason: 'nothing-readable'; messageKey: string; pageIds: [] }
  | {
      ok: true
      /** The only pages the caller may put in front of the assistant, in the set's own order. */
      pageIds: string[]
      /** The footer: the pages the answer used, named for the person to check. */
      footerKey: string
      titles: string[]
    }

export function searchContextFor(input: SearchContextInput): SearchContextOutcome {
  if (input.membershipEnded) {
    return {
      ok: false,
      reason: 'left-workspace',
      messageKey: 'collab.search.ask.left-workspace',
      pageIds: [],
    }
  }

  // The set is the boundary; the readable flag is the only thing that opens a page inside it.
  const readable = input.pages.filter((page) => page.readable)
  if (readable.length === 0) {
    return {
      ok: false,
      reason: 'nothing-readable',
      messageKey: 'collab.search.ask.nothing-readable',
      pageIds: [],
    }
  }

  return {
    ok: true,
    pageIds: readable.map((page) => page.pageId),
    titles: readable.map((page) => page.title),
    footerKey: 'collab.search.ask.footer',
  }
}

/**
 * The footer line, with the pages named. Kept beside the outcome so a caller cannot show an answer
 * without the list of what it read: the footer is generated from the same array the answer was
 * given, never from the full result set.
 */
export function searchContextFooter(outcome: SearchContextOutcome): string | null {
  if (!outcome.ok) return null
  return outcome.titles.join(' · ')
}
