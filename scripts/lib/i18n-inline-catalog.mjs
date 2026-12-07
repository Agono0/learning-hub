/**
 * The keys a file declares in a catalog written inline, in a translator call's own argument list.
 *
 * A test that needs a control case usually builds a translator over a catalog written right there,
 * because the sentence it wants to assert on has no place in a shipped catalog. Those keys are
 * defined for the file that declares them, and the key sweep has to see them or it reports a key as
 * missing when the file plainly defines it one line above the use.
 *
 * The scan runs from the call's opening parenthesis to its matching close, so an object literal
 * elsewhere in the same file cannot define a key for it, and a call whose parenthesis never closes
 * contributes nothing - the safe direction, since those keys stay findings.
 */

/** A dotted identifier, which is what a catalog key looks like. Segments may be camelCase. */
export const INLINE_KEY = /^[a-z][A-Za-z0-9]*(\.[A-Za-z0-9][A-Za-z0-9_-]*)+$/
/** A translator built in this file, whose catalog may be the argument list right there. */
const TRANSLATOR_CALL = /\b(?:createTranslator|makeTranslator|createI18n)\s*\(/g
/**
 * A property inside an inline catalog, which is not anchored to the start of a line: an inline
 * catalog is usually written on one line (`ar: { 'bare.space': '{percent} %' }`), so a line-anchored
 * pattern would read only the keys that got a line of their own.
 */
const INLINE_PROPERTY = /(?:'([^'\\]+)'|"([^"\\]+)"|([A-Za-z_$][\w$]*))\s*:/g

/** The keys `text` declares in a translator call's argument list. */
export function inlineCatalogKeys(text, isKey = (key) => INLINE_KEY.test(key)) {
  const keys = new Set()
  for (const call of text.matchAll(TRANSLATOR_CALL)) {
    const open = call.index + call[0].length - 1
    let depth = 0
    let close = -1
    for (let i = open; i < text.length; i += 1) {
      if (text[i] === '(') depth += 1
      else if (text[i] === ')') {
        depth -= 1
        if (depth === 0) {
          close = i
          break
        }
      }
    }
    if (close === -1) continue
    for (const m of text.slice(open, close + 1).matchAll(INLINE_PROPERTY)) {
      const key = m[1] ?? m[2] ?? m[3]
      if (isKey(key)) keys.add(key)
    }
  }
  return keys
}

/**
 * Whether every call site declares `key` in its own inline catalog. Every, not some: a catalog
 * answers for the file it sits in, so a key one test declares does not define it for a sibling test
 * that asks for it - that sibling has no catalog of its own, and its key is a finding or a baseline
 * entry, never something a neighbour's catalog covers.
 */
export function inlineDefinesKeyForEverySite(key, files, inlineKeys) {
  return [...files].every((file) => inlineKeys.get(file)?.has(key) === true)
}

/**
 * Whether a surface catalog answers for every call site of `key`. A catalog answers for the files in
 * its own directory and for a file that imports it (`fileDirs` holds both per file), so a test that
 * asks a catalog for its own key is covered. Every, not some: a site that reaches for a key from a
 * catalog it neither sits beside nor imports is a finding, even when another site is covered.
 */
export function surfaceCoversEverySite(key, files, fileDirs, surfaceKeys) {
  return [...files].every((file) =>
    [...(fileDirs.get(file) ?? [])].some((dir) => surfaceKeys.get(dir)?.has(key) === true),
  )
}
