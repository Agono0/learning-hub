/**
 * The ref a spec-honesty citation link points at: the commit the report measured, so a line
 * number still names the text that was checked after the spec file changes. Anything that is not
 * a sha (an unknown commit) falls back to main rather than building a dead link.
 */
export function citationRef(commit: string): string {
  return /^[0-9a-f]{7,40}$/i.test(commit) ? commit : 'main'
}
