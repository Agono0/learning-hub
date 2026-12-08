import { findStaticKeyCalls } from './i18n-key-args.mjs'

/** Key shape and the keys a surface's calls name, shared by the surface gate and manifest generator. */
export const SURFACE_KEY = /^[a-z][A-Za-z0-9_-]*(\.[A-Za-z0-9][A-Za-z0-9_-]*)+$/

/**
 * The file's code with comments and template-literal text removed, so a scan for calls sees only code.
 *
 * A docstring that shows the shape of a key - "pass `t('some.title')`, not a raw key" - is a comment,
 * not a call, but a scan over raw text cannot tell the difference: the key was reported as used by a
 * component that called nothing, and the cheapest way past the gate was to delete the explanation
 * (#6037). The scanner reads the file the way the compiler does, in the JSX variant so an apostrophe
 * in JSX text does not open a string, and drops comment trivia. A regex over raw text cannot do that
 * safely: a glob pattern inside a string (a star, a slash, a star) looks exactly like the start of a
 * block comment.
 */
export function codeWithoutComments(text) {
  // A hand-written stripper, because the repo pins a TypeScript that does not ship the compiler API
  // and a gate that cannot run is worse than a plain scan. It walks the text once and drops comment
  // bodies and template-literal text, keeping string literals (a key is written inside one) and the
  // code inside a template's ${...}. A comment marker inside a string is not a comment here, and an
  // apostrophe in JSX text does not open a string: JSX text is only reached when it is not inside a
  // quote, a comment or a template, and an apostrophe there is dropped as ordinary text only if a
  // quote follows it - so a contraction is preserved rather than swallowing the rest of the file.
  let out = ''
  let i = 0
  const n = text.length
  while (i < n) {
    const c = text[i]
    const next = text[i + 1]
    if (c === '/' && next === '/') {
      i += 2
      while (i < n && text[i] !== '\n') i += 1
      continue
    }
    if (c === '/' && next === '*') {
      i += 2
      while (i < n && !(text[i] === '*' && text[i + 1] === '/')) i += 1
      i += 2
      continue
    }
    if (c === "'" || c === '"') {
      const quote = c
      out += c
      i += 1
      while (i < n) {
        if (text[i] === '\\') {
          out += text[i] + (text[i + 1] ?? '')
          i += 2
          continue
        }
        out += text[i]
        if (text[i] === quote) {
          i += 1
          break
        }
        if (text[i] === '\n') {
          i += 1
          break
        }
        i += 1
      }
      continue
    }
    if (c === '`') {
      i += 1
      while (i < n) {
        if (text[i] === '\\') {
          i += 2
          continue
        }
        if (text[i] === '`') {
          i += 1
          break
        }
        if (text[i] === '$' && text[i + 1] === '{') {
          out += '${'
          i += 2
          let depth = 1
          while (i < n && depth > 0) {
            if (text[i] === '{') depth += 1
            else if (text[i] === '}') {
              depth -= 1
              if (depth === 0) {
                out += '}'
                i += 1
                break
              }
            }
            out += text[i]
            i += 1
          }
          continue
        }
        i += 1
      }
      continue
    }
    out += c
    i += 1
  }
  return out
}

/**
 * Every key this file's `t()` calls name: the literals, plus the ones a non-literal argument still
 * names statically.
 *
 * A ternary with literal branches (`t(kind === 'a' ? 'x.a' : 'x.b')`) and a read into a file-local
 * map of string literals (`t(LABELS[kind])`) name real keys, and the surface-catalog generator has
 * resolved both since #7460. This function did not, so the two disagreed: a surface whose only
 * evidence for a lane was a resolved call kept painting that lane's keys while the derivation
 * dropped the lane from its manifest, and no gate failed - the subset is keyed off the manifest, so
 * it was not even written, and the surface painted raw dotted keys in English as well as Arabic
 * (#7472). One resolver, read the same way by both consumers.
 *
 * Fresh patterns per scan: callers never share mutable RegExp.lastIndex state.
 */
export function calledSurfaceKeys(text) {
  const calls = [/\bt\(\s*'([^'\\]{1,120})'\s*[,)]/g, /\bt\(\s*"([^"\\]{1,120})"\s*[,)]/g]
  const code = codeWithoutComments(text)
  const literals = calls.flatMap((pattern) => [...code.matchAll(pattern)].map((match) => match[1]))
  const resolved = findStaticKeyCalls(text).flatMap((call) => call.keys)
  return [...literals, ...resolved]
}

/**
 * Historical literal-only exclusions cannot veto a lane with a current call site.
 * A called key counts only when it has the gate's key shape (`SURFACE_KEY`), the same filter the gate
 * and the manifest test apply. The first segment allows a hyphen or an underscore, because lanes and
 * key namespaces are written that way: `bil-integrity.seller.error` names lane `bil-integrity`, and
 * while this filter refused the hyphen it named no lane at all, so a surface could paint a lane's keys
 * and never be asked to carry it. A lane the manifest already names (`named`) is kept, as the
 * manifest test keeps it.
 */
export function deriveSurfaceLanes(
  mentioned,
  called,
  lanesOfKey,
  eager,
  literalOnly = [],
  named = [],
) {
  const calledKeys = [...called].filter((key) => SURFACE_KEY.test(key))
  const calledLanes = new Set(calledKeys.flatMap((key) => lanesOfKey.get(key) ?? []))
  return [...new Set([...mentioned, ...calledKeys].flatMap((key) => lanesOfKey.get(key) ?? []))]
    .filter(
      (lane) =>
        !eager.includes(lane) &&
        (named.includes(lane) || calledLanes.has(lane) || !literalOnly.includes(lane)),
    )
    .sort()
}
