/**
 * Rules for the Arabic count-message ratchet, kept free of the catalogs so a
 * `node --test` run can import them without a TypeScript loader.
 * scripts/check-plural-forms.mjs applies them to the catalog; that file says
 * what the rule is for.
 */

/**
 * Argument names that carry a number a reader counts. `minutes`, `hidden` and
 * the like are numbers too, but a message that counts them is usually counting
 * something else, and naming them here would report every duration string.
 */
export const COUNT_ARGS = new Set(['count', 'n', 'total', 'num'])

/** Index of the brace that closes the block opened at `open`. */
function balancedEnd(s, open) {
  let depth = 0
  for (let i = open; i < s.length; i++) {
    if (s[i] === '{') depth++
    else if (s[i] === '}') {
      depth--
      if (depth === 0) return i
    }
  }
  return s.length
}

/**
 * Argument names of an MF1 template, and the block kind each one selects on.
 * Branch bodies are scanned too, so a count nested inside another block is
 * still seen as an argument of its own.
 */
export function analyse(message) {
  const args = new Set()
  const blocks = new Map()
  const scan = (s) => {
    let i = 0
    while (i < s.length) {
      const open = s.indexOf('{', i)
      if (open === -1) return
      const close = balancedEnd(s, open)
      const inner = s.slice(open + 1, close)
      const m = /^(\w+)\s*(?:,\s*(plural|select|selectordinal)\s*,)?/.exec(inner)
      if (!m) {
        i = close + 1
        continue
      }
      args.add(m[1])
      if (m[2]) {
        blocks.set(m[1], m[2])
        const body = inner.slice(m[0].length)
        let k = 0
        while (k < body.length) {
          const b = body.indexOf('{', k)
          if (b === -1) break
          const e = balancedEnd(body, b)
          scan(body.slice(b + 1, e))
          k = e + 1
        }
      }
      i = close + 1
    }
  }
  scan(message)
  return { args: [...args], blocks }
}

/** Findings for one Arabic value, before the allowlist and the baseline. */
export function scanValue(key, ar) {
  if (typeof ar !== 'string') return []
  const { args, blocks } = analyse(ar)
  const found = []
  for (const arg of args) {
    if (!COUNT_ARGS.has(arg)) continue
    const kind = blocks.get(arg)
    if (kind === 'plural' || kind === 'selectordinal') continue
    found.push({ key, arg, why: `count-not-plural: {${arg}} reads as a fixed form` })
  }
  return found
}

/** Every finding across one Arabic catalog, keyed by key. */
export function collectFindings(catalog) {
  const out = {}
  for (const [key, ar] of Object.entries(catalog)) {
    for (const f of scanValue(key, ar)) out[f.key] = f.why
  }
  return out
}

/** How many keys select on a plural, and how many plural blocks those keys carry. */
export function pluralisedCounts(catalog) {
  let keys = 0
  let blocks = 0
  for (const ar of Object.values(catalog)) {
    if (typeof ar !== 'string') continue
    const analysis = analyse(ar)
    let n = 0
    for (const kind of analysis.blocks.values())
      if (kind === 'plural' || kind === 'selectordinal') n++
    if (n) keys++
    blocks += n
  }
  return { keys, blocks }
}

/** Plural blocks in the catalog. Kept because the baseline-writing line reports blocks. */
export function pluralisedCount(catalog) {
  return pluralisedCounts(catalog).blocks
}

/** Findings that are neither allowlisted nor baselined, or whose reason changed. */
export function regressions(current, baseline, allowlist = {}) {
  return Object.entries(current)
    .filter(([id]) => !(id in allowlist))
    .filter(([id, why]) => baseline[id] !== why)
    .map(([id, why]) => ({ id, why, was: baseline[id] }))
}
