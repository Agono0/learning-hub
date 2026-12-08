/**
 * The catalog keys a run-time built key expression can reach, when its variable has a provable domain.
 *
 * `settings.language.option.${x}` names a key only if `x` can be nothing but a known set of ids. This
 * reads the expression and answers with that set, or with nothing. An expression counts as dynamic
 * only when each variable in it is constrained to a domain the file itself states:
 *
 * - a union of string literals (`type Kind = 'a' | 'b'`, written inline or through an alias in the
 *   same file), on a parameter or a `const` annotation;
 * - an array literal of string literals, or an `as const` tuple, that the variable is drawn from
 *   (`IDS.map((id) => ...)`, `for (const id of IDS)`, `(typeof IDS)[number]`);
 * - a string literal, or a conditional between string literals.
 *
 * And only when EVERY member of the product is a catalog key. One member that is not a key, or a
 * variable that is anything else (a property of an object, a function result, an import, a value
 * derived from text), and the expression reaches nothing: its keys stay unreferenced. There is no
 * prefix fallback and no list of exceptions, because a prefix reaches keys the code cannot produce.
 */
import { loadTypeScript } from './typescript-tool.mjs'

/**
 * The compiler API, loaded through the one door that explains a missing `typescript` in a sentence
 * and exits 2 ("could not run") instead of throwing a module-load stack out of whichever gate
 * imported this file first. Four gates read this module - check:i18n-parity, check:i18n-keys-used,
 * check:i18n-duplicate-keys and check:i18n-key-families - and a static import here made all four
 * fail while node was linking the graph, before any of them printed a line.
 */
const ts = await loadTypeScript()

/** The head of a key expression: a dotted identifier, at least one dot, starting lowercase. */
const KEY_HEAD = /^[a-z][A-Za-z0-9]*\.[A-Za-z0-9_.-]*$/
const ARRAY_WALKERS = new Set(['map', 'forEach', 'flatMap', 'filter', 'some', 'every', 'find'])
const PRODUCT_CAP = 5000

const unwrap = (node) => {
  let n = node
  while (
    n &&
    (ts.isParenthesizedExpression(n) ||
      ts.isAsExpression(n) ||
      ts.isSatisfiesExpression(n) ||
      ts.isTypeAssertionExpression(n) ||
      ts.isNonNullExpression(n))
  )
    n = n.expression
  return n
}

const isStringLit = (n) => n && (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n))

/** The module's top-level type alias of that name, or null. */
function findAlias(sf, name) {
  for (const st of sf.statements)
    if (ts.isTypeAliasDeclaration(st) && st.name.text === name) return st.type
  return null
}

/** The variable declaration of `name` visible from `from`, walking out through enclosing blocks. */
function findVariable(from, name) {
  for (let n = from.parent; n; n = n.parent) {
    const statements = n.statements
    if (!statements) continue
    for (const st of statements) {
      if (!ts.isVariableStatement(st)) continue
      for (const d of st.declarationList.declarations)
        if (ts.isIdentifier(d.name) && d.name.text === name) return d
    }
  }
  return null
}

function typeDomain(type, sf, depth = 0) {
  if (!type || depth > 8) return null
  if (ts.isParenthesizedTypeNode(type)) return typeDomain(type.type, sf, depth + 1)
  if (ts.isLiteralTypeNode(type))
    return isStringLit(type.literal) ? new Set([type.literal.text]) : null
  if (ts.isUnionTypeNode(type)) {
    const all = new Set()
    for (const member of type.types) {
      const d = typeDomain(member, sf, depth + 1)
      if (!d) return null
      for (const v of d) all.add(v)
    }
    return all
  }
  if (ts.isTypeReferenceNode(type) && ts.isIdentifier(type.typeName) && !type.typeArguments)
    return typeDomain(findAlias(sf, type.typeName.text), sf, depth + 1)
  if (ts.isIndexedAccessTypeNode(type) && type.indexType.kind === ts.SyntaxKind.NumberKeyword) {
    let object = type.objectType
    while (ts.isParenthesizedTypeNode(object)) object = object.type
    if (ts.isTypeQueryNode(object) && ts.isIdentifier(object.exprName)) {
      const d = findVariable(type, object.exprName.text)
      return d ? arrayDomain(d.initializer, d, sf, depth + 1) : null
    }
  }
  return null
}

/** What an array-valued expression holds: only string literals, or null when that is not provable. */
function arrayDomain(expr, at, sf, depth = 0) {
  if (!expr || depth > 8) return null
  const e = unwrap(expr)
  if (ts.isArrayLiteralExpression(e)) {
    const all = new Set()
    for (const el of e.elements) {
      if (!isStringLit(unwrap(el))) return null
      all.add(unwrap(el).text)
    }
    return all.size > 0 ? all : null
  }
  if (ts.isIdentifier(e)) {
    const d = findVariable(at, e.text)
    if (!d) return null
    const own = arrayDomain(d.initializer, d, sf, depth + 1)
    if (own) return own
    const t = d.type
    if (t && ts.isArrayTypeNode(t)) return typeDomain(t.elementType, sf, depth + 1)
    if (t && ts.isTypeOperatorNode(t) && ts.isArrayTypeNode(t.type))
      return typeDomain(t.type.elementType, sf, depth + 1)
  }
  return null
}

/** The domain of one expression inside a key, or null. */
function expressionDomain(node, sf, narrowed = new Map()) {
  const e = unwrap(node)
  if (isStringLit(e)) return new Set([e.text])
  if (ts.isConditionalExpression(e)) {
    // `id === 'a' ? 'b' : id` never yields 'a' from the bare `id`: the test narrows that branch, and
    // a chain of such tests narrows each later branch by every literal ruled out before it.
    const test = unwrap(e.condition)
    const withOut = (name, literal) => {
      const next = new Map(narrowed)
      next.set(name, new Set([...(narrowed.get(name) ?? []), literal]))
      return next
    }
    let whenTrue = narrowed
    let whenFalse = narrowed
    if (
      ts.isBinaryExpression(test) &&
      ts.isIdentifier(test.left) &&
      isStringLit(unwrap(test.right))
    ) {
      const op = test.operatorToken.kind
      if (op === ts.SyntaxKind.EqualsEqualsEqualsToken)
        whenFalse = withOut(test.left.text, unwrap(test.right).text)
      else if (op === ts.SyntaxKind.ExclamationEqualsEqualsToken)
        whenTrue = withOut(test.left.text, unwrap(test.right).text)
    }
    const a = expressionDomain(e.whenTrue, sf, whenTrue)
    const b = expressionDomain(e.whenFalse, sf, whenFalse)
    return a && b ? new Set([...a, ...b]) : null
  }
  if (ts.isIdentifier(e) && narrowed.has(e.text)) {
    const d = expressionDomain(e, sf)
    if (!d) return null
    for (const lit of narrowed.get(e.text)) d.delete(lit)
    return d
  }
  if (!ts.isIdentifier(e)) return null
  const name = e.text
  for (let n = e.parent; n; n = n.parent) {
    if (ts.isFunctionLike(n)) {
      const p = n.parameters?.find((x) => ts.isIdentifier(x.name) && x.name.text === name)
      if (p) {
        if (p.type) return typeDomain(p.type, sf)
        const call = n.parent
        if (
          call &&
          ts.isCallExpression(call) &&
          call.arguments[0] === n &&
          ts.isPropertyAccessExpression(call.expression) &&
          ARRAY_WALKERS.has(call.expression.name.text) &&
          n.parameters[0] === p
        )
          return arrayDomain(call.expression.expression, call, sf)
        return null
      }
    }
    if (ts.isForOfStatement(n) && ts.isVariableDeclarationList(n.initializer)) {
      const d = n.initializer.declarations[0]
      if (ts.isIdentifier(d.name) && d.name.text === name) return arrayDomain(n.expression, n, sf)
    }
    if (n.statements) {
      for (const st of n.statements) {
        if (!ts.isVariableStatement(st)) continue
        for (const d of st.declarationList.declarations) {
          if (!ts.isIdentifier(d.name) || d.name.text !== name) continue
          if (d.type) return typeDomain(d.type, sf)
          return d.initializer ? expressionDomain(d.initializer, sf) : null
        }
      }
    }
  }
  return null
}

/**
 * Whether the string this expression builds is ever handed to a translator.
 *
 * The head test alone admits any dotted template whose prefix looks like a catalog namespace, so a
 * storage key (`ambient.mixer.v1`), a notification template id (`vault.notify.new-item`) and an
 * error code all read as dynamic key uses. They are not: nothing translates them, so no catalog key
 * is missing when one of them resolves to nothing.
 *
 * The rule is deliberately small, so a person reading this file can predict its answer:
 *
 * - the expression is an argument of a translator call - `t`, `tL6`, `tX`, `translate`, `tr`, or a
 *   member call with one of those names, and `.has` because a lookup is a lookup;
 * - the expression is assigned to a `const`/`let` that is used as such an argument in the same file;
 * - the expression is returned from a named function, and a call to that function in the same file
 *   is itself an argument of a translator call.
 *
 * Anything else - compared, stored, spread into an object, returned as an error code or a template
 * id - does not count. One hop, in one file: a key that leaves the file inside an object property is
 * not seen, and this file says so rather than pretending otherwise.
 */
// This repo's translator names: `t` from useAppTranslator, `c`/`copy` where the translator is
// the copy helper, `has` for a guarded lookup, `tr`/`translate` in the mail and template paths,
// and the lane helpers `tL6`, `tX`-style.
const TRANSLATOR_CALLEE = /^(t|c|copy|has|tr|translate|tL\d+|t[A-Z][A-Za-z0-9]*)$/

function isTranslatorCall(call) {
  if (!ts.isCallExpression(call)) return false
  const callee = call.expression
  if (ts.isIdentifier(callee)) return TRANSLATOR_CALLEE.test(callee.text)
  if (ts.isPropertyAccessExpression(callee))
    return TRANSLATOR_CALLEE.test(callee.name.text) || callee.name.text === 'has'
  return false
}

/**
 * True when the call receives a translator as one of its own arguments, as in
 * `lookup(t, \`l7.ov.class.${n.errorClass}\`, fallback)`: a helper that was handed the translator is
 * translating the string it was handed.
 */
function takesTranslator(call) {
  return call.arguments.some((arg) => {
    const a = unwrap(arg)
    return ts.isIdentifier(a) && TRANSLATOR_CALLEE.test(a.text)
  })
}

/** True when `name` is used as a translator argument anywhere in this file. */
function namePassedToTranslator(sf, name) {
  let found = false
  const walk = (node) => {
    if (found) return
    if (ts.isCallExpression(node) && isTranslatorCall(node)) {
      for (const arg of node.arguments) {
        const a = unwrap(arg)
        if (ts.isIdentifier(a) && a.text === name) {
          found = true
          return
        }
      }
    }
    ts.forEachChild(node, walk)
  }
  walk(sf)
  return found
}

/** The name of the function whose body contains `node`, when it has one. */
function enclosingFunctionName(node) {
  for (let n = node.parent; n; n = n.parent) {
    if (ts.isFunctionDeclaration(n) && n.name) return n.name.text
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer) return n.name.text
    if (ts.isMethodDeclaration(n) && ts.isIdentifier(n.name)) return n.name.text
  }
  return null
}

/** True when a call to `name` in this file is itself an argument of a translator call. */
function functionResultTranslated(sf, name) {
  let found = false
  const walk = (node) => {
    if (found) return
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === name
    ) {
      let parent = node.parent
      while (parent && (ts.isParenthesizedExpression(parent) || ts.isAsExpression(parent)))
        parent = parent.parent
      if (parent && ts.isCallExpression(parent) && isTranslatorCall(parent)) {
        found = true
        return
      }
    }
    ts.forEachChild(node, walk)
  }
  walk(sf)
  return found
}

export function reachesTranslator(node, sf) {
  let n = unwrap(node)
  for (;;) {
    const parent = n.parent
    if (!parent) return false
    if (
      ts.isParenthesizedExpression(parent) ||
      ts.isAsExpression(parent) ||
      ts.isSatisfiesExpression(parent) ||
      ts.isNonNullExpression(parent) ||
      ts.isTypeAssertionExpression(parent)
    ) {
      n = parent
      continue
    }
    if (ts.isConditionalExpression(parent)) {
      n = parent
      continue
    }
    if (ts.isCallExpression(parent) && parent.arguments.some((arg) => unwrap(arg) === n))
      return isTranslatorCall(parent) || takesTranslator(parent)
    if (
      ts.isVariableDeclaration(parent) &&
      parent.initializer === n &&
      ts.isIdentifier(parent.name)
    )
      return namePassedToTranslator(sf, parent.name.text)
    if (ts.isReturnStatement(parent) || ts.isArrowFunction(parent)) {
      const name = enclosingFunctionName(parent)
      return name ? functionResultTranslated(sf, name) : false
    }
    return false
  }
}

/** A key expression as literal and non-literal parts, or null when `node` is not one. */
function keyParts(node) {
  if (ts.isTemplateExpression(node)) {
    if (!KEY_HEAD.test(node.head.text)) return null
    const parts = [{ lit: node.head.text }]
    for (const span of node.templateSpans) {
      parts.push({ expr: span.expression }, { lit: span.literal.text })
    }
    return parts
  }
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const flat = []
    const walk = (n) => {
      if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken) {
        walk(n.left)
        walk(n.right)
      } else flat.push(n)
    }
    walk(node)
    if (!isStringLit(flat[0]) || !KEY_HEAD.test(flat[0].text)) return null
    if (flat.every(isStringLit)) return null
    return flat.map((n) => (isStringLit(n) ? { lit: n.text } : { expr: n }))
  }
  return null
}

/**
 * `{ keys, unresolved }` for one source file: the catalog keys its key expressions provably reach,
 * and each key expression that reaches nothing, with the reason. `isCatalogKey` says what a key is;
 * `isKeyHead` says whether an expression's literal head could start a catalog key at all, so a
 * dotted template that is not a key (a property path, a URL) is not reported. That test answers
 * only for a string nothing translates: an expression whose result is handed to a translator is a
 * key use whatever its head looks like, and it is reported as an unresolved key rather than
 * dropped (#7404).
 */
export function dynamicKeysFromSource(text, fileName, isCatalogKey, isKeyHead = () => true) {
  const sf = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true)
  const keys = new Set()
  const unresolved = []
  const notTranslator = []
  const seen = new Set()
  const visit = (node) => {
    const parts = keyParts(node)
    // Two questions decide whether an expression is a key use, and the head test is only one of
    // them. A head that names no catalog family used to end the matter, so an expression handed to
    // a translator was dropped unread: a key a screen paints and no catalog defines was reported
    // nowhere (#7404). The translator question is asked first, once, and answers on its own when
    // the head cannot.
    const translates = parts ? reachesTranslator(node, sf) : false
    if (parts && (translates || isKeyHead(parts[0].lit)) && !seen.has(node.pos)) {
      // The outermost expression owns its parts; a nested `+` chain is not read again.
      node.forEachChild?.(function mark(c) {
        seen.add(c.pos)
        c.forEachChild?.(mark)
      })
      const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1
      const shown = node.getText(sf).replace(/\s+/g, ' ').slice(0, 100)
      if (!translates) {
        notTranslator.push({ line, text: shown })
        return
      }
      let product = ['']
      let reason = null
      for (const part of parts) {
        const d = part.lit !== undefined ? new Set([part.lit]) : expressionDomain(part.expr, sf)
        if (!d) {
          reason = 'no provable domain'
          break
        }
        const nextProduct = []
        for (const head of product) for (const v of d) nextProduct.push(head + v)
        product = nextProduct
        if (product.length > PRODUCT_CAP) {
          reason = 'domain too large to enumerate'
          break
        }
      }
      if (!reason) {
        const bad = product.find((k) => !isCatalogKey(k))
        if (bad !== undefined) reason = `member is not a catalog key: ${bad}`
      }
      if (reason) unresolved.push({ line, text: shown, reason })
      else for (const k of product) keys.add(k)
      return
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return { keys, unresolved, notTranslator }
}
