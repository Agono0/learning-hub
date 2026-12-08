/**
 * The within-file duplicate-key measurement for catalog files (#6243).
 *
 * Why this exists. On 2026-12-07 two catalog files each held 72 keys twice inside one object
 * literal. TypeScript reports that as TS1117 and aborts the program, so everything importing the
 * catalogs barrel could not be typechecked - and every gate stayed green:
 *
 *  - `check:i18n-parity` compares the set of keys in one locale with the set in another, and a key
 *    present twice in a file is present once in the set. Blind by construction.
 *  - `packages/core/tests/i18n-lanes.test.ts` walks `Object.keys(lane.en)`, and `Object.keys` on an
 *    object literal with duplicate keys returns each name once. Blind the same way.
 *
 * So the honest statement is that the compiler was the only thing that saw it, and only because the
 * file could not compile. This is the different measurement: parse each file's object literals and
 * report any name bound twice inside the same one.
 *
 * A name bound twice in two *different* literals is not a finding - that is what a lane file and a
 * nested subset object look like. Computed names (`[x]: v`) and spreads are skipped: neither binds a
 * literal key twice.
 */
import { loadTypeScript } from './typescript-tool.mjs'

/**
 * The compiler API, through the one door that explains a missing `typescript` in a sentence and
 * exits 2 ("could not run") instead of throwing a module-load stack out of the gate that imported
 * this file. A static import here made check:i18n-duplicate-keys die while node linked the graph.
 */
const ts = await loadTypeScript()

/** The literal name a property binds, or null when the name is computed or spread. */
function boundName(property) {
  if (ts.isPropertyAssignment(property) || ts.isShorthandPropertyAssignment(property)) {
    const name = property.name
    if (!name) return null
    if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) {
      return name.text
    }
    return null
  }
  if (
    ts.isMethodDeclaration(property) ||
    ts.isGetAccessor(property) ||
    ts.isSetAccessor(property)
  ) {
    const name = property.name
    if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) {
      return name.text
    }
  }
  return null
}

/**
 * Every name bound twice inside one object literal in `text`.
 *
 * Returns `{ key, count, line }` per finding, `line` being the line of the literal's opening brace.
 */
export function duplicateKeysInSource(text, fileName = 'catalog.ts') {
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true)
  const findings = []
  const visit = (node) => {
    if (ts.isObjectLiteralExpression(node)) {
      const counts = new Map()
      for (const property of node.properties) {
        const name = boundName(property)
        if (name === null) continue
        counts.set(name, (counts.get(name) ?? 0) + 1)
      }
      const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1
      for (const [key, count] of counts) {
        if (count > 1) findings.push({ key, count, line })
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return findings
}
