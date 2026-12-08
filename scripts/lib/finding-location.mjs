/**
 * Whether a gate's output points at a finding in `file`.
 *
 * A finding names its file at the start of a line, or with a `:line` after it. A path that appears
 * only because a rule message names it is not a finding on that path: `check:arg-order` closes by
 * naming `scripts/arg-order-baseline.json` in its advice, and comparing that bare substring against
 * the landing's touched files blamed every landing that updated the baseline for a red it had
 * inherited. The baseline was frozen exactly when the gate told you to edit it. Keep this a location
 * comparison; simplifying it back to a substring brings that deadlock straight back.
 *
 * This makes a location the only shape that counts, so a gate that reports a finding on a file as
 * prose with no colon will be read as inherited. That is the contract every gate here has to keep:
 * print `path:line` or `path:`. A gate that breaks it is a gate bug with a named consequence, not a
 * silent escape for a landing.
 */
export function outputNamesFinding(output, file) {
  return output.split('\n').some((line) => {
    const text = line.trim()
    return text.startsWith(file) || text.includes(`${file}:`)
  })
}

/**
 * A path with a source extension, which is how every gate here names the thing it found. The line
 * number is optional: `path:12` and `path:` are both locations, and a gate that names neither is a
 * gate whose rows cannot be split (see `inheritRows`). Brackets are part of the segment alphabet so
 * a dynamic route such as `courses/[id]/slug/route.ts` is one path rather than two.
 */
const PATH_SOURCE =
  '(?:[\\w.@+\\[\\]-]+\\/)+[\\w.@+\\[\\]-]+\\.(?:ts|tsx|js|mjs|json|css|scss|md|yml|yaml)'
const LOCATION = new RegExp(`(?:^|[\\s(\`'"])${PATH_SOURCE}`)

/** `path:12` -> `path`, so a finding keeps its identity when lines move above it. */
const LINE_NUMBER = new RegExp(`(${PATH_SOURCE}):\\d+`, 'g')

/**
 * The finding rows in a gate's output: one per line that names a location, with the line number
 * dropped so the same finding on two trees has the same identity.
 *
 * A row is the unit the landing door inherits or refuses on. The line number is not part of it: a
 * landing that adds ten lines above a drift moves a finding from :12 to :22 without changing what it
 * says, and comparing numbers would read that as a new finding and refuse a landing for the base's
 * red. Everything else on the line is kept, because "same file, same sentence" is the claim being
 * made. A gate that prints no location at all yields no rows, and the door says so rather than
 * guessing at a row it cannot see.
 */
export function findingRows(output) {
  const rows = []
  for (const line of String(output ?? '').split('\n')) {
    const text = line.trim()
    if (!text || !LOCATION.test(text)) continue
    rows.push(text.replace(LINE_NUMBER, '$1').replace(/\s+/g, ' '))
  }
  return [...new Set(rows)]
}

/**
 * Split one gate's red into the rows the base is red for too, and the rows it is not.
 *
 * The base's exit code is not the question: a gate that is red on the base for row A is still red on
 * the base when a landing introduces row B, and comparing verdicts let B through behind A. A row the
 * base does not produce is this landing's, whatever the base's verdict was.
 */
export function inheritRows(landingOutput, baseOutput) {
  const base = new Set(findingRows(baseOutput))
  const landing = findingRows(landingOutput)
  return {
    inherited: landing.filter((row) => base.has(row)),
    introduced: landing.filter((row) => !base.has(row)),
  }
}
