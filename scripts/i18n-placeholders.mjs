/**
 * ICU-aware placeholder extraction for the catalog parity guard (I18N-009,
 * FMT-007). Kept in its own module so the guard and its test read the same
 * code: a parity rule that no test can exercise is a rule that rots.
 *
 * A naive /\{(\w+)/ match also captures the first ASCII word inside a plural
 * branch message ("one {in # day}" -> "in"), which then differs from locales
 * whose branch text is non-ASCII. So blocks are parsed with brace nesting
 * instead: record the argument name of every {name} or
 * {name, plural|select, ...} block, and recurse only into plural/select
 * branch bodies so placeholders nested inside branches are still seen.
 *
 * The result is a SET of names, not every occurrence. A counted message
 * repeats its second argument once per branch, and locales do not have the
 * same branches: English has one/other, Arabic has zero/one/two/few/many/
 * other. Comparing occurrences therefore compares the branch counts, and a
 * message with any argument beyond the counted one could never be pluralised
 * in Arabic. What the guard is about is which arguments a message takes, so
 * that is what is compared.
 */

/** The set of argument names a message interpolates, sorted. */
export function placeholders(value) {
  const out = new Set()
  const balancedEnd = (s, open) => {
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
  const scan = (s) => {
    let i = 0
    while (i < s.length) {
      const open = s.indexOf('{', i)
      if (open === -1) return
      const close = balancedEnd(s, open)
      const inner = s.slice(open + 1, close)
      const m = /^(\w+)\s*(?:,\s*(plural|select)\s*,)?/.exec(inner)
      if (!m) {
        i = close + 1
        continue
      }
      out.add(m[1])
      if (m[2]) {
        // Branch messages: each selector is followed by a balanced {...} body.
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
  scan(value)
  return [...out].sort()
}

/** Argument names the two messages disagree about, as sets. */
export function placeholderDiff(left, right) {
  const a = placeholders(left)
  const b = placeholders(right)
  return {
    missingInRight: a.filter((name) => !b.includes(name)),
    onlyInRight: b.filter((name) => !a.includes(name)),
  }
}
