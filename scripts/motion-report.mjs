#!/usr/bin/env node
/**
 * Motion registry report — where each registered surface actually renders.
 *
 * The guard (`check-motion-adoption.mjs`) catches UI that bypasses the motion system. This
 * report answers the other half. Every id in `MOTION_SURFACES` lands in exactly one bucket:
 *
 *   rendered    a `<MotionSurface id>` or `motionSurfaceSpec('id')` names it in app code
 *   declared    nothing renders it through the registry, but its note's `implementedIn`
 *               names an existing file where the motion lives (CSS, a hook, a kit primitive)
 *   unrendered  neither: the adoption worklist, and what keeps a "for later" entry honest
 *
 * rendered + declared + unrendered is always the registered total.
 *
 *   node scripts/motion-report.mjs           # table
 *   node scripts/motion-report.mjs --json    # machine-readable
 *   node scripts/motion-report.mjs --strict  # exit 1 when a registered surface is unrendered
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const WEB = join(ROOT, 'apps/web')
const SURFACES = join(WEB, 'src/motion/surfaces.ts')
const NOTES = join(WEB, 'src/motion/surface-notes.ts')
const json = process.argv.includes('--json')
const strict = process.argv.includes('--strict')

/**
 * Every `'id': {` key inside MOTION_SURFACES, with its archetype and purpose.
 *
 * An id may carry more than one dot (`courses.lesson.page`, `decks.page.list`). The pattern here
 * used to allow exactly one, so every `.page` and `.list` surface - nineteen of them - was invisible
 * to this report while TypeScript saw them in the registry.
 */
function readRegistry() {
  const source = readFileSync(SURFACES, 'utf8')
  const start = source.indexOf('export const MOTION_SURFACES')
  if (start === -1) throw new Error('MOTION_SURFACES not found in surfaces.ts')
  const body = source.slice(start)
  const entries = []
  // `purpose` lives in surface-notes.ts (the half that does not ship to the browser).
  const purposes = new Map()
  const declaredIn = new Map()
  const notesSource = readFileSync(NOTES, 'utf8')
  const notesRe = /'([a-z][A-Za-z0-9-]*(?:\.[A-Za-z0-9-]+)+)'\s*:\s*\{([\s\S]*?)\n {2}\}/g
  let n
  while ((n = notesRe.exec(notesSource))) {
    purposes.set(n[1], n[2].match(/purpose:\s*'([^']+)'/)?.[1] ?? '?')
    const where = n[2].match(/implementedIn:\s*'([^']+)'/)?.[1]
    if (where) declaredIn.set(n[1], where.split(' (')[0])
  }
  const re = /'([a-z][A-Za-z0-9-]*(?:\.[A-Za-z0-9-]+)+)'\s*:\s*\{([\s\S]*?)\n {2}\}/g
  let m
  while ((m = re.exec(body))) {
    const spec = m[2]
    entries.push({
      id: m[1],
      archetype: spec.match(/archetype:\s*'([^']+)'/)?.[1] ?? '?',
      purpose: purposes.get(m[1]) ?? '?',
      implementedIn: declaredIn.get(m[1]) ?? null,
      tier: spec.match(/tier:\s*'([^']+)'/)?.[1] ?? 'all',
      reduced: spec.match(/reduced:\s*'([^']+)'/)?.[1] ?? 'instant',
    })
  }
  return entries
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    const stat = statSync(path)
    if (stat.isDirectory()) {
      if (name === 'node_modules' || name === '.next' || name === 'dist') continue
      walk(path, out)
    } else if (/\.(tsx?|mdx?)$/.test(name)) {
      out.push(path)
    }
  }
  return out
}

const registry = readRegistry()
const ids = new Set(registry.map((entry) => entry.id))
const files = [...walk(join(WEB, 'src')), ...walk(join(WEB, 'app')), ...walk(join(ROOT, 'docs'))]

/**
 * Surface ids are read only inside a `<MotionSurface ...>` tag, so an element's ordinary
 * `id="..."` attribute is never mistaken for a surface. A tag can carry a conditional id
 * (`id={variant === 'sheet' ? 'nav.sheet' : 'nav.sidebar'}`), so every quoted id-shaped token
 * in the tag counts. `motionSurfaceSpec('…')` lookups count too.
 */
const ID_TOKEN = /['"]([a-z][A-Za-z0-9-]*(?:\.[A-Za-z0-9-]+)+)['"]/g
const SPEC_LOOKUP = /motionSurfaceSpec\(\s*['"]([a-z][A-Za-z0-9-]*(?:\.[A-Za-z0-9-]+)+)['"]/g

function surfaceTags(text) {
  const tags = []
  let i = text.indexOf('<MotionSurface')
  while (i !== -1) {
    let j = i
    let depth = 0
    while (j < text.length && j - i < 2000) {
      const ch = text[j]
      if (ch === '{') depth += 1
      else if (ch === '}') depth -= 1
      else if (ch === '>' && depth === 0) break
      j += 1
    }
    tags.push(text.slice(i, j + 1))
    i = text.indexOf('<MotionSurface', j + 1)
  }
  return tags
}

const usage = new Map()
const unknown = new Map()
for (const file of files) {
  if (file === SURFACES) continue
  const rel = relative(ROOT, file)
  const text = readFileSync(file, 'utf8')
  const found = []
  for (const tag of surfaceTags(text)) {
    let m
    while ((m = ID_TOKEN.exec(tag))) found.push(m[1])
  }
  let m
  while ((m = SPEC_LOOKUP.exec(text))) found.push(m[1])
  for (const id of found) {
    const bucket = ids.has(id) ? usage : unknown
    if (!bucket.has(id)) bucket.set(id, new Set())
    bucket.get(id).add(rel)
  }
}

const report = registry.map((entry) => {
  const files = [...(usage.get(entry.id) ?? [])].sort()
  const declaredFile =
    entry.implementedIn && existsSync(join(WEB, entry.implementedIn)) ? entry.implementedIn : null
  const bucket = files.length ? 'rendered' : declaredFile ? 'declared' : 'unrendered'
  return { ...entry, files, bucket }
})
const inBucket = (name) => report.filter((entry) => entry.bucket === name)
const rendered = inBucket('rendered')
const declared = inBucket('declared')
const unrendered = inBucket('unrendered')

if (json) {
  console.log(
    JSON.stringify(
      {
        registered: report.length,
        rendered: rendered.length,
        declared: declared.length,
        unrendered: unrendered.map((entry) => entry.id),
        declaredIds: declared.map((entry) => entry.id),
        unknownIds: [...unknown.keys()].sort(),
        surfaces: report,
      },
      null,
      2,
    ),
  )
} else {
  const width = Math.max(...report.map((entry) => entry.id.length), 8)
  console.log(
    `motion surfaces: ${report.length} registered = ${rendered.length} rendered + ${declared.length} declared + ${unrendered.length} unrendered\n`,
  )
  for (const [name, rows] of [
    ['rendered', rendered],
    ['declared (motion lives in implementedIn)', declared],
    ['unrendered', unrendered],
  ]) {
    console.log(`${name}: ${rows.length}`)
    for (const entry of rows) {
      const where = entry.files.length
        ? entry.files.join(', ')
        : (entry.implementedIn ?? '— not rendered yet')
      console.log(`  ${entry.id.padEnd(width)}  ${entry.archetype.padEnd(13)}  ${where}`)
    }
    console.log('')
  }
  if (unknown.size) {
    console.log('referenced but not registered (a type error in app code, usually a doc example):')
    for (const [id, where] of unknown) console.log(`  ${id}: ${[...where].join(', ')}`)
  }
  if (unrendered.length) {
    console.log(
      `${unrendered.length} registered surface(s) neither rendered nor declared — the adoption worklist.`,
    )
  }
}

if (strict && unrendered.length) process.exit(1)
