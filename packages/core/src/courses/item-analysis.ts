/**
 * Question-level analysis of a course exam, from the attempts that were graded (spec LMS-052), as far
 * as the stored data goes.
 *
 * An attempt keeps one score per question in the order shown, plus the bank and version it was graded
 * against, and that is what this reads: attempts per item and the share that did not earn full marks.
 * It does not give a count per option, because the attempt keeps scores and not the answers chosen, so
 * no option breakdown and no distractor flag is claimed here.
 *
 * Only attempts graded against the bank version the course pins now are counted. Attempts from an
 * earlier version are counted separately and never mixed in, since the item's wording may have moved
 * since. An attempt from a course with no bank has no stable item key at all, so it is reported as
 * unattributed rather than guessed at by position.
 *
 * Pure: the caller reads the attempts and the pinned items.
 */

export interface ItemTally {
  itemId: string
  attempts: number
  /** Attempts that did not earn full marks. A partly correct answer counts here. */
  wrong: number
}

export interface AttemptResults {
  /** One score per question in the order shown, each from 0 to 1. */
  results: readonly number[]
  bankId: number | null
  bankVersion: number | null
}

export interface ItemAnalysis {
  /** One tally per pinned item, in exam order, including the items nobody has answered yet. */
  items: ItemTally[]
  /** Attempts counted against the pinned version. */
  counted: number
  /** Attempts graded against another version of the same bank. */
  otherVersion: number
  /** Attempts from a course with no bank, so no item key can be attributed. */
  unattributed: number
}

export function itemAnalysis(input: {
  /** The pinned bank's items, in the order the exam shows them. */
  items: readonly { key: string }[]
  attempts: readonly AttemptResults[]
  bankId: number
  bankVersion: number
}): ItemAnalysis {
  const tallies = new Map<string, ItemTally>(
    input.items.map((item) => [item.key, { itemId: item.key, attempts: 0, wrong: 0 }]),
  )
  let counted = 0
  let otherVersion = 0
  let unattributed = 0
  for (const attempt of input.attempts) {
    if (attempt.bankId === null || attempt.bankVersion === null) {
      unattributed += 1
      continue
    }
    if (attempt.bankId !== input.bankId || attempt.bankVersion !== input.bankVersion) {
      otherVersion += 1
      continue
    }
    counted += 1
    attempt.results.forEach((score, index) => {
      // A result with no item behind it is a question the exam no longer has; it moves no tally.
      const item = input.items[index]
      if (!item) return
      const tally = tallies.get(item.key)!
      tally.attempts += 1
      if (!(score >= 1)) tally.wrong += 1
    })
  }
  return { items: [...tallies.values()], counted, otherVersion, unattributed }
}
