/**
 * Adding questions from a pasted list (QIM-001/QIM-002, spec 14.120).
 *
 * The builder's fast lane: one question per line in, a preview of proposed
 * fields out. Nothing is created here. The preview is the product: the owner
 * confirms, and a paste that guessed wrong and committed would be a cleanup
 * chore dressed as a feature.
 *
 * The guessing is local string work and stays local (QIM-002): a form owner's
 * question list is their content, not a suggestion engine's training data, so
 * this module never calls out and the same paste behaves the same offline.
 *
 * The guesses are conservative on purpose. A question mark means short text, a
 * colon followed by a comma-separated list means a dropdown with those options,
 * and anything unclear means short text. Every proposal carries whether a guess
 * happened, so the preview can show it rather than hide it.
 */

/** A proposed field, before it exists. `type` is one of the builder's own field
 * types; the paste invents none (FFM-001's family). */
export interface PastedFieldProposal {
  /** The line's text, trimmed, as the field's label. */
  title: string
  type: 'text' | 'select'
  /** The options a dropdown proposal carries; empty for a text proposal. */
  options: string[]
  /** True when the type came from a guess rather than an obvious marker, so the
   * preview can say so. */
  guessed: boolean
  /** The line number in the pasted block, counting from 1, for the preview. */
  line: number
}

export interface PastedListResult {
  proposals: PastedFieldProposal[]
  /** Lines that were empty or punctuation only, and were dropped (rule 3). */
  dropped: number
  /** Proposals the form's field limit left out (rule 4). */
  overflow: number
  /** The line numbers that were dropped, so the count can be explained. */
  droppedLines: number[]
}

/** A line with no letter or digit is punctuation, decoration or a stray dash:
 * an empty field made of it would be litter. */
const hasSubstance = (line: string) => /[\p{L}\p{N}]/u.test(line)

/** "Question: red, green, blue" — a colon and at least two comma-separated
 * items. One item is not a list, and a colon is ordinary punctuation in a
 * question, so the bar is two items or more. */
const OPTION_LIST = /^(.*?)[:：]\s*(.+)$/u

function optionsOf(rest: string): string[] {
  return rest
    .split(/[,،]/u)
    .map((o) => o.trim())
    .filter((o) => o.length > 0)
}

/**
 * Turn a pasted block into proposals.
 *
 * `remaining` is how many fields the form may still take (FFM-009.1's limit).
 * A paste that would cross it proposes up to the limit and reports the rest as
 * overflow, because a partial silent success is how an owner loses half a
 * question list without noticing.
 */
export function proposeFieldsFromPaste(
  text: string,
  opts: { remaining?: number } = {},
): PastedListResult {
  const lines = (text ?? '').split(/\r?\n/)
  const proposals: PastedFieldProposal[] = []
  const droppedLines: number[] = []
  const remaining = Math.max(0, Math.trunc(opts.remaining ?? Number.MAX_SAFE_INTEGER))

  lines.forEach((raw, index) => {
    const lineNo = index + 1
    const line = raw.trim()
    if (!hasSubstance(line)) {
      // A trailing newline is how a paste ends, not a lost question; a blank or
      // punctuation-only line inside the block is counted, because a silent
      // drop reads as lost work (rule 3).
      const isTrailingBlank = line.length === 0 && index === lines.length - 1
      if (!isTrailingBlank) droppedLines.push(lineNo)
      return
    }
    const match = OPTION_LIST.exec(line)
    const list = match ? optionsOf(match[2]) : []
    const isDropdown = list.length >= 2
    proposals.push({
      title: (isDropdown ? (match?.[1] ?? line) : line).trim(),
      type: isDropdown ? 'select' : 'text',
      options: isDropdown ? list : [],
      // A dropdown came from an obvious marker; a text proposal is the default
      // and the preview says so.
      guessed: !isDropdown,
      line: lineNo,
    })
  })

  const kept = proposals.slice(0, remaining)
  return {
    proposals: kept,
    dropped: droppedLines.length,
    overflow: Math.max(0, proposals.length - kept.length),
    droppedLines,
  }
}

/** The sentence the preview shows about what the paste did, as counts the
 * caller puts into localized copy. */
export function pasteSummary(result: PastedListResult): {
  proposed: number
  dropped: number
  overflow: number
  guessed: number
} {
  return {
    proposed: result.proposals.length,
    dropped: result.dropped,
    overflow: result.overflow,
    guessed: result.proposals.filter((p) => p.guessed).length,
  }
}
