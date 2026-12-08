#!/usr/bin/env node
/**
 * Two binding errors in the files nothing typechecks: a name bound twice in one file, and a name
 * used where no binding exists.
 *
 * Why this exists. `4b8fc022a` ("The list routes read the caller's workspace, rebased onto current
 * main") imported the same binding twice in two files: `writeScope` on consecutive lines in
 * `apps/web/src/server/handlers/planner/blocks/route.ts:26-27`, and `inCurriculumWorkspace` at
 * `packages/db/src/repos/notes-import.ts:21,46`. Both are TS2300 and both are an ESM early error,
 * so both are build failures rather than style. The second one is in `@learning-hub/db`, which is
 * exactly what `pr-checks.yml:29-34` typechecks, so it would have failed the first PR to run that
 * workflow. `apps/web` is explicitly out of that typecheck and `ci.yml` is `disabled_manually`, so
 * nothing looked at either file. This scan is the substitute that is available on this box.
 *
 * Two passes, and they are not equally strong. Read the limits before trusting either.
 *
 * **Pass 1, duplicate bindings, is exact.** A name imported twice, or declared twice at file top
 * level, is an error whatever the types are. No false positives: if this pass names a file, that
 * file does not compile.
 *
 * **Pass 2, used with no binding, is a candidate list and must be read line by line.** It has no
 * scope analysis, so:
 *
 * - **A binding this scan cannot see is a false positive, and that is the direction it fails in.**
 *   A multi-line destructured parameter whose type contains a function type
 *   (`function Row({\n  t,\n}: Props)`) is not recognised, so its `t` reads as unbound. On this tree
 *   that one shape is most of the list: 9,668 candidates on this tree, `t` alone 2,803, `T` 991.
 *   That is why the candidate pass is off by default and why it is not a gate.
 * - **Scope is read from braces, not from the language.** A binding is visible in the block that
 *   encloses it, a parameter in the body that follows its list, and an import or a top-level
 *   declaration in the whole file. A binding this rule gives too wide a scope is a false negative;
 *   one it gives too narrow a scope is a false positive. A `const t` inside one function no longer
 *   silences a `t(` outside it, which was the shape that hid real ones.
 * - **It only looks at call targets and JSX tags** (`name(` and `<Name`), because that is where
 *   the unbound-translator class lives and both are readable without a parser. A bare identifier
 *   in an expression is not examined.
 * - **Globals are an allowlist in this file**, so a global missing from it is a false positive and
 *   a name that is both a global and a missing local is a false negative.
 * - **Member calls are skipped** (`obj.name(` is not a binding question), which also skips the
 *   case where the object itself is unbound.
 * - **A type-only reference is not a call**, so a wrong type name is invisible here.
 *
 * The exact pass runs by default and it alone decides the exit code, because a gate that fails on a
 * reading list is a gate someone turns off. **A list that teaches people to ignore the scan is
 * worse than no list**, which is why the candidate pass is off by default and why it is not a gate.
 * `--unbound` adds the candidate list to the output, and then candidates count as findings too;
 * `--only=unbound` runs just that pass; `--roots=a,b` picks the trees (default `apps,packages`);
 * `--json` prints the same thing as data.
 *
 * Exit codes: 0 clean, 1 a duplicate binding (or a candidate, when the candidate pass was asked
 * for), 2 the scan could not run. `LH_GATE_ROOT` points the scan at another tree, which is how the
 * test plants a duplicate in a scratch copy.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { extname, join, relative } from 'node:path'
import { blankNonCode } from './check-arg-order.mjs'

const ROOT = process.env.LH_GATE_ROOT ?? process.cwd()
const EXTENSIONS = new Set(['.ts', '.tsx', '.mts', '.cts'])
const SKIP = new Set(['node_modules', '.next', 'dist', 'build', 'coverage', '.turbo', '.git'])

/** Names that exist without a binding in the file. A missing entry here is a false positive. */
const GLOBALS = new Set([
  'AbortController', 'AbortSignal', 'Array', 'ArrayBuffer', 'BigInt', 'Blob', 'Boolean', 'Buffer',
  'CustomEvent', 'DataView', 'Date', 'Error', 'EvalError', 'Event', 'EventTarget', 'File',
  'FileReader', 'FormData', 'Function', 'Headers', 'Image', 'Infinity', 'Intl', 'IntersectionObserver',
  'JSON', 'Map', 'Math', 'MutationObserver', 'NaN', 'Number', 'Object', 'Promise', 'Proxy',
  'RangeError', 'ReferenceError', 'Reflect', 'RegExp', 'Request', 'ResizeObserver', 'Response',
  'Set', 'String', 'Symbol', 'SyntaxError', 'TypeError', 'URIError', 'URL', 'URLSearchParams',
  'WeakMap', 'WeakSet', 'alert', 'atob', 'btoa', 'cancelAnimationFrame', 'clearInterval',
  'clearTimeout', 'confirm', 'console', 'crypto', 'decodeURI', 'decodeURIComponent', 'document',
  'encodeURI', 'encodeURIComponent', 'exports', 'fetch', 'globalThis', 'history', 'isFinite',
  'isNaN', 'localStorage', 'location', 'module', 'navigator', 'parseFloat', 'parseInt',
  'performance', 'process', 'prompt', 'queueMicrotask', 'requestAnimationFrame', 'require',
  'sessionStorage', 'setInterval', 'setTimeout', 'structuredClone', 'window', '__dirname',
  '__filename',
])

/** Keywords that a call-shaped regex can catch. */
const KEYWORDS = new Set([
  'if', 'for', 'while', 'switch', 'catch', 'function', 'return', 'typeof', 'instanceof', 'await',
  'async', 'do', 'else', 'new', 'delete', 'void', 'in', 'of', 'case', 'throw', 'super', 'this',
  'yield', 'constructor', 'import', 'export', 'default', 'class', 'extends', 'try', 'finally',
  'as', 'is', 'keyof', 'satisfies', 'infer', 'asserts', 'readonly', 'declare', 'namespace',
])

function files(roots) {
  const out = []
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (SKIP.has(entry.name)) continue
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (EXTENSIONS.has(extname(entry.name))) out.push(full)
    }
  }
  for (const root of roots) {
    const full = join(ROOT, root)
    try {
      if (statSync(full).isDirectory()) walk(full)
    } catch {
      /* a root this tree does not have is not a failure */
    }
  }
  return out
}

/** Brace depth at every offset, so a declaration can be told from a nested shadow. */
function depths(code) {
  const out = new Array(code.length)
  let depth = 0
  for (let i = 0; i < code.length; i += 1) {
    const ch = code[i]
    if (ch === '}') depth -= 1
    out[i] = depth
    if (ch === '{') depth += 1
  }
  return out
}

const lineAt = (text, index) => text.slice(0, index).split('\n').length

/**
 * Every name an import declaration binds.
 *
 * Run against the blanked text, where a module specifier is already spaces - which is why this
 * does not match the quoted path. It ends at the end of the line instead, so a commented-out import
 * cannot reach it and a multi-line named list still can.
 */
function importBindings(code) {
  const found = []
  const re = /^[ \t]*import\s+(?:type\s+)?(?:([A-Za-z_$][\w$]*)\s*,?\s*)?(?:\*\s+as\s+([A-Za-z_$][\w$]*))?(?:\{([\s\S]*?)\})?[^\n]*$/gm
  let m
  while ((m = re.exec(code)) !== null) {
    if (m[1]) found.push({ name: m[1], index: m.index, kind: 'value' })
    if (m[2]) found.push({ name: m[2], index: m.index, kind: 'value' })
    if (m[3]) {
      for (const part of m[3].split(',')) {
        const cleaned = part.replace(/\btype\s+/, '').trim()
        if (!cleaned) continue
        const bound = cleaned.includes(' as ') ? cleaned.split(' as ').pop().trim() : cleaned
        if (/^[A-Za-z_$][\w$]*$/.test(bound)) found.push({ name: bound, index: m.index, kind: 'value' })
      }
    }
  }
  return found
}

/**
 * Every declaration name in the file, at any depth. Used for the bound set, where being generous
 * only makes pass 2 quieter.
 */
function declarationNames(code) {
  const found = []
  const re = /\b(?:function\*?|const|let|var|class|interface|type|enum)\s+([A-Za-z_$][\w$]*)/g
  let m
  while ((m = re.exec(code)) !== null) found.push({ name: m[1], index: m.index })
  return found
}

/**
 * Declarations that are bindings of the file itself: line-anchored and unindented, so `as const
 * satisfies T` mid-expression and a nested shadow are not read as declarations. Those two are what
 * made a first draft report 389 duplicates on this tree, every one of them false.
 */
function topLevelDeclarations(code, depth) {
  const found = []
  const re = /^(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:async\s+)?(function\*?|const|let|var|class|interface|type|enum)\s+([A-Za-z_$][\w$]*)/gm
  let m
  while ((m = re.exec(code)) !== null) {
    if (depth[m.index] !== 0) continue
    const keyword = m[1]
    const kind =
      keyword === 'interface'
        ? 'interface'
        : keyword === 'type'
          ? 'type'
          : keyword === 'class' || keyword === 'enum'
            ? 'both'
            : 'value'
    const signature = keyword.startsWith('function') ? isSignature(code, m.index + m[0].length) : false
    found.push({ name: m[2], index: m.index, kind, signature })
  }
  return found
}

/**
 * A function declaration with no body. The parameter list is matched by depth, then a return type is
 * read: a brace that closes on the same line it opened is an inline object type (`): { a: string }`),
 * and a brace whose close is on a later line is a body.
 *
 * The shape this reads wrong, stated here so it is not mistaken for a proof: a one-line body -
 * `function f(): number { return 1 }` - looks exactly like an inline object return type, so it is
 * read as a signature and two one-line implementations of one name would not be reported. Nothing
 * in this tree writes a body on one line.
 */
function isSignature(code, from) {
  const open = code.indexOf('(', from)
  if (open < 0) return false
  let depth = 0
  let i = open
  for (; i < code.length; i += 1) {
    if (code[i] === '(') depth += 1
    else if (code[i] === ')') {
      depth -= 1
      if (depth === 0) break
    }
  }
  let j = i + 1
  while (j < code.length && /\s/.test(code[j])) j += 1
  if (code[j] !== ':') return code[j] !== '{'

  const lineOf = (at) => code.slice(0, at).split('\n').length
  let nested = 0
  for (; j < code.length; j += 1) {
    const ch = code[j]
    if (ch === '(' || ch === '[' || ch === '<') nested += 1
    else if (ch === ')' || ch === ']' || ch === '>') nested -= 1
    else if (ch === '{') {
      if (nested === 0) {
        let close = j + 1
        let inner = 1
        while (close < code.length && inner > 0) {
          if (code[close] === '{') inner += 1
          else if (code[close] === '}') inner -= 1
          close += 1
        }
        return lineOf(j) === lineOf(close - 1)
      }
      nested += 1
    } else if (ch === '}') nested -= 1
    else if ((ch === '\n' || ch === ';') && nested === 0) return true
  }
  return true
}

/** Names bound by a destructuring pattern: `const { t } = useAppTranslator()` binds `t`. */
function destructuredNames(code) {
  const found = []
  const re = /\b(?:const|let|var)\s*(\{[^{}]*\}|\[[^[\]]*\])\s*(?:=|of|in)(?![A-Za-z0-9_$])/g
  let m
  while ((m = re.exec(code)) !== null) {
    const pattern = m[1]
    const inner = pattern.slice(1, -1)
    for (const raw of inner.split(',')) {
      const part = raw.trim().replace(/^\.\.\./, '')
      if (!part) continue
      const after = part.includes(':') ? part.split(':').pop().trim() : part
      const name = after.split('=')[0].trim()
      if (/^[A-Za-z_$][\w$]*$/.test(name)) found.push({ name, index: m.index })
    }
  }
  const param = /\(([^()]*)\)\s*(?:=>|:)/g
  while ((m = param.exec(code)) !== null) {
    for (const raw of m[1].split(',')) {
      const part = raw.trim()
      if (!/^[\[{]/.test(part)) continue
      const inner = part.replace(/^[\[{]/, '').replace(/[\]}]$/, '')
      for (const piece of inner.split(',')) {
        const after = piece.includes(':') ? piece.split(':').pop().trim() : piece.trim()
        const name = after.split('=')[0].trim().replace(/^\.\.\./, '')
        if (/^[A-Za-z_$][\w$]*$/.test(name)) found.push({ name, index: m.index })
      }
    }
  }
  return found
}

/** Parameter and catch bindings, which pass 2 needs so a parameter is not read as unbound. */
function parameterNames(code) {
  const found = []
  const re = /\(([^()]*)\)\s*(?:=>|:\s*[^{]*\{|:)/g
  let m
  while ((m = re.exec(code)) !== null) {
    for (const part of m[1].split(',')) {
      const cleaned = part.replace(/[:?].*$/, '').replace(/[{}[\]]/g, ' ').trim()
      for (const name of cleaned.split(/\s+/)) {
        if (/^[A-Za-z_$][\w$]*$/.test(name)) found.push({ name, index: m.index })
      }
    }
  }
  const catchRe = /catch\s*\(\s*([A-Za-z_$][\w$]*)/g
  while ((m = catchRe.exec(code)) !== null) found.push({ name: m[1], index: m.index })
  return found
}

/** The innermost `{` open at every offset, so a binding can be given the block it belongs to. */
function innermostBlocks(code) {
  const out = new Array(code.length)
  const stack = []
  for (let i = 0; i < code.length; i += 1) {
    out[i] = stack.length ? stack[stack.length - 1] : -1
    if (code[i] === '{') stack.push(i)
    else if (code[i] === '}') stack.pop()
  }
  return out
}

/** The offset of the `}` that closes the `{` at `open`, or the end of the file. */
function closingBrace(code, open) {
  let depth = 0
  for (let i = open; i < code.length; i += 1) {
    if (code[i] === '{') depth += 1
    else if (code[i] === '}') {
      depth -= 1
      if (depth === 0) return i
    }
  }
  return code.length - 1
}

/** The `{` that opens the body after a parameter list starting at `open`, or -1. */
function bodyAfter(code, open) {
  let depth = 0
  for (let i = open; i < code.length; i += 1) {
    if (code[i] === '(') depth += 1
    else if (code[i] === ')') {
      depth -= 1
      if (depth === 0) {
        for (let j = i + 1; j < code.length; j += 1) {
          if (code[j] === '{') return j
          if (code[j] === ';' || code[j] === '\n') return -1
        }
        return -1
      }
    }
  }
  return -1
}

/**
 * Names that are types, so a call-shaped match on one is a type position rather than a call. A DOM or
 * SVG interface is never called as a function - constructing one goes through `new`, which the call
 * pass already skips - and a name the file declares as an interface, a type or an enum is a type even
 * when a parenthesis follows it.
 */
const DOM_TYPE = /^(?:HTML|SVG|MathML)[A-Z]\w*$|^(?:Element|Node|NodeList|Document|Window|EventTarget)$|^[A-Z]\w*Event$/

/** Every name the file declares as a type, at any depth. */
function typeNames(code) {
  const found = new Set()
  const re = /\b(?:interface|type|enum)\s+([A-Za-z_$][\w$]*)/g
  let m
  while ((m = re.exec(code)) !== null) found.add(m[1])
  return found
}

/** The names a destructuring pattern binds, given the text inside its braces or brackets. */
function patternNames(inner) {
  const names = []
  for (const raw of inner.split(',')) {
    const part = raw.trim().replace(/^\.\.\./, '')
    if (!part) continue
    const after = part.includes(':') ? part.split(':').pop().trim() : part
    const name = after.split('=')[0].trim()
    if (/^[A-Za-z_$][\w$]*$/.test(name)) names.push(name)
  }
  return names
}

/**
 * The names a function declaration binds from its parameter list, destructuring included.
 *
 * `function RateTable({ t, title, rows }: { t: T; title: string })` is the shape the other readers
 * miss: the type after the colon holds braces, so a regex that stops at the first `{` never reaches
 * the parameters, and `t` read as unbound in thousands of places on this tree. The list is found by
 * matching parentheses instead of by pattern, so the type can be anything.
 */
function functionParameterBindings(code) {
  const found = []
  const re = /function\s*\*?\s*[A-Za-z_$][\w$]*\s*\(/g
  let m
  while ((m = re.exec(code)) !== null) {
    const open = m.index + m[0].length - 1
    let depth = 0
    let close = -1
    for (let i = open; i < code.length; i += 1) {
      if (code[i] === '(') depth += 1
      else if (code[i] === ')') {
        depth -= 1
        if (depth === 0) {
          close = i
          break
        }
      }
    }
    if (close < 0) continue
    const list = code.slice(open + 1, close)
    const parts = []
    let current = ''
    let braces = 0
    for (const char of list) {
      if (char === '{' || char === '[' || char === '(') braces += 1
      else if (char === '}' || char === ']' || char === ')') braces -= 1
      if (char === ',' && braces === 0) {
        parts.push(current)
        current = ''
        continue
      }
      current += char
    }
    parts.push(current)
    for (const part of parts) {
      const trimmed = part.trim()
      if (!trimmed) continue
      if (/^[{[]/.test(trimmed)) {
        const closeIndex = trimmed[0] === '{' ? trimmed.indexOf('}') : trimmed.indexOf(']')
        if (closeIndex < 0) continue
        for (const name of patternNames(trimmed.slice(1, closeIndex))) found.push({ name, index: open })
        continue
      }
      const name = trimmed.replace(/^\.\.\./, '').split(/[:=?]/)[0].trim()
      if (/^[A-Za-z_$][\w$]*$/.test(name)) found.push({ name, index: open })
    }
  }
  return found
}

export function scanSource(text, file = 'source.ts') {
  const code = blankNonCode(text)
  const depth = depths(code)
  const imports = importBindings(code)
  const declarations = declarationNames(code)
  const topLevel = [...imports, ...topLevelDeclarations(code, depth)]

  const grouped = new Map()
  for (const binding of topLevel) {
    if (!grouped.has(binding.name)) grouped.set(binding.name, [])
    grouped.get(binding.name).push(binding)
  }
  const duplicates = []
  for (const [name, bindings] of grouped) {
    if (bindings.length < 2) continue
    const implementations = bindings.filter(
      (b) => (b.kind === 'value' || b.kind === 'both') && !b.signature,
    )
    const aliases = bindings.filter((b) => b.kind === 'type')
    const clash =
      implementations.length > 1 ||
      aliases.length > 1 ||
      (bindings.some((b) => b.kind === 'both') && aliases.length > 0)
    if (!clash) continue
    duplicates.push({ file, name, lines: bindings.map((b) => lineAt(code, b.index)) })
  }

  // Scope, not a file-wide set. A `const t` inside one function used to silence every unbound `t(`
  // in the file, which is how a real one stayed invisible. Each binding now carries the range it is
  // visible in: the whole file for an import or a top-level declaration, and the enclosing block for
  // anything declared inside one. A parameter is visible in the body that follows its list.
  const blocks = innermostBlocks(code)
  const scopes = new Map()
  const bind = (name, index, body) => {
    const open = body ?? blocks[index] ?? -1
    const range = open < 0 ? [0, code.length - 1] : [open, closingBrace(code, open)]
    if (!scopes.has(name)) scopes.set(name, [])
    scopes.get(name).push(range)
  }
  for (const binding of imports) bind(binding.name, binding.index, -1)
  for (const binding of topLevelDeclarations(code, depth)) bind(binding.name, binding.index, -1)
  for (const binding of declarationNames(code)) bind(binding.name, binding.index)
  for (const binding of destructuredNames(code)) bind(binding.name, binding.index)
  for (const binding of parameterNames(code)) {
    const open = code.indexOf('(', binding.index)
    const body = open < 0 ? -1 : bodyAfter(code, open)
    bind(binding.name, binding.index, body === -1 ? undefined : body)
  }
  for (const binding of functionParameterBindings(code)) {
    bind(binding.name, binding.index, bodyAfter(code, binding.index))
  }

  /** Whether `name` is bound at `index` by a binding whose scope covers it. */
  const visible = (name, index) =>
    (scopes.get(name) ?? []).some(([from, to]) => index >= from && index <= to)

  const unbound = []
  const report = (name, index) => {
    if (GLOBALS.has(name) || KEYWORDS.has(name)) return
    if (!/^[A-Za-z_$][\w$]*$/.test(name)) return
    if (visible(name, index)) return
    unbound.push({ file, name, line: lineAt(code, index) })
  }

  const types = typeNames(code)
  const callRe = /([A-Za-z_$][\w$]*)\s*\(/g
  let m
  while ((m = callRe.exec(code)) !== null) {
    const before = code.slice(0, m.index).trimEnd()
    if (before.endsWith('.')) continue
    // A type position, not a call: a generic parameter list (`<T>(x: T)`), a declared type, a DOM
    // interface. These were 1,041 `T`, 143 `HTMLDivElement` and 119 `HTMLElement` on this tree.
    if (before.endsWith('<')) continue
    if (types.has(m[1]) || DOM_TYPE.test(m[1])) continue
    if (/\b(?:function|new|typeof)\s*$/.test(before)) continue
    // A type position, not a call: `x as Foo(`, `keyof Bar(`, `satisfies Baz(`.
    if (/\b(?:as|is|keyof|typeof|satisfies|infer|asserts|extends)\s*$/.test(before)) continue
    report(m[1], m.index)
  }
  const jsxRe = /<([A-Z][\w$]*)[\s/>]/g
  while ((m = jsxRe.exec(code)) !== null) {
    // A generic argument list reads as a tag: `useGsapReveal<HTMLDivElement>()` and `<T>(x: T)` both
    // look like `<Name>` to this regex. A type is not a component, so a declared type, a DOM
    // interface and a single capital (a generic parameter) are skipped here for the same reason the
    // call pass skips them.
    if (types.has(m[1]) || DOM_TYPE.test(m[1]) || /^[A-Z]$/.test(m[1])) continue
    report(m[1], m.index)
  }

  return { duplicates, unbound }
}

function main(argv) {
  const roots = (argv.find((a) => a.startsWith('--roots=')) ?? '--roots=apps,packages').slice(8).split(',')
  const only =
    argv.find((a) => a.startsWith('--only='))?.slice(7) ??
    (argv.includes('--unbound') ? 'both' : 'duplicates')
  const json = argv.includes('--json')

  let list
  try {
    list = files(roots)
  } catch (error) {
    console.error(`check-binding-errors: could not read the tree: ${error.message}`)
    return 2
  }
  if (list.length === 0) {
    console.error(`check-binding-errors: no source files under ${roots.join(', ')} in ${ROOT}`)
    return 2
  }

  const duplicates = []
  const unbound = []
  for (const path of list) {
    let text
    try {
      text = readFileSync(path, 'utf8')
    } catch {
      continue
    }
    const result = scanSource(text, relative(ROOT, path))
    duplicates.push(...result.duplicates)
    unbound.push(...result.unbound)
  }

  const findings = only === 'unbound' ? [] : duplicates
  const candidates = only === 'duplicates' ? [] : unbound

  if (json) {
    console.log(JSON.stringify({ scanned: list.length, duplicates: findings, unbound: candidates }, null, 2))
  } else {
    for (const d of findings) {
      console.log(`${d.file}: ${d.name} bound ${d.lines.length} times, at lines ${d.lines.join(', ')}`)
    }
    for (const u of candidates) {
      console.log(`${u.file}:${u.line}: ${u.name} is called or rendered with no binding in the file`)
    }
    console.log(
      `check-binding-errors: ${list.length} files, ${findings.length} duplicate bindings (exact), ${candidates.length} unbound candidates (read each one)`,
    )
  }

  if (findings.length > 0) return 1
  if (candidates.length > 0 && only !== 'duplicates') return 1
  return 0
}

if (process.argv[1] && process.argv[1].endsWith('check-binding-errors.mjs')) {
  process.exit(main(process.argv.slice(2)))
}
