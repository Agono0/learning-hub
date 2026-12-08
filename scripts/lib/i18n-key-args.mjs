/**
 * What a `t()` call actually names.
 *
 * The surface-catalog generator builds a subset from the keys a surface's files call, and it can
 * only see the ones written as literals. A key chosen by a ternary, held in a variable, or built by
 * a template is invisible to it, so the subset drops it and the surface paints the raw dotted key -
 * in English as well as Arabic, because the fallback chain ends at the key. Two pieces live here so
 * the generator and the ratchet gate share one definition instead of two that drift:
 *
 *   templateKeyStem   the namespace a template literal paints from (the generator's half)
 *   staticKeyValues   the keys a non-literal argument still names statically: a ternary with literal
 *                     branches, or a read into a file-local map whose values are all string literals
 *   findStaticKeyCalls   the calls staticKeyValues can resolve, for the generator to collect
 *   findDynamicKeyCalls  every t() call whose first argument is not a string literal AND does not
 *                     resolve statically (the gate's)
 *
 * A resolved call is not a gap. `t(kind === 'a' ? 'x.a' : 'x.b')` and `t(LABELS[kind])` over a
 * literal map name keys that are in the file, so the generator can collect them and the ratchet
 * should not count them. 76 call sites in the tree were counted as invisible while their keys sat
 * three lines above them.
 */

/**
 * What a template literal passed to `t()` names, or null when it names no namespace.
 *
 * `studios.repr.tier.${x}` names the `studios.repr.tier.` namespace. The stem always ends at a dot,
 * so a prefix can never swallow a neighbouring namespace: `studios.repr.tier.` does not match
 * `studios.repr.tiered.`, which is what a bare `startsWith` on the head would do if the head had no
 * trailing dot. A template with no substitution is just a literal key.
 */
export function templateKeyStem(body) {
  const cut = body.indexOf('${')
  if (cut === -1) return body === '' ? null : { kind: 'key', value: body }
  const head = body.slice(0, cut)
  const dot = head.lastIndexOf('.')
  if (dot < 0) return null
  return { kind: 'prefix', value: head.slice(0, dot + 1) }
}

/** Callees that resolve a catalog key: `t('x')`, `t.t('x')`, `translator.t('x')`, `tr('x')`. */
const CALL = /(?<![\w$])(t\.t|translator\.t|tr|t)\(/g

/**
 * The source with comments blanked out, plus a mask of the characters that sit inside a string
 * literal. A `t(` in a comment is not a call, and neither is one inside a string - the mask is what
 * tells the scanner that, since the string bodies have to survive for a template argument to be
 * read as a template.
 */
function scrub(source) {
  let out = ''
  let i = 0
  const n = source.length
  const inString = new Uint8Array(n)
  let state = null
  while (i < n) {
    const c = source[i]
    const next = i + 1 < n ? source[i + 1] : ''
    if (state === null) {
      if (c === '/' && next === '/') {
        state = 'line'
        out += '  '
        i += 2
        continue
      }
      if (c === '/' && next === '*') {
        state = 'block'
        i += 2
        out += '  '
        continue
      }
      if (c === "'" || c === '"' || c === '`') {
        state = c
        inString[i] = 1
      }
      out += c
      i += 1
      continue
    }
    if (state === 'line') {
      if (c === '\n') {
        state = null
        out += c
      } else {
        // Blanked, not removed: the mask below is indexed by source position, so the text has to
        // keep its length or every mask lookup after a comment points at the wrong character.
        out += ' '
      }
      i += 1
      continue
    }
    if (state === 'block') {
      if (c === '*' && next === '/') {
        state = null
        i += 2
        continue
      }
      out += c === '\n' ? '\n' : ' '
      i += 1
      continue
    }
    if (c === '\\') {
      inString[i] = 1
      inString[i + 1] = 1
      out += c + next
      i += 2
      continue
    }
    inString[i] = 1
    if (c === state) state = null
    out += c
    i += 1
  }
  return { text: out, inString }
}

/** The source with comments blanked out; string bodies stay, so a template argument reads as one. */
export function stripComments(source) {
  return scrub(source).text
}

/** The text of the argument starting at `start` (just after the open paren) and where the call ends. */
function argumentAt(source, start) {
  let depth = 1
  let i = start
  let state = null
  const n = source.length
  while (i < n) {
    const c = source[i]
    if (state === null) {
      if (c === "'" || c === '"' || c === '`') state = c
      else if (c === '(' || c === '[' || c === '{') depth += 1
      else if (c === ')' || c === ']' || c === '}') {
        depth -= 1
        if (depth === 0) return { text: source.slice(start, i), end: i }
      }
    } else if (c === '\\') {
      i += 2
      continue
    } else if (c === state) state = null
    i += 1
  }
  return null
}

/** The shape of a non-literal argument, for the gate's report: template, ternary, or a value. */
function shapeOf(argument) {
  const first = argument.split('\n')[0]
  if (argument.startsWith('`')) return 'template'
  if (first.includes('?') || argument.includes('??')) return 'ternary'
  if (/^[A-Za-z_$][\w$]*\s*$/.test(first.trim())) return 'variable'
  return 'expression'
}

/**
 * The arguments of a call, split at its own top-level commas.
 *
 * The text `argumentAt` returns runs to the closing paren, so it carries every argument: `'a.key',
 * { count: 2 }`. Only the first one names a key, and a comma inside a nested object, array or string
 * is not a separator, which is why this walks the text instead of splitting it.
 */
function splitArguments(argument) {
  const parts = []
  let depth = 0
  let state = null
  let start = 0
  for (let i = 0; i < argument.length; i += 1) {
    const c = argument[i]
    if (state !== null) {
      if (c === '\\') i += 1
      else if (c === state) state = null
      continue
    }
    if (c === "'" || c === '"' || c === '`') state = c
    else if (c === '(' || c === '[' || c === '{') depth += 1
    else if (c === ')' || c === ']' || c === '}') depth -= 1
    else if (c === ',' && depth === 0) {
      parts.push(argument.slice(start, i).trim())
      start = i + 1
    }
  }
  const last = argument.slice(start).trim()
  if (last !== '') parts.push(last)
  return parts
}

/**
 * True when the first argument is one string literal and nothing else.
 *
 * `t('publish.open')` is a literal; `t('publish.' + state)` is not, and it used to be treated as one
 * because the test was `startsWith("'")`. That is the class this ratchet exists for - the generator
 * sees a literal and nothing else - so a concatenation has to count, however it starts.
 */
function isStringLiteral(argument) {
  const quote = argument[0]
  if (quote !== "'" && quote !== '"') return false
  let i = 1
  while (i < argument.length) {
    if (argument[i] === '\\') {
      i += 2
      continue
    }
    if (argument[i] === quote) break
    i += 1
  }
  if (i >= argument.length) return false
  return argument.slice(i + 1).trim() === ''
}

/**
 * True when a call is the whole body of an arrow that forwards its own parameters.
 *
 * `t={(key, params) => translator.t(key, params)}` names no key. The adapter hands a child the
 * translator and the child's own literal is what reaches the catalog, so counting the adapter
 * measures the prop, not the backlog: 43 of PageWorkspace's 43 were this one line, and 47 exist in
 * the tree.
 *
 * Narrow on purpose. The body must be this call and nothing after it, and the call must take the
 * arrow's own parameters in order with no transformation. Anything that computes, concatenates,
 * branches or wraps a parameter is still counted, because the value of this check is that it cannot
 * be talked out of a real dynamic key. A parameter list carrying a generic is not read at all, since
 * splitting it on commas would guess wrong.
 */
function isParameterForward(text, callStart, callEnd, args) {
  const head = /\(([^()]*)\)\s*=>\s*$/.exec(text.slice(Math.max(0, callStart - 240), callStart))
  if (!head) return false
  if (head[1].includes('<')) return false
  const names = head[1]
    .split(',')
    .map((param) => param.split(':')[0].split('=')[0].trim())
    .filter(Boolean)
  if (names.length === 0 || args.length === 0 || args.length > names.length) return false
  if (!args.every((arg, index) => arg === names[index])) return false
  const rest = text.slice(callEnd + 1)
  return /^\s*[),;}\]]/.test(rest) || /^\s*$/.test(rest)
}

/**
 * Every `t()`-family call in `source` whose first argument is not a string literal. Comments are
 * skipped; a call inside a string is not a call. Returns the argument text and a shape label, which
 * is what a reviewer needs to see the size of a file's share of the backlog.
 */
export function findDynamicKeyCalls(source) {
  const { text, inString } = scrub(source)
  const found = []
  CALL.lastIndex = 0
  let match
  while ((match = CALL.exec(text)) !== null) {
    if (inString[match.index] === 1) continue
    const arg = argumentAt(text, match.index + match[0].length)
    if (!arg) continue
    const value = arg.text.trim()
    if (value === '') continue
    const args = splitArguments(value)
    if (isStringLiteral(args[0] ?? '')) continue
    // A call the generator can resolve is not part of the population it cannot see.
    if (staticKeyValues(args[0] ?? '', text) !== null) {
      CALL.lastIndex = arg.end
      continue
    }
    if (isParameterForward(text, match.index, arg.end, args)) {
      CALL.lastIndex = arg.end
      continue
    }
    found.push({ callee: match[1], argument: value, shape: shapeOf(value) })
    CALL.lastIndex = arg.end
  }
  return found
}

/**
 * The text with a wrapping pair of parentheses removed, repeatedly.
 *
 * `a ? (b ? 'x' : 'y') : 'z'` puts the inner ternary in parentheses, and the branches are compared
 * as text. Without this the inner branch starts with a paren and resolves to nothing, which would
 * make a nested ternary look like a half-visible one.
 */
function unparenthesised(text) {
  let out = text
  for (;;) {
    if (!out.startsWith('(') || !out.endsWith(')')) return out
    let depth = 0
    let state = null
    let wraps = true
    for (let i = 0; i < out.length; i += 1) {
      const c = out[i]
      if (state !== null) {
        if (c === '\\') i += 1
        else if (c === state) state = null
        continue
      }
      if (c === "'" || c === '"' || c === '`') state = c
      else if (c === '(') depth += 1
      else if (c === ')') {
        depth -= 1
        if (depth === 0 && i !== out.length - 1) {
          wraps = false
          break
        }
      }
    }
    if (!wraps) return out
    out = out.slice(1, -1).trim()
  }
}

/** The two sides of a `cond ? a : b` argument, or null when the argument is not one. */
function ternaryBranches(argument) {
  let depth = 0
  let state = null
  let question = -1
  let nested = 0
  for (let i = 0; i < argument.length; i += 1) {
    const c = argument[i]
    if (state !== null) {
      if (c === '\\') i += 1
      else if (c === state) state = null
      continue
    }
    if (c === "'" || c === '"' || c === '`') state = c
    else if (c === '(' || c === '[' || c === '{') depth += 1
    else if (c === ')' || c === ']' || c === '}') depth -= 1
    else if (depth === 0 && c === '?') {
      // `??` and `?.` are not the ternary's question mark.
      const next = argument[i + 1]
      if (next === '?' || next === '.') {
        i += 1
        continue
      }
      if (question === -1) question = i
      else nested += 1
    } else if (depth === 0 && c === ':' && question !== -1) {
      if (nested === 0) {
        return [argument.slice(question + 1, i).trim(), argument.slice(i + 1).trim()]
      }
      nested -= 1
    }
  }
  return null
}

/**
 * The values of a `const NAME = { ... }` in the same file, or null when NAME is not one or when any
 * value is not a string literal.
 *
 * A map is only read when the call site reads it, so a map of message ids, routes or flags is
 * harmless: the generator checks every value against the lane catalogs before it adds anything, and
 * the ratchet only stops counting calls whose argument this function resolves. The strictness here is
 * about honesty rather than safety - a map with one computed value is not a map of literals, and
 * saying it is would hide the calls that really are invisible.
 */
function mapValues(source, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const declared = new RegExp(
    '\\bconst\\s+' + escaped + '\\s*(?::[^=]*)?=\\s*\\{([\\s\\S]*?)\\}\\s*(?:as const)?',
  )
  const match = declared.exec(source)
  if (!match) return null
  const body = match[1]
  const pair = /(?:'[^']*'|"[^"]*"|[A-Za-z_$][\w$]*)\s*:\s*(?:'([^'\\]*)'|"([^"\\]*)")/g
  const values = []
  let m
  while ((m = pair.exec(body)) !== null) values.push(m[1] ?? m[2])
  if (values.length === 0) return null
  const entries = body
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry !== '')
  if (entries.length !== values.length) return null
  return values
}

/**
 * The keys an argument names without being a bare string literal, or null when it names none.
 *
 * Two shapes, both readable from the file alone: a ternary whose every branch is a literal (or
 * another such ternary), and an index or dotted read into a file-local map of string literals. A
 * template is not here on purpose - it names a namespace, and `templateKeyStem` already reads it.
 */
export function staticKeyValues(argument, source) {
  const text = unparenthesised(argument.trim())
  if (text === '') return null
  if (isStringLiteral(text)) return [text.slice(1, -1)]
  const branches = ternaryBranches(text)
  if (branches) {
    const whenTrue = staticKeyValues(branches[0], source)
    const whenFalse = staticKeyValues(branches[1], source)
    if (!whenTrue || !whenFalse) return null
    return [...new Set([...whenTrue, ...whenFalse])]
  }
  const read = /^([A-Za-z_$][\w$]*)\s*(?:\[[^\]]*\]|\.[A-Za-z_$][\w$]*)$/.exec(text)
  if (read) return mapValues(source, read[1])
  return null
}

/**
 * Every `t()`-family call whose first argument resolves statically, with the keys it names.
 *
 * The generator collects these the same way it collects a literal call, because that is what they
 * are: the key is in the file, just not at the call. Comments are skipped and a call inside a string
 * is not a call, the same rules the ratchet uses.
 */
export function findStaticKeyCalls(source) {
  const { text, inString } = scrub(source)
  const found = []
  CALL.lastIndex = 0
  let match
  while ((match = CALL.exec(text)) !== null) {
    if (inString[match.index] === 1) continue
    const arg = argumentAt(text, match.index + match[0].length)
    if (!arg) continue
    const args = splitArguments(arg.text.trim())
    const first = args[0] ?? ''
    if (first === '' || isStringLiteral(first)) {
      CALL.lastIndex = arg.end
      continue
    }
    const keys = staticKeyValues(first, text)
    if (keys) found.push({ callee: match[1], argument: first, keys })
    CALL.lastIndex = arg.end
  }
  return found
}
