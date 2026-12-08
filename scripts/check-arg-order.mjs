#!/usr/bin/env node
/**
 * Argument-order scan for calls into `packages/db` and `packages/core` — from the apps and from the
 * packages themselves. Run via `node scripts/check-arg-order.mjs`.
 *
 * Why this exists: a function whose parameters are two things of the same shape is called with them
 * the other way round, and nothing catches it. On 2026-12-07 `createNote(scope, input)` was called as
 * `createNote(input, { db })` at three sites in `apps/web`: the workspace scope landed in the input
 * slot and the options object landed in the scope slot, so every capture wrote a note with no
 * workspace and answered success. No gate saw it. Every test that touched it passed, because the
 * function ran; it wrote a blank row and stamped the capture accepted. Typecheck would have caught it
 * and typecheck does not fit on this box, which is the same reason `check-scope-order` exists.
 *
 * The rule is the shape that caught it, not a heuristic that happens to agree with it: **an argument
 * whose name matches a different parameter than the slot it sits in.** `createNote(input, { db })`
 * puts `input` in `scope`, and `input` is param 1. That is the whole test.
 *
 * What this cannot see, stated here because a reader who believes it catches every argument-order bug
 * will stop looking:
 *
 * - **An alias.** `const f = createNote; f(input, { db })` is invisible: the scan matches the name the
 *   file imports, and a call through another name is a call to something it cannot resolve.
 * - **A swap where neither name resembles either parameter.** `f(body, row)` into `(scope, input)`
 *   passes here. The rule needs one of the two names to say which slot it belongs in.
 * - **A member chain in the wrong slot.** `f(row.id, other)` into `(to, id)` passes here: a chain's
 *   last segment names a field, so the scan reads plain identifiers only and never flags a chain
 *   (#8320). Reading the chain's last segment as an argument name instead flagged every correct
 *   `inReadScope(<table>.workspaceId, scope.workspaceId)` in the tree, which is what that change
 *   removed.
 * - **Anything that needs types.** Whether `{ db }` is assignable to the second parameter at all is a
 *   question only a typechecker answers; this reads names.
 * - **A binding it cannot tie to one declaration**: a name exported by more than one module and
 *   imported from a module that re-exports it. Those bindings are skipped, counted in the summary
 *   line, and held to a ceiling recorded in `scripts/arg-order-skipped-baseline.json`.
 *
 * The ceiling is here because the summary line was the only place `skipped` appeared and the exit
 * code never read it: a call whose binding could not be resolved was reported and then waved
 * through, so the check's green covered calls whose argument order it never examined. It is a count,
 * not a list, in the shape `scripts/check-api-flows.mjs` uses for the URL constructions it cannot
 * read: it may shrink, and anything above it fails. It is seeded from a measurement -
 * `node scripts/check-arg-order.mjs --write-skipped-baseline` - and until that file exists the count
 * is printed with every run and nothing fails, because a gate that goes red on every landing before
 * the number has ever been measured is a gate someone turns off.
 *
 * Exit codes: 0 clean, 1 a finding, a stale baseline entry, or unresolved bindings past the recorded
 * ceiling, 2 the scan could not run - which includes a tree with unresolved bindings and no ceiling
 * recorded, because those calls are exactly the ones the run cannot speak for.
 *
 * `LH_GATE_ROOT` points the scan at another tree, which is how `check-arg-order.test.mjs` plants a
 * swap in a scratch copy. The baseline is `scripts/arg-order-baseline.json`; its own `rule` field
 * states what may go in it.
 */
import { readdirSync, readFileSync, existsSync, statSync, writeFileSync } from 'node:fs'
import { join, dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { requireScanned } from './lib/require-scanned.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const ROOT = process.env.LH_GATE_ROOT ? resolve(process.env.LH_GATE_ROOT) : dirname(here)
const PACKAGES = ['db', 'core']
const APPS = ['web', 'server', 'mcp', 'cli', 'extension', 'native', 'worker']

const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', '.next', '.turbo', 'coverage'])
const SOURCE = /\.(ts|tsx)$/

/** Every source file under `dir`, repo-relative; a directory that is not there is empty, not an error. */
export function collectFiles(dir, root = ROOT) {
  const out = []
  const walk = (current) => {
    let entries
    try {
      entries = readdirSync(current, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (SKIP_DIRS.has(entry.name)) continue
      const path = join(current, entry.name)
      if (entry.isDirectory()) walk(path)
      else if (SOURCE.test(entry.name)) out.push(relative(root, path).split('\\').join('/'))
    }
  }
  walk(dir)
  return out.sort()
}

/**
 * Blank comments and string literals, keeping every offset and every newline where it was, so a line
 * number read off this text is the line number in the file. A call that only appears inside a string
 * is prose, not a call.
 */
export function blankComments(text) {
  return blank(text, false)
}

/**
 * Comments blanked to spaces and string literals replaced by a run of `0`s: a call that only appears
 * inside a string is prose, and a literal argument still has to occupy its own slot so the arguments
 * after it keep their positions.
 */
export function blankNonCode(text) {
  return blank(text, true)
}

/**
 * One pass over the text, because two regex passes get it wrong in both directions: a `/*` inside a
 * string blanks code as if it were a comment, and a `//` inside a string does the same from the other
 * side. Every replacement is the same length as what it replaced and keeps its newlines, so a line
 * number read off the result is the line number in the file.
 */
function blank(text, strings) {
  const out = text.split('')
  const fill = (from, to, char) => {
    for (let i = from; i < to; i += 1) if (out[i] !== '\n') out[i] = char
  }
  let i = 0
  while (i < text.length) {
    const ch = text[i]
    const next = text[i + 1]
    if (ch === '/' && next === '/') {
      let end = text.indexOf('\n', i)
      if (end < 0) end = text.length
      fill(i, end, ' ')
      i = end
      continue
    }
    if (ch === '/' && next === '*') {
      let end = text.indexOf('*/', i + 2)
      end = end < 0 ? text.length : end + 2
      fill(i, end, ' ')
      i = end
      continue
    }
    if (strings && (ch === "'" || ch === '"' || ch === '`')) {
      let end = i + 1
      while (end < text.length) {
        if (text[end] === '\\') {
          end += 2
          continue
        }
        if (text[end] === ch) break
        if (text[end] === '\n' && ch !== '`') break
        end += 1
      }
      const stop = Math.min(end + 1, text.length)
      fill(i, stop, '0')
      i = stop
      continue
    }
    i += 1
  }
  return out.join('')
}

/** Split on top-level commas: brackets and the angle brackets of a generic type do not split. */
export function splitTop(text) {
  const out = []
  let depth = 0
  let angle = 0
  let quote = null
  let current = ''
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (quote) {
      current += ch
      if (ch === quote && text[i - 1] !== '\\') quote = null
      continue
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch
      current += ch
      continue
    }
    if ('([{'.includes(ch)) depth += 1
    else if (')]}'.includes(ch)) depth -= 1
    else if (ch === '<' && depth === 0 && /[A-Za-z0-9_$>)\]]/.test(text[i - 1] ?? '')) angle += 1
    else if (ch === '>' && depth === 0 && angle > 0 && text[i - 1] !== '-') angle -= 1
    if (ch === ',' && depth === 0 && angle === 0) {
      out.push(current)
      current = ''
    } else current += ch
  }
  if (current.trim()) out.push(current)
  return out.map((part) => part.trim()).filter(Boolean)
}

/**
 * One parameter: its name, whether it can be left out, and whether it was destructured (which keeps a
 * hole in the list so the positions after it still line up).
 */
export function parseParam(text) {
  const flat = text.replace(/\s+/g, ' ').trim()
  const optional = /\?\s*:/.test(flat) || /[^=!<>]=[^=]/.test(flat)
  // A destructured parameter binds its own names, so the parameter itself has no name to match a
  // call site against: `{ a, b }: Options` is a hole, not a parameter called `Options`.
  if (/^\{/.test(flat)) return { name: null, optional, hole: true }
  if (/^\[/.test(flat)) return { name: null, optional, hole: true }
  if (/^\.\.\./.test(flat))
    return { name: flat.slice(3).split(/[:\s=]/)[0] ?? null, optional: true, rest: true }
  const name = /^(?:readonly\s+)?([A-Za-z_$][\w$]*)/.exec(flat)
  return { name: name ? name[1] : null, optional, hole: !name }
}

/** The parameter list that starts at `open`, the index of its `(`. */
export function paramsAt(text, open) {
  let depth = 0
  let end = open
  for (; end < text.length; end += 1) {
    if (text[end] === '(') depth += 1
    else if (text[end] === ')') {
      depth -= 1
      if (depth === 0) break
    }
  }
  return splitTop(text.slice(open + 1, end)).map(parseParam)
}

/** Every declaration under `packages/<pkg>/src`, as `file -> name -> params`. */
export function collectDecls(root = ROOT) {
  const byFile = new Map()
  const byName = new Map()
  for (const pkg of PACKAGES) {
    for (const file of collectFiles(join(root, 'packages', pkg, 'src'), root)) {
      const text = blankNonCode(readFileSync(join(root, file), 'utf8'))
      const found = new Map()
      for (const pattern of [
        /export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*(?:<[^>\n]*>)?\s*\(/g,
        /export\s+const\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(?:async\s*)?\(/g,
      ]) {
        let match
        while ((match = pattern.exec(text))) {
          // The match ends on the `(` of the parameter list, so the list is scanned from there
          // instead of searching the whole file again for each declaration.
          const params = paramsAt(text, match.index + match[0].length - 1)
          if (!found.has(match[1])) found.set(match[1], params)
          if (!byName.has(match[1])) byName.set(match[1], [])
          byName.get(match[1]).push({ file, params })
        }
      }
      if (found.size) byFile.set(file, found)
    }
  }
  return { byFile, byName }
}

/**
 * The declaration of `name` reachable from `file`, following `export { a as b } from` and
 * `export * from` one link at a time. A module index is the usual place a name comes from, and
 * stopping at the index would leave every re-exported function unjudged.
 */
const reexports = new Map()

export function resolveDecl(file, name, decls, root = ROOT, depth = 0) {
  const own = decls.byFile.get(file)
  if (own && own.has(name)) return own.get(name)
  if (depth >= 4) return null
  const key = `${root}\u0000${file}`
  let text = reexports.get(key)
  if (text === undefined) {
    text = blankComments(readFileSync(join(root, file), 'utf8'))
    reexports.set(key, text)
  }
  const statements = /export\s+(?:\{([^}]*)\}|\*)\s*from\s+'([^']+)'/g
  let statement
  while ((statement = statements.exec(text))) {
    let source = name
    if (statement[1] !== undefined) {
      source = null
      for (const part of statement[1].split(',')) {
        const [from, as] = part
          .trim()
          .split(/\s+as\s+/)
          .map((bit) => bit.trim())
        if (!from) continue
        if ((as ?? from) === name) {
          source = from
          break
        }
      }
      if (!source) continue
    }
    const next = resolveSpecifier(file, statement[2], root)
    if (!next) continue
    const found = resolveDecl(next, source, decls, root, depth + 1)
    if (found) return found
  }
  return null
}

/** The file a specifier names, when it names one of the two packages; otherwise null. */
export function resolveSpecifier(fromFile, specifier, root = ROOT) {
  let base = null
  if (specifier.startsWith('@learning-hub/')) {
    const segments = specifier.replace(/^@learning-hub\//, '').split('/')
    const pkg = segments.shift()
    if (!PACKAGES.includes(pkg) || segments.length === 0) return null
    base = join(root, 'packages', pkg, 'src', ...segments)
  } else if (specifier.startsWith('.')) {
    base = resolve(dirname(join(root, fromFile)), specifier)
  } else return null
  if (!/[\\/]packages[\\/](db|core)[\\/]/.test(`${base}/`)) return null
  for (const candidate of [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts')]) {
    if (existsSync(candidate) && statSync(candidate).isFile())
      return relative(root, candidate).split('\\').join('/')
  }
  return null
}

/** The two shapes an argument can say something with: a variable, or a field of one. */
const PLAIN_IDENTIFIER = /^[A-Za-z_$][\w$]*$/
const MEMBER_CHAIN = /^[A-Za-z_$][\w$]*(?:\??\.[A-Za-z_$][\w$]*)+$/

/**
 * The argument as the value it passes: `input as never`, `(input)` and `row satisfies Row` all strip
 * to the name, because the cast and the parentheses do not change which value is being passed and
 * this codebase writes both at call sites.
 */
function stripCasts(text) {
  let flat = text.trim()
  for (;;) {
    const before = flat
    flat = flat.replace(/^\s*\(([\s\S]*)\)\s*$/, '$1').trim()
    flat = flat.replace(/\s+(?:as|satisfies)\s+[\s\S]+$/, '').trim()
    if (flat === before) break
  }
  return flat
}

/**
 * True when the argument is a member chain (`t1.variableSettings`, `prevTrial?.variableSettings`).
 *
 * A chain's last segment names a field, not the variable the call passes, so it says nothing about
 * which slot the value belongs in: `inReadScope(ideas.workspaceId, scope.workspaceId)` passes the
 * column in the column slot and read as a swap for as long as the scan took that last segment for
 * an argument name (#8320).
 */
export function isMemberChain(text) {
  return MEMBER_CHAIN.test(stripCasts(text))
}

/**
 * What an argument says about itself: an identifier, the last segment of a member chain, or nothing
 * when it is an object literal, a literal, or an expression.
 */
export function argName(text) {
  const flat = stripCasts(text)
  if (PLAIN_IDENTIFIER.test(flat)) return flat
  if (MEMBER_CHAIN.test(flat)) return flat.split('.').pop().replace(/\?/g, '')
  return null
}

/** The arguments of the call whose `(` is at `open`, and the index just past its `)`. */
export function callArgs(text, open) {
  let depth = 0
  let end = open
  for (; end < text.length; end += 1) {
    if (text[end] === '(') depth += 1
    else if (text[end] === ')') {
      depth -= 1
      if (depth === 0) break
    }
  }
  return { args: splitTop(text.slice(open + 1, end)), end: end + 1 }
}

/**
 * Every finding in one file's text: a call to an imported package function where an argument's name
 * is another parameter's name. `decls` is `collectDecls`'s result.
 */
export function scanFile(file, text, decls) {
  const code = blankNonCode(text)
  const declarative = blankComments(text)
  const findings = []
  const skipped = []

  // The bindings this file can call into a package with: local name -> the declaration's parameters.
  const bindings = new Map()
  const imports = /import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+'([^']+)'/g
  let statement
  while ((statement = imports.exec(declarative))) {
    if (/^import\s+type\b/.test(statement[0])) continue
    const target = resolveSpecifier(file, statement[2])
    for (const part of statement[1].split(',')) {
      const piece = part.trim()
      if (!piece || /^type\s/.test(piece)) continue
      const [imported, local = imported] = piece.split(/\s+as\s+/).map((bit) => bit.trim())
      let params = null
      if (target) {
        params = resolveDecl(target, imported, decls)
        if (!params) {
          // A re-export chain that does not end in a declaration this scan can read. Worth saying so
          // only when the name is called: a type or a constant never is.
          if (new RegExp(`(?:^|[^\\w$.])${local}\\s*\\(`).test(code)) {
            skipped.push(
              `${file}: ${imported} is called but comes through ${target}, which does not declare it`,
            )
          }
          continue
        }
      } else if (!statement[2].startsWith('@learning-hub/')) {
        // A relative import inside an app: not one of the two packages.
        continue
      } else {
        const candidates = decls.byName.get(imported) ?? []
        if (candidates.length === 1) params = candidates[0].params
        else {
          if (candidates.length > 1 && new RegExp(`(?:^|[^\\w$.])${local}\\s*\\(`).test(code)) {
            skipped.push(
              `${file}: ${imported} is called and ${candidates.length} modules export that name; the import does not say which`,
            )
          }
          continue
        }
      }
      bindings.set(local, { imported, params })
    }
  }
  if (bindings.size === 0) return { findings, skipped }

  // One pass over the file for every call, rather than one regex per imported name.
  // A lookbehind rather than a consumed prefix character: consuming it would swallow the `(` that
  // the call after `if (` needs to be recognised by, and the scan would skip every second call.
  const calls = /(?<![\w$.])([A-Za-z_$][\w$]*)\s*(?:<[^>()\n]*>)?\s*\(/g
  let call
  while ((call = calls.exec(code))) {
    const binding = bindings.get(call[1])
    if (!binding) continue
    const open = call.index + call[0].length - 1
    const { args } = callArgs(code, open)
    const line = code.slice(0, call.index).split('\n').length
    const params = binding.params
    for (let index = 0; index < args.length; index += 1) {
      // Only a plain identifier can name the slot it fills. A member chain is a field (#8320), so it
      // is skipped here rather than compared by its last segment.
      if (isMemberChain(args[index])) continue
      const name = argName(args[index])
      if (!name) continue
      const own = params[index]
      if (own && own.name === name) continue
      const target = params.findIndex((param, at) => at !== index && param.name === name)
      if (target < 0) continue
      findings.push({
        file,
        line,
        fn: binding.imported,
        arg: name,
        slot: own && own.name ? own.name : `#${index}`,
        belongsTo: params[target].name,
        belongsToIndex: target,
        text: args.map((arg) => arg.replace(/\s+/g, ' ')).join(', '),
      })
      break
    }
  }
  return { findings, skipped }
}

/**
 * Every finding under the apps and under the packages themselves.
 *
 * The packages are scanned as callers because a declaration in `packages/core/src/a.ts` called from
 * `packages/core/src/b.ts` is the same shape as the blank note and worse hidden: the two files never
 * appear in the same diff, so a reviewer reading either one sees nothing wrong. The cross-package
 * direction (db calling core) is scanned for the same reason.
 */
export function scanTree(root = ROOT) {
  const decls = collectDecls(root)
  const findings = []
  const skipped = []
  const counts = { apps: 0, packages: 0 }
  const scan = (dir, kind) => {
    if (!existsSync(dir)) return
    for (const file of collectFiles(dir, root)) {
      const text = readFileSync(join(root, file), 'utf8')
      // A file that imports nothing from the two packages and nothing relatively cannot call into
      // either one; skipping it here is what keeps the package half of this scan from doubling the
      // gate's runtime over thousands of data tables.
      if (!text.includes('@learning-hub/') && !/from\s+'\.\.?\//.test(text)) continue
      counts[kind] += 1
      const result = scanFile(file, text, decls)
      findings.push(...result.findings)
      skipped.push(...result.skipped)
    }
  }
  for (const app of APPS) scan(join(root, 'apps', app, 'src'), 'apps')
  let packages = []
  try {
    packages = readdirSync(join(root, 'packages'), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
  } catch {
    packages = []
  }
  for (const pkg of packages) scan(join(root, 'packages', pkg, 'src'), 'packages')
  return { findings, skipped, files: counts.apps + counts.packages, counts }
}

/** `file|fn|arg|slot` — stable across line moves, which is what a baseline entry has to be. */
export function keyOf(finding) {
  return `${finding.file}|${finding.fn}|${finding.arg}|${finding.slot}`
}

function readBaseline(root = ROOT) {
  const path = join(root, 'scripts', 'arg-order-baseline.json')
  if (!existsSync(path)) return { entries: [], rule: null }
  const parsed = JSON.parse(readFileSync(path, 'utf8'))
  return { entries: parsed.entries ?? [], rule: parsed.rule ?? null }
}

/** Findings the baseline does not excuse, and entries that no longer match anything. */
export function compare(findings, entries, _root = ROOT) {
  const known = new Map(entries.map((entry) => [entry.key, entry]))
  const seen = new Set()
  const unexcused = []
  for (const finding of findings) {
    const key = keyOf(finding)
    if (known.has(key)) {
      seen.add(key)
      continue
    }
    unexcused.push(finding)
  }
  const stale = []
  for (const entry of entries) {
    if (seen.has(entry.key)) continue
    stale.push(entry)
  }
  return { unexcused, stale }
}

/** The recorded ceiling on `skipped`, and the file it lives in - under the scanned root, so a test
 * tree with `LH_GATE_ROOT` is held to its own ceiling and not the repository's. */
export function skippedBaselinePath(root = ROOT) {
  return join(root, 'scripts', 'arg-order-skipped-baseline.json')
}

/**
 * Per-file counts, so the ceiling says where the unresolved bindings are and not only how many.
 * A skipped entry is a sentence that starts with the file, so the file is what precedes the first
 * `: `.
 */
export function skippedByFile(skipped) {
  const byFile = {}
  for (const entry of skipped) {
    const file = entry.slice(0, entry.indexOf(': '))
    byFile[file] = (byFile[file] ?? 0) + 1
  }
  return Object.fromEntries(Object.entries(byFile).sort(([a], [b]) => (a < b ? -1 : 1)))
}

export function readSkippedBaseline(root = ROOT) {
  const path = skippedBaselinePath(root)
  if (!existsSync(path)) return null
  const raw = JSON.parse(readFileSync(path, 'utf8'))
  return Number.isInteger(raw?.skipped) ? raw : null
}

/**
 * How many unresolved bindings this tree adds past the recorded ceiling. Zero or less is the ratchet
 * holding; anything above it is the finding. A null `recorded` means no ceiling has been seeded yet,
 * which is not a finding - it is a number nobody has measured.
 */
export function skippedGrowth(skipped, baseline) {
  return {
    recorded: baseline ? baseline.skipped : null,
    recordedByFile: baseline?.byFile ?? {},
    measured: skipped.length,
    growth: baseline ? skipped.length - baseline.skipped : 0,
    byFile: skippedByFile(skipped),
  }
}

function main() {
  const json = process.argv.includes('--json')
  if (!existsSync(join(ROOT, 'packages'))) {
    console.error(`check:arg-order could not run: no packages/ under ${ROOT}`)
    return 2
  }
  const { findings, skipped, counts } = scanTree(ROOT)
  // The root check above catches a missing packages/. This catches one that is there and empty,
  // which used to print "0 app files + 0 package files" and exit 0.
  requireScanned({
    label: 'check:arg-order',
    roots: ['apps/', 'packages/'],
    found: counts.apps + counts.packages,
  })
  const { entries } = readBaseline(ROOT)
  const { unexcused, stale } = compare(findings, entries, ROOT)
  const growth = skippedGrowth(skipped, readSkippedBaseline(ROOT))
  // A tree with unresolved bindings and no ceiling recorded is a could-not-run, not a pass: the
  // count is the number of calls whose argument order this scan never examined, and a run that
  // prints it and exits 0 reports success for the thing it could not check. A ceiling of 0 is a
  // measurement; a missing file is not.
  const noCeiling = growth.recorded === null && growth.measured > 0

  if (process.argv.includes('--write-skipped-baseline')) {
    const path = skippedBaselinePath(ROOT)
    writeFileSync(
      path,
      `${JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          note: 'Bindings scripts/check-arg-order.mjs cannot tie to one declaration, so it never checks the argument order of the calls that use them. The check fails when this count grows. Regenerate with --write-skipped-baseline when the number goes down, or when a PR says why it went up. This file is a baseline: register it in scripts/baseline-quantities.json or check:baseline-quantity reports it unregistered.',
          skipped: growth.measured,
          byFile: growth.byFile,
        },
        null,
        2,
      )}\n`,
    )
    console.log(`wrote ${relative(ROOT, path)} with ${growth.measured} unresolved binding(s)`)
    console.log(
      `next: add it to scripts/baseline-quantities.json (quantity "unresolved bindings, whose calls are never checked for argument order", unit "calls", shape "aggregate", path "skipped", measuredBy "scripts/check-arg-order.mjs", command "node scripts/check-arg-order.mjs", compared "aggregate") or check:baseline-quantity will report it unregistered`,
    )
    return unexcused.length || stale.length ? 1 : 0
  }

  const ceiling =
    growth.recorded === null ? 'no ceiling recorded yet' : `ceiling ${growth.recorded}`
  const summary = `check:arg-order: ${counts.apps} app files + ${counts.packages} package files, ${findings.length} flagged call(s), ${entries.length} baselined, ${skipped.length} binding(s) it could not tie to one declaration (${ceiling})`
  if (json) {
    console.log(
      JSON.stringify(
        {
          summary,
          unexcused,
          stale,
          skipped,
          skippedCeiling: growth.recorded,
          skippedGrowth: growth.growth,
        },
        null,
        2,
      ),
    )
    return unexcused.length || stale.length ? 1 : noCeiling ? 2 : growth.growth > 0 ? 1 : 0
  }
  console.log(summary)
  if (noCeiling) {
    console.error(
      `\ncheck:arg-order: no ceiling recorded, and ${growth.measured} call(s) are not checked for argument order because their binding could not be resolved. A run that cannot speak for ${growth.measured} call(s) is a could-not-run, not a pass. Seed the ceiling from a measurement with: node scripts/check-arg-order.mjs --write-skipped-baseline`,
    )
  } else if (growth.growth > 0) {
    console.error(
      `\ncheck:arg-order: ${growth.measured} unresolved binding(s), ${growth.recorded} recorded, +${growth.growth}. A call this scan cannot classify is a call whose argument order it does not check: make one module declare the name, or record the new count with --write-skipped-baseline and say why in the PR.`,
    )
    for (const [file, count] of Object.entries(growth.byFile)) {
      const before = growth.recordedByFile[file] ?? 0
      if (count > before) console.error(`  ${file}: ${count} (recorded ${before})`)
    }
  }
  for (const finding of unexcused) {
    console.error(`\n  ${finding.file}:${finding.line}  ${finding.fn}(${finding.text})`)
    console.error(
      `    argument '${finding.arg}' sits in parameter '${finding.slot}', and the declaration has a parameter named '${finding.belongsTo}' (number ${finding.belongsToIndex + 1}).`,
    )
    console.error(
      '    Either the arguments are the wrong way round, or the call names its variable after another parameter.',
    )
    console.error(
      '    A real swap: fix the call. A name that is merely confusing: rename it, or add one baseline entry with the reason.',
    )
  }
  for (const entry of stale) {
    console.error(`\n  stale baseline entry: ${entry.key}`)
    console.error(
      `    ${existsSync(join(ROOT, entry.file)) ? 'the file exists but no call matches this entry any more' : 'the file named here does not exist'}. Remove the entry, or update it to the call that is there now.`,
    )
  }
  if (unexcused.length || stale.length) {
    console.error(
      `\ncheck:arg-order: ${unexcused.length} new finding(s), ${stale.length} stale baseline entr(ies). The rule for a baseline entry is in scripts/arg-order-baseline.json.`,
    )
    return 1
  }
  if (growth.growth > 0) return 1
  if (noCeiling) return 2
  console.log('check:arg-order: every flagged call is a baselined name coincidence, nothing new')
  return 0
}

// `process.exitCode` rather than `process.exit`: `--json` writes more than a pipe takes in one
// go, and exiting on the spot truncates it. The exit code still reaches the caller.
if (import.meta.url === `file://${process.argv[1]}`) process.exitCode = main()
