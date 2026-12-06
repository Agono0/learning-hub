import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import * as stub from '../render-preview/stub-transport'

/**
 * The render harness aliases `@/lib/transport` to `render-preview/stub-transport.ts`, so the stub is
 * the module every photographed page actually compiles and runs against. A stub that drifts from
 * `src/lib/transport.ts` does not fail loudly: the page renders against a transport the app never
 * ships. The drift shows up in three shapes, and this file is the ratchet for all three.
 *
 * 1. A name missing from the stub: esbuild fails the harness with "No matching export" and the page
 *    cannot be photographed at all (#2285: AUTH_REQUIRED_EVENT first, then five more).
 * 2. A different parameter list: the harness drops an argument the real call passes (`options` with
 *    its abort signal), and the page renders against a transport that cannot be cancelled.
 * 3. A name the real module does not export: the stub starts inventing its own surface, so a page
 *    that compiles in the harness can still fail against the real transport.
 *
 * It checks imported names rather than the real module's whole export surface: the stub exists to
 * satisfy imports, and mirroring helpers nobody imports would turn a stub into a second transport.
 */
const ROOT = join(__dirname, '..')
const REAL_TRANSPORT = join(ROOT, 'src', 'lib', 'transport.ts')
const STUB_TRANSPORT = join(ROOT, 'render-preview', 'stub-transport.ts')

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next' || name === '.next-tauri') continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, out)
    else if (path.endsWith('.ts') || path.endsWith('.tsx')) out.push(path)
  }
  return out
}

/** Every name imported from `@/lib/transport` anywhere in the app, aliases resolved to the source name. */
function importedTransportNames(): string[] {
  const names = new Set<string>()
  const files = [...walk(join(ROOT, 'app')), ...walk(join(ROOT, 'src'))]
  for (const file of files) {
    const source = readFileSync(file, 'utf8')
    if (!source.includes("'@/lib/transport'")) continue
    for (const match of source.matchAll(
      /import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*'@\/lib\/transport'/g,
    )) {
      for (const raw of match[1]!.split(',')) {
        const name = raw
          .trim()
          .replace(/^type\s+/, '')
          .split(/\s+as\s+/)[0]!
          .trim()
        if (name) names.add(name)
      }
    }
  }
  return [...names].sort()
}

type ExportKind = 'function' | 'class' | 'value'

/** The names a module declares at top level as an exported function, class, const, interface or type. */
function declaredExports(source: string): Map<string, ExportKind> {
  const out = new Map<string, ExportKind>()
  const pattern =
    /^export\s+(?:async\s+)?(function|class|const|let|interface|type)\s+([A-Za-z_$][\w$]*)/gm
  for (const match of source.matchAll(pattern)) {
    const kind = match[1]!
    out.set(match[2]!, kind === 'function' ? 'function' : kind === 'class' ? 'class' : 'value')
  }
  return out
}

/**
 * The declared parameter count of an export, read from the source: `inner` starts just inside the
 * opening `(` of the declaration (or of the class's `constructor`). Commas nested inside a generic,
 * an object type or a function type belong to one parameter, so only depth-zero commas split.
 */
function countParameters(inner: string): number {
  let depth = 0
  let commas = 0
  let anyContent = false
  let contentAfterLastComma = false
  for (const ch of inner) {
    if (depth === 0) {
      if (ch === ')') break
      if (ch === ',') {
        commas++
        contentAfterLastComma = false
      } else if (ch.trim() !== '') {
        anyContent = true
        contentAfterLastComma = true
      }
    }
    if (ch === '(' || ch === '{' || ch === '[' || ch === '<') depth++
    else if ((ch === ')' || ch === '}' || ch === ']' || ch === '>') && depth > 0) depth--
  }
  if (!anyContent) return 0
  // A trailing comma (the repo's formatter leaves one) separates nothing, so it is not a parameter.
  return contentAfterLastComma ? commas + 1 : commas
}

function declaredArity(source: string, kind: 'function' | 'class', name: string): number | null {
  const head =
    kind === 'function'
      ? new RegExp(`export\\s+(?:async\\s+)?function\\s+${name}\\s*(?:<[^>()]*>)?\\s*\\(`)
      : new RegExp(`export\\s+class\\s+${name}[^{]*\\{[\\s\\S]*?constructor\\s*\\(`)
  const match = head.exec(source)
  if (!match) return null
  return countParameters(source.slice(match.index + match[0].length))
}

describe('render-preview transport stub', () => {
  it('exports every name the app imports from @/lib/transport', () => {
    const missing = importedTransportNames().filter((name) => !(name in stub))
    expect(missing).toEqual([])
  })

  it('exports nothing the real transport does not', () => {
    const real = declaredExports(readFileSync(REAL_TRANSPORT, 'utf8'))
    const invented = [...declaredExports(readFileSync(STUB_TRANSPORT, 'utf8')).keys()].filter(
      (name) => !real.has(name),
    )
    expect(invented).toEqual([])
  })

  it('declares the same parameter list as the real transport', () => {
    const realSource = readFileSync(REAL_TRANSPORT, 'utf8')
    const stubSource = readFileSync(STUB_TRANSPORT, 'utf8')
    const real = declaredExports(realSource)
    const drifted: string[] = []
    for (const [name, kind] of declaredExports(stubSource)) {
      if (kind === 'value') continue
      const realKind = real.get(name)
      if (realKind !== kind) {
        drifted.push(
          `${name}: stub is a ${kind}, real transport has ${realKind ?? 'no such export'}`,
        )
        continue
      }
      const stubArity = declaredArity(stubSource, kind, name)
      const realArity = declaredArity(realSource, kind, name)
      if (stubArity !== realArity) {
        drifted.push(
          `${name}: stub declares ${stubArity} parameters, real transport declares ${realArity}`,
        )
      }
    }
    expect(drifted).toEqual([])
  })

  it('uses the real auth-required event name', () => {
    const match = /export const AUTH_REQUIRED_EVENT = '([^']+)'/.exec(
      readFileSync(REAL_TRANSPORT, 'utf8'),
    )
    expect(match?.[1]).toBeTruthy()
    expect(stub.AUTH_REQUIRED_EVENT).toBe(match?.[1])
  })
})
