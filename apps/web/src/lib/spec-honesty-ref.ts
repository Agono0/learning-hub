/**
 * The ref a spec-honesty citation link points at: the commit the report measured, so a line
 * number still names the text that was checked after the spec file changes. Anything that is not
 * a sha (an unknown commit) falls back to main rather than building a dead link.
 */
export function citationRef(commit: string): string {
  return /^[0-9a-f]{7,40}$/i.test(commit) ? commit : 'main'
}

const BLOB = 'https://github.com/Agono0/learning-hub/blob'

/** The folder a citation's `path` is relative to. Main no longer has it: removed in `97ddee9`. */
export const SPEC_TREE = 'docs/product-spec'

/** The record that replaced the folder, and where a link goes when the report names no commit. */
export const SPEC_RECORD = 'docs/spec-inventory.md'

/**
 * Where a citation row points. The artifact's paths are relative to `docs/product-spec`, so a row is
 * a place someone can go only at the commit the report measured: the folder's file exists there and
 * in no later tree. A report with no sha cannot build that link, and a link into the folder on main
 * is a 404, so it names the record instead.
 */
export function citationHref(commit: string, path: string, line: number): string {
  const ref = citationRef(commit)
  if (ref === 'main') return `${BLOB}/main/${SPEC_RECORD}`
  return `${BLOB}/${ref}/${SPEC_TREE}/${path}#L${line}`
}
