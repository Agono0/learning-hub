/**
 * A call site passing a prop its component's type does not declare.
 *
 *   node scripts/check-prop-names.mjs [repo-root]
 *
 * Why this exists: a prop the type does not declare is spread onto whatever the component renders,
 * so it becomes an invalid attribute that changes nothing - or, when the prop was meant to change
 * behaviour, a handler that is silently discarded. Neither a test nor a screenshot sees it, and the
 * typecheck only sees the files it can reach (several of them do not fit on a 2 GB box). This is the
 * syntactic version that reads every file.
 *
 * It found `size="sm"` on thirteen Button call sites in six files, which is why Button has a `size`
 * prop, and `onOpen` on SearchResultRow, whose guard was being dropped. Both are fixed; the check
 * exists so the class stays fixed.
 *
 * What it cannot see, and each of these was a false positive it produced before the filter existed:
 *   1. Attributes a component inherits from its DOM base (`disabled`, `className`, `type`): the
 *      declared set is the full chain through @types/react, not just the component's own members.
 *   2. Icon libraries: `<Play className>` is lucide's Play, not the local Play component. A name
 *      imported from an icon package is skipped.
 *   3. Generic props type names resolved across files (`Props` in one file answering for another):
 *      types are resolved file-first, and a name declared in several files is only used when the
 *      import specifier resolves to exactly one of them.
 *   4. `ComponentProps<typeof X>` over a node_modules component (a Radix primitive): not resolvable
 *      without a checker. A props type whose chain is incomplete is skipped, not guessed at.
 *   5. A tag name bound to a local variable (`const Widget = w.component`) or a file-local component
 *      that is not exported: skipped, because the call site cannot mean another module's namesake.
 * Also skipped: `data-*` and `aria-*`, which are valid on any element, and `key`/`ref`/`children`.
 *
 * Read its exit code without a pipe: `node scripts/check-prop-names.mjs | tail` reports tail's
 * status, not this script's, which is how a failing run looks green.
 *
 * Limits: syntactic, so it sees no type information beyond the interfaces it can read; props that
 * arrive through a spread (`{...props}`) are invisible; and a prop passed with the right name but
 * the wrong type is a typecheck's job, not this one's. A hit here is a candidate until a typecheck
 * or a reading of the call site confirms it - which is what the allow list below records.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, dirname, resolve as resolvePath } from 'node:path'

import { loadTypeScript } from './lib/typescript-tool.mjs'

const ts = await loadTypeScript()
const ROOT = process.argv[2] ?? process.cwd()
const roots = ['apps/web/src', 'apps/web/app', 'packages']

function walk(dir, out = []) {
  let entries
  try {
    entries = readdirSync(dir)
  } catch {
    return out
  }
  for (const name of entries) {
    if (name === 'node_modules' || name === '.next' || name === 'dist' || name === '.turbo')
      continue
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) walk(p, out)
    else if (/\.tsx?$/.test(name)) out.push(p)
  }
  return out
}

const files = []
for (const r of roots) walk(join(ROOT, r), files)

const DOM_RE =
  /(HTMLAttributes|SVGProps|ComponentProps|AriaAttributes|DetailedHTMLProps|DOMAttributes)/

const types = new Map() // "<file>::<name>" -> declaration
const typesByName = new Map() // "<name>" -> [keys], for a name imported from another file
const components = new Map()

/** Every attribute @types/react declares on a DOM element, so a permissive component is not
 *  reported for a prop the DOM base already declares (`disabled`, `title`, `aria-*`). */
const DOM_ATTRS = new Set()
/** @types/react's own interfaces, so a component extending ButtonHTMLAttributes gets exactly the
 *  attributes a <button> has (`disabled`, `type`) and not the ones only an <input> has (`size`). */
const REACT_TYPES = new Map()
{
  const reactTypes = [
    join(ROOT, 'node_modules/@types/react/index.d.ts'),
    join(ROOT, 'node_modules/@types/react/global.d.ts'),
  ]
  for (const path of reactTypes) {
    let text
    try {
      text = readFileSync(path, 'utf8')
    } catch {
      continue
    }
    const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
    const visit = (node) => {
      if (ts.isInterfaceDeclaration(node)) {
        const members = new Set(
          (node.members ?? []).map((m) => m.name?.getText?.()).filter(Boolean),
        )
        const bases = (node.heritageClauses ?? []).flatMap((h) => h.types.map((t) => t.getText()))
        REACT_TYPES.set(node.name.getText(), { members, bases })
        if (/Attributes$|^DOMAttributes$|^AriaAttributes$/.test(node.name.getText())) {
          for (const m of members) DOM_ATTRS.add(m)
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
}

function sf(file) {
  const text = readFileSync(file, 'utf8')
  const kind = file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  return ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind)
}

function typeNameFromNode(node) {
  if (!node) return null
  if (ts.isTypeReferenceNode(node)) return node.typeName.getText()
  if (ts.isTypeLiteralNode(node)) return '__literal__'
  return null
}

function membersOfTypeLiteral(node) {
  const out = []
  for (const m of node.members ?? []) {
    if (m.name && (ts.isIdentifier(m.name) || ts.isStringLiteral(m.name)))
      out.push(m.name.getText())
  }
  return out
}

for (const file of files) {
  const source = sf(file)
  const visit = (node) => {
    if (ts.isInterfaceDeclaration(node)) {
      const members = new Set((node.members ?? []).map((m) => m.name?.getText?.()).filter(Boolean))
      const bases = (node.heritageClauses ?? []).flatMap((h) => h.types.map((t) => t.getText()))
      const key = `${file}::${node.name.getText()}`
      types.set(key, {
        members,
        bases,
        dom:
          bases.some((b) => DOM_RE.test(b)) ||
          node.members.some((m) => ts.isIndexSignatureDeclaration(m)),
        file,
      })
      if (!typesByName.has(node.name.getText())) typesByName.set(node.name.getText(), [])
      typesByName.get(node.name.getText()).push(key)
    } else if (ts.isTypeAliasDeclaration(node) && ts.isTypeLiteralNode(node.type)) {
      const key = `${file}::${node.name.getText()}`
      types.set(key, {
        members: new Set(membersOfTypeLiteral(node.type)),
        bases: [],
        dom: false,
        file,
      })
      if (!typesByName.has(node.name.getText())) typesByName.set(node.name.getText(), [])
      typesByName.get(node.name.getText()).push(key)
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
}

/**
 * The type a heritage clause really inherits from. `Omit<X, 'k'>` / `Pick` / `Partial` wrap the real
 * base, so the wrapper's type argument is the base; anything else is its own name with the type
 * arguments stripped (`ButtonHTMLAttributes<HTMLButtonElement>` -> `ButtonHTMLAttributes`).
 */
function baseTarget(base) {
  const wrapped = base.match(/^(Omit|Pick|Partial|Required|Readonly)<([\s\S]*)>/)
  if (wrapped) return wrapped[2].split(',')[0].trim()
  return base.replace(/<[\s\S]*$/, '').trim()
}

function lookupType(name, fromFile) {
  const bare = name.replace(/<.*$/s, '').split('.').pop()
  const local = types.get(`${fromFile}::${bare}`)
  if (local) return local
  const candidates = typesByName.get(bare) ?? []
  if (candidates.length === 1) return types.get(candidates[0])
  return null
}

/**
 * Resolved chains, keyed by the file they were resolved from and the name: a name is file-first, so
 * one tree can hold two types of the same name. Without this a diamond in a base chain resolves
 * twice, and the second visit would answer "unknown" because the first one put it on the path.
 */
const resolvedTypes = new Map()

/**
 * The members of `name`'s whole chain.
 *
 * `complete` is the flag the caller's guard reads: it means every base in the chain resolved to a
 * type this script can read, so the member set is the declared surface and a prop missing from it is
 * a prop the type does not declare. A chain that hits a name it cannot resolve - a Radix primitive
 * behind `ComponentProps`, a name declared in several files - is `complete: false`, and the caller
 * skips the call site rather than judging it against part of its type. A cycle is incomplete for the
 * same reason: it is a chain this reader cannot finish.
 */
function resolveMembers(name, path = new Set(), fromFile = '') {
  const key = `${fromFile}::${name}`
  const memo = resolvedTypes.get(key)
  if (memo) return memo
  if (!name || path.has(name))
    return { members: new Set(), dom: false, known: false, complete: false }
  const nextPath = new Set(path).add(name)
  const bare = name.replace(/<.*$/s, '').split('.').pop()
  const t = lookupType(name, fromFile)
  // A name that merely looks like a DOM attributes type (`ComponentProps`, which is a type alias
  // over a Radix primitive) proves nothing: only an interface @types/react actually declares does.
  const genericDom = DOM_RE.test(name) && REACT_TYPES.has(bare)
  const react = t ? null : REACT_TYPES.get(bare)
  if (!t && !react) return { members: new Set(), dom: genericDom, known: false, complete: false }

  const members = new Set()
  let dom = genericDom
  let complete = true
  if (react) {
    for (const m of react.members) members.add(m)
    dom = dom || /Attributes$|^DOMAttributes$|^AriaAttributes$/.test(bare)
    for (const base of react.bases) {
      const r = resolveMembers(baseTarget(base), nextPath, fromFile)
      for (const m of r.members) members.add(m)
      dom = dom || r.dom
      if (!r.known || !r.complete) complete = false
    }
  } else {
    for (const m of t.members) members.add(m)
    dom = dom || t.dom
    for (const base of t.bases) {
      // `Omit<X, 'k'>` / `Pick<...>` / `Partial<X>`: the permissiveness of X survives the wrapper.
      const r = resolveMembers(baseTarget(base), nextPath, fromFile)
      for (const m of r.members) members.add(m)
      dom = dom || r.dom || DOM_RE.test(base)
      if (!r.known || !r.complete) complete = false
    }
  }
  const result = { members, dom, known: true, complete }
  resolvedTypes.set(key, result)
  return result
}

/** A component that destructures `...rest` and spreads it on a node accepts anything. */
function hasRestParam(param) {
  if (!param || !ts.isObjectBindingPattern(param.name)) return false
  return param.name.elements.some((e) => Boolean(e.dotDotDotToken))
}

function propsOf(param) {
  if (!param) return null
  const typeNode = param.type
  if (typeNode && ts.isTypeReferenceNode(typeNode)) {
    const n = typeNode.typeName.getText()
    if (
      (n === 'FC' || n === 'PropsWithChildren' || n === 'React.FC') &&
      typeNode.typeArguments?.length
    ) {
      return typeNameFromNode(typeNode.typeArguments[0])
    }
  }
  return typeNameFromNode(typeNode)
}

function literalMembers(param) {
  const t = param?.type
  if (t && ts.isTypeLiteralNode(t)) return new Set(membersOfTypeLiteral(t))
  return null
}

function recordComponent(name, param, file) {
  if (!name) return
  const entry = {
    file,
    propsType: propsOf(param),
    literal: literalMembers(param),
    rest: hasRestParam(param),
  }
  if (!components.has(name)) components.set(name, [])
  components.get(name).push(entry)
}

for (const file of files) {
  if (!file.endsWith('.tsx')) continue
  const source = sf(file)
  const visit = (node) => {
    if (ts.isFunctionDeclaration(node) && node.name && node.parameters.length >= 1) {
      // Local components count: a file-local `SearchResultRow` is a different component from an
      // exported one of the same name, and it is the one its own call sites mean.
      if (/^[A-Z]/.test(node.name.getText()))
        recordComponent(node.name.getText(), node.parameters[0], file)
    }
    if (ts.isVariableStatement(node)) {
      const exported = node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
      for (const d of node.declarationList.declarations) {
        if (!exported || !d.name || !ts.isIdentifier(d.name)) continue
        const name = d.name.getText()
        if (!/^[A-Z]/.test(name)) continue
        const init = d.initializer
        if (!init) continue
        if (ts.isArrowFunction(init) || ts.isFunctionExpression(init))
          recordComponent(name, init.parameters[0], file)
        else if (ts.isCallExpression(init)) {
          for (const arg of init.arguments) {
            if (
              (ts.isArrowFunction(arg) || ts.isFunctionExpression(arg)) &&
              arg.parameters.length >= 1
            ) {
              recordComponent(name, arg.parameters[0], file)
              break
            }
          }
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
}

const APPEARANCE =
  /^(size|variant|tone|color|colour|full|block|wide|rounded|shape|appearance|emphasis|level|kind|weight|align|position|placement|scale|spacing|gap|padding|radius|theme|accent|outline|fill|density|layout|width|height|minWidth|maxWidth)$/i
const BEHAVIOUR =
  /^(disabled|enabled|hidden|loading|busy|open|closed|collapsed|expanded|readonly|readOnly|required|invalid|error|active|selected|checked|pressed|interactive|clickable|focusable|autoFocus|tabIndex|preventClose|dismissible|closeOn|sticky|fixed|muted|silent|blocking)$/i
// `data-*` and `aria-*` are valid on any element, so a component that spreads rest onto a node
// accepts them whatever its type says.
const IGNORE = new Set(['key', 'ref', 'children'])
const ALWAYS_VALID = /^(data-|aria-)/

const ICON_LIBS =
  /^(lucide-react|react-icons|@heroicons|@radix-ui\/react-icons|react-feather|@tabler\/icons-react)/
const findings = []

/**
 * What the verdict could not judge, counted where the skip happens rather than derived afterwards:
 * a count computed by subtraction drifts the first time a path is added. The summary prints it so
 * "0 hit(s)" carries the number of call sites behind it - without a denominator a resolution
 * regression moves sites from judged to skipped and the output is byte-identical.
 */
const coverage = {
  judged: 0,
  skippedIncompleteChain: 0,
  skippedNoDeclaration: 0,
  skippedLocalVariable: 0,
  skippedIconImport: 0,
  skippedNotPlainTag: 0,
}
for (const file of files) {
  if (!file.endsWith('.tsx')) continue
  const source = sf(file)
  /** local name -> module it was imported from, so `<Play className>` is not read as the local
   *  Play component when the file means lucide's Play icon. */
  const importedFrom = new Map()
  const localVars = new Set()
  const collectImports = (node) => {
    if (
      ts.isImportDeclaration(node) &&
      node.importClause &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      const mod = node.moduleSpecifier.text
      const named = node.importClause.namedBindings
      if (named && ts.isNamedImports(named)) {
        for (const el of named.elements) importedFrom.set(el.name.getText(), mod)
      }
      if (node.importClause.name) importedFrom.set(node.importClause.name.getText(), mod)
    }
    ts.forEachChild(node, collectImports)
  }
  collectImports(source)
  const collectVars = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name))
      localVars.add(node.name.getText())
    ts.forEachChild(node, collectVars)
  }
  collectVars(source)
  const visit = (node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName
      if (ts.isIdentifier(tag)) {
        const name = tag.getText()
        const from = importedFrom.get(name)
        if (from && ICON_LIBS.test(from)) {
          coverage.skippedIconImport += 1
          return
        }
        let defs = components.get(name)
        // A component defined in this file wins over any namesake: the call site cannot mean another
        // module's component unless it imports it, and a local one shadows that import anyway.
        if (defs) {
          const local = defs.filter((d) => d.file === file)
          if (local.length) defs = local
        }
        // Two components can share a name in different files. The import says which one this file
        // means, so prefer the definition whose file the specifier resolves to.
        if (defs && from) {
          const spec = from.startsWith('@/')
            ? join(ROOT, 'apps/web/src', from.slice(2))
            : from.startsWith('.')
              ? resolvePath(dirname(file), from)
              : null
          if (spec) {
            const match = defs.filter(
              (d) => d.file.replace(/\.tsx?$/, '') === spec.replace(/\.tsx?$/, ''),
            )
            if (match.length) defs = match
          }
        }
        // `const Widget = w.component` then <Widget />: a variable holding a component, whose props
        // live in the registry rather than in a declaration here.
        if (localVars.has(name) && !(defs ?? []).some((d) => d.file === file)) {
          coverage.skippedLocalVariable += 1
          return
        }
        if (defs) {
          const members = new Set()
          let known = false
          let sawIncomplete = false
          let sawUnknown = false
          for (const d of defs) {
            if (d.literal) {
              for (const m of d.literal) members.add(m)
              known = true
              continue
            }
            const r = resolveMembers(d.propsType, new Set(), d.file)
            if (r.known && r.complete) {
              for (const m of r.members) members.add(m)
              known = true
            } else if (r.known) sawIncomplete = true
            else sawUnknown = true
          }
          const attrs = node.attributes.properties
            .filter((a) => ts.isJsxAttribute(a))
            .map((a) => a.name.getText())
          if (known) {
            coverage.judged += 1
            for (const a of attrs) {
              if (IGNORE.has(a) || ALWAYS_VALID.test(a) || members.has(a)) continue
              const line = source.getLineAndCharacterOfPosition(node.getStart()).line + 1
              const severity = BEHAVIOUR.test(a)
                ? 'behaviour'
                : APPEARANCE.test(a)
                  ? 'appearance'
                  : 'inert'
              findings.push({
                component: name,
                prop: a,
                file: relative(ROOT, file),
                line,
                componentFile: relative(ROOT, defs[0].file),
                domRest: false,
                severity,
              })
            }
          } else if (sawIncomplete) coverage.skippedIncompleteChain += 1
          else if (sawUnknown) coverage.skippedNoDeclaration += 1
          else coverage.skippedNoDeclaration += 1
        } else {
          // Nothing declares this tag locally: there is no props type to judge the site against.
          coverage.skippedNoDeclaration += 1
        }
      } else {
        // <Foo.Bar /> - a member expression, not a name this check can resolve to a declaration.
        coverage.skippedNotPlainTag += 1
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
}

/**
 * A JSX tag with no binding at all: not imported, not declared in the file, not an intrinsic.
 *
 * This is the cheapest available proxy for "does it build" on a box that cannot run `next build`:
 * `<Highlight />` in a page that never imports Highlight is a hard compile error, and every page
 * with one is a deployment that fails for a reason nobody would guess from the diff.
 */
const unbound = []
for (const file of files) {
  if (!file.endsWith('.tsx')) continue
  const source = sf(file)
  const imported = new Set()
  const declared = new Set()
  const collect = (node) => {
    if (ts.isImportDeclaration(node) && node.importClause) {
      if (node.importClause.name) imported.add(node.importClause.name.getText())
      const named = node.importClause.namedBindings
      if (named && ts.isNamedImports(named))
        for (const el of named.elements) imported.add(el.name.getText())
      if (named && ts.isNamespaceImport(named)) imported.add(named.name.getText())
    }
    if (ts.isFunctionDeclaration(node) && node.name) declared.add(node.name.getText())
    if (ts.isClassDeclaration(node) && node.name) declared.add(node.name.getText())
    // Destructuring binds too: `{ icon: Icon }` in a parameter and `const { as: Component = 'div' }`
    // both make <Icon /> and <Component /> bound names, which is most of what a naive scan calls
    // unbound.
    if (ts.isBindingElement(node) && ts.isIdentifier(node.name)) declared.add(node.name.getText())
    if (ts.isVariableDeclaration(node)) {
      const names = (n) => {
        if (ts.isIdentifier(n)) declared.add(n.getText())
        else if (ts.isObjectBindingPattern(n) || ts.isArrayBindingPattern(n))
          for (const el of n.elements) if (ts.isBindingElement(el)) names(el.name)
      }
      names(node.name)
    }
    if (ts.isTypeAliasDeclaration(node)) declared.add(node.name.getText())
    if (ts.isInterfaceDeclaration(node)) declared.add(node.name.getText())
    ts.forEachChild(node, collect)
  }
  collect(source)
  const visit = (node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName
      if (ts.isIdentifier(tag)) {
        const name = tag.getText()
        // A lowercase tag is an intrinsic; an uppercase one has to be bound somewhere.
        if (/^[A-Z]/.test(name) && !imported.has(name) && !declared.has(name)) {
          unbound.push({
            file: relative(ROOT, file),
            line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1,
            tag: name,
          })
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
}

/**
 * Entries that are known and not this check's to report, each with the reason it is not a props
 * defect. Keep this list empty of anything unvalidated: an allow entry without a reason is the
 * amnesty that makes a check worthless.
 */
const ALLOW = new Map()

/**
 * Unbound JSX tags that are known and owned elsewhere. A tag with no binding does not compile, so
 * an entry here is a defect recorded rather than a false positive: it stays until its owner fixes
 * it, and it is printed on every run.
 */
const ALLOW_UNBOUND = new Map()

const key = (f) => `${f.file}:${f.line}:${f.component}.${f.prop}`
const unexpected = findings.filter((f) => !ALLOW.has(key(f)))
const unboundKey = (u) => `${u.file}:${u.line}:${u.tag}`
const unexpectedUnbound = unbound.filter((u) => !ALLOW_UNBOUND.has(unboundKey(u)))
const bySeverity = findings.reduce((acc, f) => {
  acc[f.severity] = (acc[f.severity] ?? 0) + 1
  return acc
}, {})

console.log(
  `prop names: ${files.length} files, ${components.size} components, ${coverage.judged} call site(s) judged, ` +
    `${coverage.skippedIncompleteChain + coverage.skippedNoDeclaration + coverage.skippedLocalVariable + coverage.skippedIconImport + coverage.skippedNotPlainTag} skipped ` +
    `(${coverage.skippedIncompleteChain} incomplete chain, ${coverage.skippedNoDeclaration} no declaration, ` +
    `${coverage.skippedLocalVariable} local variable, ${coverage.skippedIconImport} icon import, ` +
    `${coverage.skippedNotPlainTag} not a plain tag), ${findings.length} hit(s) ` +
    `(${
      Object.entries(bySeverity)
        .map(([k, v]) => `${k} ${v}`)
        .join(', ') || 'none'
    }), ` +
    `${ALLOW.size} allowed`,
)
for (const f of unexpected) {
  console.log(
    `  ${f.severity.toUpperCase()} ${f.file}:${f.line} <${f.component} ${f.prop}> (declared in ${f.componentFile})`,
  )
}
if (unexpected.length > 0) {
  console.log('\nA prop a component does not declare is silently spread onto whatever it renders.')
  console.log('Either the component should accept it, or the call site should not pass it.')
  process.exit(1)
}
console.log('ok: every call site passes props its component declares, or an allowed exception')

console.log(
  `\nunbound jsx tags: ${unbound.length} in ${new Set(unbound.map((u) => u.file)).size} file(s), ` +
    `${ALLOW_UNBOUND.size} recorded`,
)
for (const u of unbound) {
  const known = ALLOW_UNBOUND.get(unboundKey(u))
  console.log(
    `  ${known ? 'RECORDED' : 'UNBOUND'} ${u.file}:${u.line} <${u.tag}>${known ? ` - ${known}` : ''}`,
  )
}
if (unexpectedUnbound.length > 0) {
  console.log('\nA JSX tag with no import and no declaration does not compile.')
  process.exit(1)
}
