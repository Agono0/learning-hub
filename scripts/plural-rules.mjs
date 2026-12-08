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

/** Words ending in `s` that are not counted nouns, so a sentence with a copula is not a finding. */
const STOP_WORDS = new Set([
  'is',
  'was',
  'has',
  'does',
  'this',
  'these',
  'those',
  'its',
  'us',
  'as',
  'less',
  'plus',
  'yes',
  'always',
  'perhaps',
  'unless',
  'across',
  'towards',
  'ours',
  'yours',
  'hers',
  'whose',
  'his',
])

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

/**
 * True when the English value puts a plural noun straight after the argument: " every {recommended}
 * days" is a count whatever the argument is called. English marks the plural with a trailing `s`,
 * which is why the shape is read from the English source and the Arabic value only decides whether
 * the argument selects on itself.
 */
function besidePluralNoun(en, arg) {
  if (typeof en !== 'string') return false
  const re = new RegExp('\\{\\s*' + arg + '\\s*\\}([^{}]{0,32})', 'g')
  let m
  while ((m = re.exec(en))) {
    // A word that reads as a plural noun: two or more characters, ending in `s`. Function words
    // that end in s ("is", "was", "has", "this", "less") are not nouns and would make every sentence
    // with a copula a finding.
    const word = /^\s+([A-Za-z][A-Za-z'-]*s)(?:\s|[.,;:!?]|$)/.exec(m[1])
    if (word && !STOP_WORDS.has(word[1].toLowerCase())) return true
  }
  return false
}

/**
 * Findings for one value, before the allowlist and the baseline.
 *
 * The count is found by shape, not by the argument's name: a number argument beside a plural noun in
 * either language. The name list stays as the second signal, because a message with no English (an
 * Arabic-only key) has no noun to read.
 */
/**
 * A plural noun within a few words after a placeholder, not just the word beside it.
 *
 * `besidePluralNoun` reads only the token that follows the placeholder, which is why
 * "Showing the {shown} most-missed questions" is invisible to it: the word after `{shown}` is
 * `most-missed`, and the counted noun is two words further on. Hyphenated compounds are skipped
 * rather than read as nouns.
 */
function pluralNounAfter(en, arg, words = 4) {
  if (typeof en !== 'string') return null
  const re = new RegExp('\\{\\s*' + arg + '\\s*\\}', 'g')
  let m
  while ((m = re.exec(en))) {
    const after = en.slice(m.index + m[0].length, m.index + m[0].length + 80)
    // A counted noun agrees with the count inside its own clause. Reading past a comma, a full stop
    // or a colon finds the next clause's verb instead: "It {outcome}. A feature shows {feature}"
    // reported `shows` as a noun, and "{fsa}. Window controls overlay" reported `controls`. So the
    // window stops at the first boundary, and only a word in the same clause can be the noun.
    const clause = after.split(/[.,;:!?]/)[0]
    const tokens = clause
      .split(/[\s()]+/)
      .filter(Boolean)
      .slice(0, words)
    for (const token of tokens) {
      if (!/^[A-Za-z][A-Za-z'-]*$/.test(token)) break
      if (token.includes('-')) continue
      if (/s$/.test(token) && !STOP_WORDS.has(token.toLowerCase())) return token
    }
  }
  return null
}

/**
 * Whether a word follows a placeholder inside the same clause.
 *
 * The unclassified list used to count every Arabic value with a placeholder and no plural block,
 * so a value whose placeholders are followed by a full stop, a comma or nothing at all was counted
 * as an unclassified count. That list exists for the counts the noun rule cannot see; a value the
 * rule has already decided is not a count is not one of them. This is the same clause boundary the
 * rule respects, read on the Arabic side, where the rule reads English.
 */
export function placeholderBeforeWord(value) {
  if (typeof value !== 'string') return false
  const re = /\{[^{}]+\}/g
  let m
  while ((m = re.exec(value))) {
    const after = value.slice(m.index + m[0].length)
    const clause = after.split(/[.,;:!?\u060C\u061B\u061F\n]/)[0]
    if (/^\s*[\u0600-\u06FF]{2,}/.test(clause)) return true
  }
  return false
}

/**
 * Counts this rule can see the shape of but cannot classify.
 *
 * The rule finds a count by shape, and the shape it reads is one word wide. A value whose counted
 * noun sits further from its number is neither a finding nor a clean value: it is a value the rule
 * cannot judge. Reported as its own class with a recorded ceiling, never as an immediate failure,
 * because a gate that goes red for a class nobody has ruled on gets reverted, and then the class is
 * invisible again.
 */
export function unclassifiedFindings(catalog, en = {}) {
  const out = {}
  for (const [key, ar] of Object.entries(catalog)) {
    if (typeof ar !== 'string') continue
    const { args, blocks } = analyse(ar)
    const declared = new Set([...args, ...analyse(typeof en === 'string' ? en : '').args])
    for (const arg of declared) {
      const kind = blocks.get(arg)
      if (kind === 'plural' || kind === 'selectordinal') continue
      if (COUNT_ARGS.has(arg)) continue
      if (besidePluralNoun(en[key], arg)) continue
      const noun = pluralNounAfter(en[key], arg)
      if (noun) out[key] = `count-not-plural-unclassified: {${arg}} sits before "${noun}"`
    }
  }
  return out
}

export function scanValue(key, ar, en) {
  if (typeof ar !== 'string') return []
  const { args, blocks } = analyse(ar)
  // Every argument the English declares is checked too. An argument the Arabic value drops is
  // invisible to a scan of the Arabic alone - a key with two counts was half-checked, and the half
  // it missed looked green until the other one was fixed and the block scan found it by accident.
  const declared = new Set([...args, ...analyse(typeof en === 'string' ? en : '').args])
  const found = []
  for (const arg of declared) {
    const kind = blocks.get(arg)
    if (kind === 'plural' || kind === 'selectordinal') continue
    const byName = COUNT_ARGS.has(arg)
    const byShape = besidePluralNoun(en, arg)
    if (!byName && !byShape) continue
    // The wording is the baseline's key: keep it stable, or every baselined entry reads as a
    // regression the moment this rule is reworded.
    found.push({ key, arg, why: `count-not-plural: {${arg}} reads as a fixed form` })
  }
  return found
}

/** Every finding across one Arabic catalog, keyed by key. `en` supplies the shape. */
export function collectFindings(catalog, en = {}) {
  const out = {}
  for (const [key, ar] of Object.entries(catalog)) {
    for (const f of scanValue(key, ar, en[key])) out[f.key] = f.why
  }
  return out
}

/** The arguments a value selects on with a plural or selectordinal block. */
export function selectedArgs(value) {
  const out = new Set()
  if (typeof value !== 'string') return out
  for (const m of value.matchAll(/\{\s*([A-Za-z0-9_]+)\s*,\s*(?:plural|selectordinal)\s*,/g))
    out.add(m[1])
  return out
}

/**
 * A count the reference locale selects on must be selected on in every other locale too.
 *
 * Asymmetric on purpose. Measured both ways when this was written: 767 English keys select on a
 * count, 7 of them had an Arabic value with no plural block (the findings this reports), and 526
 * Arabic values select on a count where the English does not - "{n} min", "+{count} more",
 * "Starting in {n} seconds". Those are not defects: English legitimately uses one fixed form for an
 * abbreviation or a fragment where Arabic must inflect, so a symmetric rule would enforce English
 * grammar on Arabic and bury the seven real findings under 526 pieces of noise.
 *
 * No list of argument names, which is how the previous rule missed `{days}`: any name the reference
 * locale selects on is covered, so naming a variable something new cannot defeat it.
 */
export function localeParityFindings(reference, others) {
  const found = []
  for (const [key, ref] of Object.entries(reference)) {
    const refArgs = selectedArgs(ref)
    if (refArgs.size === 0) continue
    for (const [locale, values] of Object.entries(others)) {
      const value = values[key]
      if (typeof value !== 'string') continue
      const have = selectedArgs(value)
      for (const arg of refArgs) {
        if (have.has(arg)) continue
        found.push({
          key,
          arg,
          locale,
          why: `locale-parity: en selects on {${arg}} and ${locale} reads as a fixed form`,
        })
      }
    }
  }
  return found
}

/** How many values the rule actually looked at, so a run that scans nothing cannot pass quietly. */
export function scannedCount(catalog) {
  return Object.values(catalog).filter((v) => typeof v === 'string').length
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
/**
 * Baseline keys that no longer need an entry: the finding is gone, or the allowlist now covers the
 * key and the baseline entry is a second allowance for the same thing. `--update` drops both; the
 * check has to see the same two cases or the two paths disagree about what the baseline holds.
 */
export function fixedEntries(baseline, current, allowlist = {}) {
  return Object.keys(baseline)
    .filter((id) => !(id in current) || id in allowlist)
    .sort()
}

/**
 * Allowlist entries that suppress nothing in this tree.
 *
 * An entry is a claim that a flagged string is not a count. When the rule stops flagging that key -
 * the string was rewritten, the English was reworded, or the entry never matched anything - the claim
 * is about a string that was never flagged, and the file reads as coverage it does not have. A spent
 * *baseline* entry was always reported (`fixedEntries`); a spent *exemption* was invisible by
 * construction, because `fixedEntries` treats an allowlisted key as fixed.
 *
 * Reported, not enforced, and the numbers behind that decision are worth keeping. A replication of
 * this rule against the catalogs put the spent share at 729 of 1085 entries, and the same replication
 * reported 39 findings that are not allowlisted while main was green - so it over-fires somewhere
 * unproven. An estimate whose instrument is provably wrong about 39 things is not a list to delete
 * from, which is why this returns keys for a count and a warning rather than for a script.
 */
export function staleAllowlist(allowlist, current) {
  return Object.keys(allowlist)
    .filter((id) => !(id in current))
    .sort()
}

export function regressions(current, baseline, allowlist = {}) {
  return Object.entries(current)
    .filter(([id]) => !(id in allowlist))
    .filter(([id, why]) => baseline[id] !== why)
    .map(([id, why]) => ({ id, why, was: baseline[id] }))
}
