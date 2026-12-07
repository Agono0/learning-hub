#!/usr/bin/env node
/**
 * Every route handler that declares `access` also enforces something inline, and nothing in the repo
 * compares the two. So a declaration can drift from the behaviour beside it and no gate notices:
 * the handler keeps refusing correctly, the declaration keeps saying something else, and the next
 * reader believes the declaration (#2817).
 *
 * This checks the pair. For each handler exporting `access`:
 *
 *   - `capability: '<id>'` must appear in a gate call in the file, or in the handler the file
 *     re-exports (a shim such as `courses/[id]/route.ts`, which exports DELETE from the curriculum
 *     route and declares the capability its target enforces);
 *   - `public: false` must be accompanied by at least one gate call in the file or its target.
 *
 * "In the file" includes a server helper the file imports and calls, one level: a route whose gate is
 * `classroomStaff` reads its capability inside `apps/web/src/server/classroom.ts` (the roster helper's
 * first line is `courseActor(req, 'content.read')`), and the route that calls it names nothing itself.
 * Reading only the file reported that route as drift when it was correctly gated (#7017).
 *
 * One hop, and only one: a helper that delegates again to another helper is not followed, and a
 * declaration whose capability lives two hops away is still reported, with the same sentence. That is
 * a report, not a guess: nothing here decides that a route is correctly gated when it cannot see it.
 *
 * It does not decide whether the gate is the RIGHT one - that needs a read. It decides whether the
 * declaration and the gate name the same thing, which is the part a machine can settle and the part
 * that drifts silently.
 *
 * A failure names the pair, not a count: "courses/x declares capability courses.staff but no gate
 * call in the file names it" is a sentence someone can act on.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

const GATE = /\b(require\w+|assert\w+|\w*Actor|\w*Principal|pageAccess\w*)\s*\(([^)]*)\)/g

export function declarationOf(src) {
  const m = /export const access\s*=\s*\{([\s\S]*?)\}\s*(?:as const)?/.exec(src)
  if (!m) return null
  const body = m[1]
  const cap = /capability:\s*'([^']+)'/.exec(body)
  const pub = /public:\s*(true|false)/.exec(body)
  return {
    capability: cap ? cap[1] : null,
    public: pub ? pub[1] : null,
    body: body.replace(/\s+/g, ' ').trim(),
  }
}

export function gatesOf(src) {
  return [...src.matchAll(GATE)].map((m) => `${m[1]}(${m[2].replace(/\s+/g, ' ').trim()})`)
}

/** The file a handler re-exports its methods from, when it is a shim. */
export function shimTarget(src, file) {
  const m = /export \{[^}]*\}\s*from\s*'([^']+)'/.exec(src)
  if (!m || !m[1].startsWith('.')) return null
  const base = resolve(dirname(file), m[1])
  for (const candidate of [`${base}.ts`, `${base}.tsx`, join(base, 'route.ts')]) {
    try {
      if (statSync(candidate).isFile()) return candidate
    } catch {}
  }
  return null
}

/** A module file for a resolved import base, in the order a bundler would try it. */
function moduleFile(base) {
  for (const candidate of [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts')]) {
    try {
      if (statSync(candidate).isFile()) return candidate
    } catch {}
  }
  return null
}

/**
 * The server helpers this file imports and calls, one level down.
 *
 * Only `@/server/...` and relative imports are followed: a route's gate is a server helper it calls,
 * and following `@/lib/...` as well would pull every utility's own guard into every route that
 * imports it. A name imported but never called is not a gate.
 */
export function importedGates(src, file) {
  const out = []
  for (const m of src.matchAll(/import\s*\{([^}]+)\}\s*from\s*'([^']+)'/g)) {
    const spec = m[2]
    if (!spec.startsWith('./') && !spec.startsWith('../') && !spec.startsWith('@/server/')) continue
    const base = spec.startsWith('@/')
      ? resolve(process.cwd(), 'apps/web/src', spec.slice(2))
      : resolve(dirname(file), spec)
    const target = moduleFile(base)
    if (!target) continue
    for (const raw of m[1].split(',')) {
      const name = raw
        .trim()
        .split(/\s+as\s+/)
        .pop()
      if (!name || !new RegExp(`\\b${name}\\s*\\(`).test(src)) continue
      out.push(...gatesOf(readFileSync(target, 'utf8')))
    }
  }
  return out
}

export function checkFile(file) {
  const src = readFileSync(file, 'utf8')
  const decl = declarationOf(src)
  if (!decl) return null
  const own = gatesOf(src)
  const target = shimTarget(src, file)
  const inherited = target ? gatesOf(readFileSync(target, 'utf8')) : []
  const all = [...own, ...inherited, ...importedGates(src, file)]
  const where = target
    ? `the file or its re-export target ${relative(process.cwd(), target)}`
    : 'the file'

  // `courseActor(req, capability)` takes the capability as its second argument, so a call to it is
  // a capability gate even when the argument is a variable and the id never appears as a literal.
  // Reading it as "no gate" would report three correct handlers as drift, which is the failure mode
  // that makes a new check get switched off.
  const capabilityGated =
    all.some((g) => g.includes(`'${decl.capability}'`)) ||
    all.some((g) => g.startsWith('courseActor('))
  if (decl.capability && !capabilityGated) {
    return `${relative(process.cwd(), file)} declares capability '${decl.capability}' but no gate call in ${where} names it`
  }
  if (decl.public === 'false' && all.length === 0) {
    return `${relative(process.cwd(), file)} declares public: false but no gate call appears in ${where}`
  }
  return null
}

export function checkTree(root = 'apps/web/src/server/handlers') {
  const out = []
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name)
      const st = statSync(p)
      if (st.isDirectory()) walk(p)
      else if (name === 'route.ts') {
        const problem = checkFile(p)
        if (problem) out.push(problem)
      }
    }
  }
  walk(root)
  return out
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const problems = checkTree(process.argv[2] ?? 'apps/web/src/server/handlers')
  for (const p of problems) console.error(p)
  console.log(
    `access declarations: ${problems.length === 0 ? 'every declaration names what its handler enforces' : `${problems.length} declaration(s) drifted from the gate beside them`}`,
  )
  process.exit(problems.length === 0 ? 0 : 1)
}
