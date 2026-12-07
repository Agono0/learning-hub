/**
 * The plural-call rules: a value that is already a formatted string must not reach a plural
 * argument. A plural block selects a category from a number, and the translator throws
 * `plural {count} needs a finite number, got the string ...` for anything else. English messages
 * usually have no plural block, so the crash shows up in Arabic only.
 *
 * check-plural-args.mjs reads text with regular expressions and only sees literal keys. This one
 * parses each file with the TypeScript compiler, so it also covers:
 *  - dynamic keys: `t(`prefix.${kind}`, ...)` is matched against every catalog key with that prefix;
 *  - a count that reaches the call through a local variable or a local formatter closure
 *    (`const n = (v) => formatNumber(v, locale)` then `count: n(x)`);
 *  - any translator name (`t`, `t.t`, `tr.t`, `en().t`, `say`, ...), not a fixed list.
 * Kept free of the catalogs so a plain node test can import it.
 */
import { loadTypeScript } from './lib/typescript-tool.mjs'

const ts = await loadTypeScript()

/** Callee names whose result is a string, however the argument looks. */
const STRING_CALLEES = new Set([
  'String',
  'toString',
  'toLocaleString',
  'toFixed',
  'toPrecision',
  'toExponential',
  'format',
  'formatToParts',
  'join',
  'formatNumber',
  'formatAppNumber',
  'formatAppCompact',
  'formatAppCompactLong',
  'formatCompact',
  'formatCompactLong',
  'formatNumberForApp',
])

const TRANSLATOR = /(?:^|\.)(?:t|tr|tShared|translate|say|tIdle|tL6)$/

function unwrap(node) {
  let cur = node
  while (
    ts.isParenthesizedExpression(cur) ||
    ts.isAsExpression(cur) ||
    ts.isNonNullExpression(cur) ||
    ts.isTypeAssertionExpression(cur) ||
    ts.isSatisfiesExpression(cur)
  )
    cur = cur.expression
  return cur
}

function calleeName(call) {
  const e = call.expression
  if (ts.isIdentifier(e)) return e.text
  if (ts.isPropertyAccessExpression(e)) return e.name.text
  return ''
}

/** The initializer of the nearest same-file declaration of `name`, or null. */
function declarationOf(sf, name) {
  let found = null
  const visit = (node) => {
    if (found) return
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === name) {
      found = node.initializer ?? null
      return
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return found
}

/** Does this expression evaluate to a string (not a number)? `depth` bounds variable chasing. */
export function isStringValued(sf, node, depth = 0) {
  const e = unwrap(node)
  if (ts.isStringLiteralLike(e) || ts.isTemplateExpression(e)) return true
  if (ts.isConditionalExpression(e))
    return isStringValued(sf, e.whenTrue, depth) || isStringValued(sf, e.whenFalse, depth)
  if (ts.isBinaryExpression(e)) {
    const op = e.operatorToken.kind
    if (op === ts.SyntaxKind.PlusToken)
      return isStringValued(sf, e.left, depth) || isStringValued(sf, e.right, depth)
    if (op === ts.SyntaxKind.QuestionQuestionToken || op === ts.SyntaxKind.BarBarToken)
      return isStringValued(sf, e.left, depth) || isStringValued(sf, e.right, depth)
    return false
  }
  if (ts.isCallExpression(e)) {
    const name = calleeName(e)
    if (STRING_CALLEES.has(name)) return true
    // A local closure such as `const n = (v) => formatNumber(v, locale)`.
    if (ts.isIdentifier(e.expression) && depth < 3) {
      const init = declarationOf(sf, e.expression.text)
      if (init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init))) {
        const body = init.body
        const returned = ts.isBlock(body) ? returnsOf(body) : [body]
        return returned.some((r) => isStringValued(sf, r, depth + 1))
      }
    }
    return false
  }
  if (ts.isIdentifier(e) && depth < 3) {
    const init = declarationOf(sf, e.text)
    return init ? isStringValued(sf, init, depth + 1) : false
  }
  return false
}

function returnsOf(block) {
  const out = []
  const visit = (n) => {
    if (ts.isReturnStatement(n) && n.expression) out.push(n.expression)
    if (!ts.isFunctionLike(n) || n === block) ts.forEachChild(n, visit)
  }
  ts.forEachChild(block, visit)
  return out
}

/** String values of a same-file object literal (`const KEYS = { a: 'x.y' }`), for `KEYS[kind]`. */
function mapValues(sf, access) {
  const e = unwrap(access)
  if (!ts.isElementAccessExpression(e) || !ts.isIdentifier(e.expression)) return null
  const init = declarationOf(sf, e.expression.text)
  const object = init && unwrap(init)
  if (!object || !ts.isObjectLiteralExpression(object)) return null
  const values = []
  for (const p of object.properties)
    if (ts.isPropertyAssignment(p) && ts.isStringLiteralLike(unwrap(p.initializer)))
      values.push(unwrap(p.initializer).text)
  return values.length > 0 ? values : null
}

/** key text of a literal first argument, or the static prefix of a template, or null. */
function keyShape(arg) {
  const e = unwrap(arg)
  if (ts.isStringLiteralLike(e)) return { exact: e.text }
  if (ts.isTemplateExpression(e)) return { prefix: e.head.text }
  return null
}

/**
 * `pluralArgs`: Map key -> Set of plural argument names. `keys`: every catalog key.
 * Returns [{ where, key, arg, value }].
 */
export function scanSource(text, fileName, pluralArgs, keys) {
  const sf = ts.createSourceFile(
    fileName,
    text,
    ts.ScriptTarget.Latest,
    true,
    fileName.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )
  const allArgNames = new Set([...pluralArgs.values()].flatMap((s) => [...s]))
  const found = []
  const visit = (node) => {
    if (
      ts.isCallExpression(node) &&
      node.arguments.length >= 2 &&
      TRANSLATOR.test(node.expression.getText(sf)) &&
      ts.isObjectLiteralExpression(unwrap(node.arguments[1]))
    ) {
      const shape = keyShape(node.arguments[0])
      const object = unwrap(node.arguments[1])
      let candidates // arg names that are plural selectors for this call
      if (shape?.exact !== undefined) candidates = pluralArgs.get(shape.exact) ?? new Set()
      else if (shape?.prefix !== undefined) {
        candidates = new Set()
        for (const k of keys)
          if (k.startsWith(shape.prefix)) for (const a of pluralArgs.get(k) ?? []) candidates.add(a)
      } else {
        const mapped = mapValues(sf, node.arguments[0])
        if (mapped) {
          candidates = new Set()
          for (const k of mapped) for (const a of pluralArgs.get(k) ?? []) candidates.add(a)
        } else candidates = allArgNames // a key held in a variable: any plural selector name
      }
      for (const prop of object.properties) {
        if (!prop.name) continue
        const name = prop.name.getText(sf)
        if (!candidates.has(name)) continue
        const value = ts.isShorthandPropertyAssignment(prop)
          ? prop.name
          : ts.isPropertyAssignment(prop)
            ? prop.initializer
            : null
        if (value && isStringValued(sf, value)) {
          const { line } = sf.getLineAndCharacterOfPosition(prop.getStart(sf))
          found.push({
            where: `${fileName}:${line + 1}`,
            key: shape?.exact ?? (shape?.prefix !== undefined ? `${shape.prefix}*` : '(dynamic)'),
            arg: name,
            value: value.getText(sf).replace(/\s+/g, ' '),
          })
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return found
}
