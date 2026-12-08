/**
 * The hardcoded-plural rules: a string literal that builds user-visible copy out of a count and a
 * plural noun is copy the catalog never sees.
 *
 * Why this exists. A component that reads the catalog can still keep a hand-typed fallback beside a
 * translated string: `c('dash.action.review.title', `Review ${d.dueCount} cards`)`. The catalog
 * entry says "1 card" and the fallback says "1 cards", so the same panel reads correctly until the
 * key fails to resolve, and then it reads like a bug in the product's voice. Nothing caught that
 * class: `check-plural-forms` only reads catalog values, and `check-plural-calls` only reads the
 * arguments of a plural call. Neither looks at a literal that never becomes a call.
 *
 * The rule is deliberately narrow, because a check that fires on all copy is a check somebody
 * baselines into silence:
 *  - only a template literal, because that is how a count gets into a string in code;
 *  - the placeholder's expression must look like a count (`count`, `.length`, `total`, `found`, ...);
 *  - the word after it must look like an English plural noun, not a word that merely ends in `s`.
 *
 * What it does not catch, and does not try to: a sentence built from `+` concatenation, a count
 * formatted into a variable first, or a plural noun that is not adjacent to the placeholder.
 *
 * Kept free of the catalogs and of TypeScript so a plain `node --test` can import it.
 */

/** Expressions that read as a count. Deliberately a whitelist: a noun after `${name}` is not a count. */
const COUNT_EXPRESSION =
  /(?:count|length|size|total|qty|found|missing|dead|selected|remaining|amount|skipped|imported|matched|howmany|duecount|\bn\b|\bnum\b|\bleft\b|\bdue\b)/i

/** Words that end in `s` and are not plural nouns. */
const NOT_A_PLURAL = new Set([
  'this',
  'its',
  'yours',
  'ours',
  'hers',
  'theirs',
  'was',
  'has',
  'does',
  'goes',
  'yes',
  'plus',
  'vs',
  'as',
  'is',
  'us',
  'these',
  'those',
  'always',
  'sometimes',
  'settings',
  'status',
  'analysis',
  'access',
  'progress',
  'address',
  'business',
  'process',
  'canvas',
  'focus',
  'bias',
  'news',
  'series',
  'alias',
  'basis',
  'census',
  'campus',
  'bonus',
  'corpus',
  'across',
  'unless',
  'whereas',
  'towards',
  'afterwards',
  'perhaps',
  'less',
  'otherwise',
])

/** `${expr}` then at most a couple of words, then a noun that ends in `s`. */
const CANDIDATE = /\$\{([^{}]*)\}([^`$]{0,24}?)\b([A-Za-z][A-Za-z-]{2,}s)\b/g

/**
 * Every hardcoded plural in one file's source.
 *
 * `where` is `file:line`; `literal` is the template literal's text; `noun` is the plural noun the
 * count is attached to.
 */
export function findHardcodedPlurals(source, file) {
  const found = []
  for (const match of source.matchAll(CANDIDATE)) {
    const expression = match[1].trim()
    const noun = match[3]
    if (!COUNT_EXPRESSION.test(expression)) continue
    if (NOT_A_PLURAL.has(noun.toLowerCase())) continue
    if (noun.endsWith('ss')) continue
    const start = match.index ?? 0
    const lineStart = source.lastIndexOf('\n', start) + 1
    const lineEnd = source.indexOf('\n', match.index + match[0].length)
    const line = source.slice(lineStart, lineEnd === -1 ? source.length : lineEnd)
    // A log line is not user-visible copy, and a URL path is not a sentence.
    if (/\bconsole\.(?:log|warn|error|info|debug)\s*\(/.test(line)) continue
    if (/(?:href|src|url|path|route)\s*[:=]\s*`/.test(line)) continue
    if (/\/api\//.test(line)) continue
    // A separator or a clause between the count and the noun means the noun is not the count's:
    // "card 3 of 9 · grades run the standard pipeline" is not "9 grades".
    if (/[·:—–]|\bof\b/.test(match[2])) continue
    found.push({
      where: `${file}:${source.slice(0, start).split('\n').length}`,
      literal: match[0],
      noun,
    })
  }
  return found
}
