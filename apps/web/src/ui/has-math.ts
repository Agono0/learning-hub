/**
 * Does this text contain anything a math renderer would typeset?
 *
 * The test errs toward loading. Any `$`, any `\(` or `\[`, or a ```math fence
 * returns true; there is deliberately no currency heuristic, because a false
 * positive costs one lazily loaded chunk of KaTeX while a false negative leaves
 * raw delimiters on the page as the final state.
 */
const SIGNALS = [/\$/, /\\\(/, /\\\[/]

export function hasMath(text: string): boolean {
  return SIGNALS.some((pattern) => pattern.test(text)) || text.includes('```math')
}
