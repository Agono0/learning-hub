import ts from 'typescript'

/** Key shape and literal t() calls shared by the surface gate and manifest generator. */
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
  const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.JSX, text)
  let out = ''
  for (let kind = scanner.scan(); kind !== ts.SyntaxKind.EndOfFileToken; kind = scanner.scan()) {
    if (
      kind === ts.SyntaxKind.SingleLineCommentTrivia ||
      kind === ts.SyntaxKind.MultiLineCommentTrivia ||
      kind === ts.SyntaxKind.NoSubstitutionTemplateLiteral ||
      kind === ts.SyntaxKind.TemplateHead ||
      kind === ts.SyntaxKind.TemplateMiddle ||
      kind === ts.SyntaxKind.TemplateTail
    )
      continue
    out += scanner.getTokenText()
  }
  return out
}

/** Fresh patterns per scan: callers never share mutable RegExp.lastIndex state. */
export function calledSurfaceKeys(text) {
  const calls = [/\bt\(\s*'([^'\\]{1,120})'\s*[,)]/g, /\bt\(\s*"([^"\\]{1,120})"\s*[,)]/g]
  const code = codeWithoutComments(text)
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
