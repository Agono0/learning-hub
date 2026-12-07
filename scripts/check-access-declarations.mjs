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
  return { capability: cap ? cap[1] : null, public: pub ? pub[1] : null, body: body.replace(/\s+/g, ' ').trim() }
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

export function checkFile(file) {
  const src = readFileSync(file, 'utf8')
  const decl = declarationOf(src)
  if (!decl) return null
  const own = gatesOf(src)
  const target = shimTarget(src, file)
  const inherited = target ? gatesOf(readFileSync(target, 'utf8')) : []
  const all = [...own, ...inherited]
  const where = target ? `the file or its re-export target ${relative(process.cwd(), target)}` : 'the file'

  // `courseActor(req, capability)` takes the capability as its second argument, so a call to it is
  // a capability gate even when the argument is a variable and the id never appears as a literal.
  // Reading it as "no gate" would report three correct handlers as drift, which is the failure mode
  // that makes a new check get switched off.
  const capabilityGated =
    all.some((g) => g.includes(`'${decl.capability}'`)) || all.some((g) => g.startsWith('courseActor('))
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
