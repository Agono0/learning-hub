/**
 * The plural-argument rules, kept free of the catalogs so a plain node test can import them:
 * scripts/check-plural-args.mjs loads the catalogs with tsx and calls in here.
 */

/** A value that cannot be a plural selector: a string, or a formatter that returns one. */
const NOT_A_NUMBER =
  /^(?:String\s*\(|'|"|`|(?:formatAppNumber|formatAppCompact|formatAppCompactLong|formatNumber|formatCompact|formatCompactLong)\s*\()|\.(?:toLocaleString|toFixed|format)\s*\(/

/** Translator names that take a key and an argument object. */
const CALL = /\b(?:t|tr|tShared|translate)\(/g

/** key -> the argument names its message selects on, across both locales. */
export function pluralArguments(catalogs) {
  const args = new Map()
  for (const catalog of catalogs) {
    for (const [key, message] of Object.entries(catalog)) {
      if (typeof message !== 'string') continue
      for (const m of message.matchAll(/\{(\w+),\s*plural,/g)) {
        args.set(key, new Set([...(args.get(key) ?? []), m[1]]))
      }
    }
  }
  return args
}

/** The text from `start` to the end of the expression there: a top-level `,`, `;`, `)`, `}` or a newline. */
function expressionAt(text, start) {
  let depth = 0
  let quote = ''
  for (let i = start; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === '\\') i++
      else if (c === quote) quote = ''
      continue
    }
    if (c === "'" || c === '"' || c === '`') quote = c
    else if (c === '(' || c === '[' || c === '{') depth++
    else if (c === ')' || c === ']' || c === '}') {
      if (depth === 0) return text.slice(start, i)
      depth--
    } else if (depth === 0 && (c === ',' || c === ';' || c === '\n')) return text.slice(start, i)
  }
  return text.slice(start)
}

/**
 * The first argument's text and the second argument's body of the call that opens at `start`.
 * Brace and paren depth are counted, so a nested call or object inside either one does not end it
 * early.
 */
function argumentsAt(text, start) {
  let depth = 0
  for (let i = start; i < text.length; i++) {
    const c = text[i]
    if (c === '(' || c === '[' || c === '{') depth++
    else if (c === ')' || c === ']' || c === '}') {
      depth--
      if (depth < 0) return { first: text.slice(start, i), second: '' }
    } else if (c === ',' && depth === 0) {
      const rest = text.slice(i + 1)
      const open = /^\s*\{/.exec(rest)
      if (!open) return { first: text.slice(start, i), second: '' }
      const objStart = i + 1 + open[0].length - 1
      let inner = 0
      for (let j = objStart; j < text.length; j++) {
        if (text[j] === '{') inner++
        else if (text[j] === '}') {
          inner--
          if (inner === 0)
            return { first: text.slice(start, i), second: text.slice(objStart, j + 1) }
        }
      }
      return { first: text.slice(start, i), second: rest }
    }
  }
  return { first: text.slice(start), second: '' }
}

/** The value written for `arg` in an argument object body, or null when it is not there. */
function valueAt(second, arg) {
  const at = new RegExp(String.raw`\b${arg}\s*:`).exec(second)
  if (!at) return null
  return expressionAt(second, at.index + at[0].length).trim()
}

/**
 * A conditional's branches, or null when the expression is not one. `a ? b : c` is as safe as its
 * weakest branch: `n: paused ? String(n) : n.left` hands a string half the time.
 */
function branches(expression) {
  let depth = 0
  let quote = ''
  let question = -1
  let nesting = 0
  for (let i = 0; i < expression.length; i++) {
    const c = expression[i]
    if (quote) {
      if (c === '\\') i++
      else if (c === quote) quote = ''
      continue
    }
    if (c === "'" || c === '"' || c === '`') quote = c
    else if (c === '(' || c === '[' || c === '{') depth++
    else if (c === ')' || c === ']' || c === '}') depth--
    else if (depth === 0 && c === '?') {
      const next = expression[i + 1]
      const prev = expression[i - 1]
      // `??` and `?.` are not conditionals, and a nullish default is still a number.
      if (next === '?' || next === '.' || prev === '?') continue
      if (question < 0) question = i
      nesting++
    } else if (depth === 0 && c === ':' && question >= 0 && nesting > 0) {
      nesting--
      if (nesting === 0)
        return [
          expression.slice(question + 1, i),
          ...(branches(expression.slice(i + 1)) ?? [expression.slice(i + 1)]),
        ]
    }
  }
  return null
}

/**
 * The names in this file that hand back a string: a local helper is the shape a call-site scan
 * misses. `const minutes = (s) => formatNumber(Math.round(s / 60), locale)` reads as a number at
 * the call (`n: minutes(wrapUp.focusedSeconds)`) and is a formatted string at the message.
 */
export function stringHelpers(text) {
  const helpers = new Set()
  const bodies = []
  for (const m of text.matchAll(
    /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>\s*/g,
  )) {
    const start = m.index + m[0].length
    bodies.push({ name: m[1], body: expressionAt(text, start) })
  }
  for (const m of text.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{/g)) {
    const start = m.index + m[0].length
    const end = text.indexOf('\n}', start)
    bodies.push({ name: m[1], body: text.slice(start, end < 0 ? undefined : end) })
  }
  // A helper that returns another helper's result is a string too, so settle over a few rounds.
  for (let round = 0; round < 4; round++) {
    const before = helpers.size
    for (const { name, body } of bodies) {
      const returns = [...body.matchAll(/\breturn\s+/g)].map((m) =>
        expressionAt(body, m.index + m[0].length).trim(),
      )
      if (!/\breturn\b/.test(body)) returns.push(body.trim())
      if (returns.some((value) => notANumber(value, helpers))) helpers.add(name)
    }
    if (helpers.size === before) break
  }
  return helpers
}

/** Whether an expression can be handed to a plural block as its selector. */
export function notANumber(expression, helpers = new Set()) {
  const trimmed = expression.trim()
  if (!trimmed) return false
  const alternatives = branches(trimmed)
  if (alternatives) return alternatives.some((branch) => notANumber(branch, helpers))
  if (NOT_A_NUMBER.test(trimmed)) return true
  const call = /^([A-Za-z_$][\w$]*)\s*\(/.exec(trimmed)
  return Boolean(call && helpers.has(call[1]))
}

/**
 * Whether a selector is written as a member access (`p.total`, `n.left`), which can be undefined at
 * runtime and which nothing static proves finite. A call site that has made the number finite
 * (`p.total ?? 0`) or that passes a local (`const total = ...`) does not match (#5891).
 */
const MEMBER_ACCESS = /^[A-Za-z_$][\w$]*(?:\??\.[A-Za-z_$][\w$]*)+$/

export function mayBeUndefined(expression) {
  const trimmed = expression.trim()
  if (!trimmed) return false
  const alternatives = branches(trimmed)
  if (alternatives) return alternatives.some((branch) => mayBeUndefined(branch))
  return MEMBER_ACCESS.test(trimmed)
}

/** Findings for one file's source: `{ name, key, arg, value }` per offending argument. */
export function scanText(text, file, pluralArgs) {
  const found = []
  const helpers = stringHelpers(text)
  for (const match of text.matchAll(CALL)) {
    const { first, second } = argumentsAt(text, match.index + match[0].length)
    if (!second) continue
    const keys = [...first.matchAll(/'([^']+)'/g)]
      .map((m) => m[1])
      .filter((key) => pluralArgs.has(key))
    if (keys.length === 0) continue
    const line = text.slice(0, match.index).split('\n').length
    for (const key of keys) {
      for (const arg of pluralArgs.get(key)) {
        const value = valueAt(second, arg)
        if (value === null) continue
        const where = `${file}:${line}`
        if (notANumber(value, helpers)) {
          found.push({ name: `${file}|${key}|${arg}`, where, key, arg, value })
        } else if (mayBeUndefined(value)) {
          // A bare member access is not provably finite: the payload may not carry the field, and
          // the Arabic message selects on it, so the reader gets the `other` category with no
          // figure. #5891 made that silent rather than a throw. The call site makes it finite
          // (`?? 0`); this rule is the one that keeps the next call site honest.
          found.push({
            name: `${file}|${key}|${arg}|may-be-undefined`,
            where,
            key,
            arg,
            value,
          })
        }
      }
    }
  }
  return found
}
