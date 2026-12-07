/** Key shape and literal t() calls shared by the surface gate and manifest generator. */
export const SURFACE_KEY = /^[a-z][A-Za-z0-9_-]*(\.[A-Za-z0-9][A-Za-z0-9_-]*)+$/

/**
 * Source with its comments blanked: a line or block comment becomes spaces and every newline stays,
 * so a position in this copy is the position in the file.
 *
 * A text scan cannot tell a docstring from code, so a docstring that shows the shape of a call
 * (`pass t('some.title'), not a raw key`) counted as a call to `some.title` and failed the gate on a
 * key no lane defines (#6037). The path of least resistance was to delete the explanation, which
 * makes the component worse in a way no test notices, so the scan reads the code without the prose.
 *
 * Strings and template literals are copied verbatim: a `//` inside `'https://...'` is a URL and not
 * the start of a comment, and a `${t('k')}` inside a template is a real call. Where this scanner
 * cannot tell - an apostrophe in JSX text, a regex literal holding a comment marker - it copies
 * instead of blanking, so the worst case is a comment the gate still reads: the gate stays as strict
 * as it was and never loses a call.
 */
export function stripComments(source) {
  const out = []
  const stack = [{ kind: 'code', braces: 0 }]
  const blank = (from, to) => {
    for (let at = from; at < to; at += 1) out.push(source[at] === '\n' ? '\n' : ' ')
  }
  let index = 0
  while (index < source.length) {
    const char = source[index]
    const top = stack[stack.length - 1]
    if (top.kind === 'template') {
      if (char === '\\') {
        out.push(char, source[index + 1] ?? '')
        index += 2
        continue
      }
      if (char === '`') {
        stack.pop()
        out.push(char)
        index += 1
        continue
      }
      if (char === '$' && source[index + 1] === '{') {
        stack.push({ kind: 'code', braces: 0 })
        out.push('${')
        index += 2
        continue
      }
      out.push(char)
      index += 1
      continue
    }
    if (char === '/' && source[index + 1] === '/') {
      const end = source.indexOf('\n', index)
      const stop = end === -1 ? source.length : end
      blank(index, stop)
      index = stop
      continue
    }
    if (char === '/' && source[index + 1] === '*') {
      const end = source.indexOf('*/', index + 2)
      const stop = end === -1 ? source.length : end + 2
      blank(index, stop)
      index = stop
      continue
    }
    if (char === "'" || char === '"') {
      let at = index + 1
      while (at < source.length) {
        if (source[at] === '\\') {
          at += 2
          continue
        }
        at += 1
        if (source[at - 1] === char) break
      }
      out.push(source.slice(index, at))
      index = at
      continue
    }
    if (char === '`') {
      stack.push({ kind: 'template' })
      out.push(char)
      index += 1
      continue
    }
    if (char === '{') {
      top.braces += 1
      out.push(char)
      index += 1
      continue
    }
    if (char === '}') {
      if (top.braces === 0 && stack.length > 1) {
        stack.pop()
        out.push(char)
        index += 1
        continue
      }
      if (top.braces > 0) top.braces -= 1
      out.push(char)
      index += 1
      continue
    }
    out.push(char)
    index += 1
  }
  return out.join('')
}

/** Fresh patterns per scan: callers never share mutable RegExp.lastIndex state. */
export function calledSurfaceKeys(text) {
  const calls = [/\bt\(\s*'([^'\\]{1,120})'\s*[,)]/g, /\bt\(\s*"([^"\\]{1,120})"\s*[,)]/g]
  const code = stripComments(text)
  return calls.flatMap((pattern) => [...code.matchAll(pattern)].map((match) => match[1]))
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
