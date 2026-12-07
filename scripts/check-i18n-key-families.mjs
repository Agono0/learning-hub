#!/usr/bin/env node
/**
 * The key-family gate: a template literal that names a catalog family must reach the surface's
 * generated subset, or the screen paints the fallback instead of the words.
 *
 * Why this exists. The app does not ship a whole lane catalog; it ships a generated subset of the
 * keys a surface paints (`scripts/gen-surface-catalogs.mjs`). That generator reads `t('literal')`
 * and `t(\`family.${x}\`)`. A key built into a variable first - a template assigned, then passed to
 * `t()` - is invisible to it, so the whole family is dropped from the subset, `t()` returns the key,
 * and the component's fallback turns that into the English literal. The screen looks right, in the
 * wrong language, and every other gate stays green: the key exists in the catalog, the surface
 * manifest names its lane, and `check:i18n` sees a key that is defined.
 *
 * That is exactly what happened to the notification center: 46 Arabic channel names and
 * descriptions sat in the catalog while the panel showed the core English ones.
 *
 * What it checks. For every template literal in a web source file whose head names a catalog
 * namespace, and which is not itself the direct argument of a `t()` call (those the generator
 * already sees), the family must be present in the subset of the surface that owns the file:
 *   undeclared  the surface's manifest does not name the lane that owns the family
 *   missing     the subset for that lane is absent or lacks keys under the family
 *
 * Like the other widenings in this repo this is a ratchet: existing findings live in
 * `scripts/i18n-key-families-baseline.json` as `kind|file|stem`, and a run fails only on an entry
 * that is not in it. `--write-baseline` records the current set; a run that finds baselined entries
 * gone says so, so the ratchet gets lowered rather than forgotten.
 *
 * Usage (through tsx, like the catalog scripts: it imports the TypeScript catalog):
 *   npx tsx scripts/check-i18n-key-families.mjs [--list] [--write-baseline]
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadTs } from './lib/ts-module.mjs'

const { LANE_FILES } = await loadTs(
  '../packages/core/src/i18n/catalogs/lanes/files.ts',
  'check:i18n-key-families',
  import.meta.url,
)
import { invisibleFamilyTemplates } from './lib/i18n-key-families.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const WEB = join(root, 'apps/web')
const OUT = join(WEB, 'src/ui/lane-catalogs/subsets')
const ROOTS = [join(WEB, 'app'), join(WEB, 'src')]
const MANIFEST = /-lanes\.ts$/
const BASELINE = process.env.KEY_FAMILIES_BASELINE
  ? resolve(process.env.KEY_FAMILIES_BASELINE)
  : join(root, 'scripts/i18n-key-families-baseline.json')
const SKIP = new Set([
  'node_modules',
  '.next',
  '.next-route-bytes',
  '.rbx',
  '.next-rb-chunks',
  'subsets',
])

const argv = process.argv.slice(2)
const LIST = argv.includes('--list')
const WRITE = argv.includes('--write-baseline')

const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name) || name.startsWith('.')) continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.(tsx?|mts)$/.test(name)) out.push(p)
  }
  return out
}

const files = ROOTS.filter(existsSync).flatMap((r) => walk(r))
if (files.length === 0) {
  console.error('key families: no source files found under ' + ROOTS.join(', ') + ' - cannot run')
  process.exit(2)
}

/** Every lane's keys. */
const laneKeys = new Map()
for (const [lane, entry] of Object.entries(LANE_FILES)) {
  const en = entry?.en
  if (en) laneKeys.set(lane, Object.keys(en))
}
if (laneKeys.size === 0) {
  console.error('key families: no lane catalogs found - cannot run')
  process.exit(2)
}

/** Keys under a stem, per lane, computed once per stem. */
const underCache = new Map()
const keysUnder = (stem) => {
  const hit = underCache.get(stem)
  if (hit) return hit
  const out = new Map()
  for (const [lane, keys] of laneKeys) {
    const under = keys.filter((k) => k.startsWith(stem))
    if (under.length > 0) out.set(lane, under)
  }
  underCache.set(stem, out)
  return out
}
const isCatalogStem = (stem) => keysUnder(stem).size > 0

const surfaces = new Map()
for (const file of files) {
  if (!MANIFEST.test(basename(file))) continue
  const m = /export\s+const\s+\w+\s*(?::[^=]+)?=\s*\[([^\]]*)\]/.exec(readFileSync(file, 'utf8'))
  if (!m) continue
  surfaces.set(
    dirname(file),
    [...m[1].matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]),
  )
}
if (surfaces.size === 0) {
  console.error('key families: no surface manifests found - cannot run')
  process.exit(2)
}

const owner = (file) => {
  for (let d = dirname(file); ; d = dirname(d)) {
    if (surfaces.has(d)) return d
    if (d === dirname(d) || d === root) return undefined
  }
}
const slug = (dir) =>
  relative(WEB, dir)
    .split(sep)
    .join('-')
    .replace(/[^a-zA-Z0-9-]/g, '-') || 'root'
const webRel = (dir) => relative(WEB, dir).split(sep).join('/')

/** The keys a committed subset module holds. */
const subsetKeys = (dir, lane) => {
  const p = join(OUT, `${slug(dir)}--${lane}.ts`)
  if (!existsSync(p)) return null
  const keys = new Set()
  for (const m of readFileSync(p, 'utf8').matchAll(/^\s*"([^"\\]+)"\s*:/gm)) keys.add(m[1])
  return keys
}

const findings = []
for (const file of files) {
  const text = readFileSync(file, 'utf8')
  if (!text.includes('`')) continue
  const families = invisibleFamilyTemplates(text, isCatalogStem)
  if (families.length === 0) continue
  const dir = owner(file)
  const rel = relative(root, file).split(sep).join('/')
  for (const { stem, line } of families) {
    if (!dir) {
      findings.push({
        kind: 'undeclared',
        file: rel,
        line,
        stem,
        detail: 'no surface manifest above the file, so no subset is generated for it',
      })
      continue
    }
    const lanes = surfaces.get(dir)
    for (const [lane, keys] of keysUnder(stem)) {
      if (!lanes.includes(lane)) {
        findings.push({
          kind: 'undeclared',
          file: rel,
          line,
          stem,
          detail: `surface ${webRel(dir)} does not name ${lane}`,
        })
        continue
      }
      const inSubset = subsetKeys(dir, lane)
      const missing = inSubset ? keys.filter((k) => !inSubset.has(k)) : keys
      if (missing.length > 0) {
        findings.push({
          kind: 'missing',
          file: rel,
          line,
          stem,
          detail: `${missing.length} of ${keys.length} ${lane} key(s) under ${stem} are not in the ${slug(dir)}--${lane} subset, e.g. ${missing.slice(0, 3).join(', ')}`,
        })
      }
    }
  }
}

const id = (f) => `${f.kind}|${f.file}|${f.stem}`
findings.sort((a, b) => id(a).localeCompare(id(b)))
const filesWithFindings = new Set(findings.map((f) => f.file)).size

if (LIST) {
  for (const f of findings) console.log(`${f.kind} ${f.file}:${f.line} ${f.stem} - ${f.detail}`)
  console.log(`key families: ${findings.length} finding(s) in ${filesWithFindings} file(s)`)
  process.exit(0)
}

if (WRITE) {
  const payload = {
    // One entry per finding identity: the same family in two lanes of one file is one entry here,
    // because a fix moves them together and a ratchet that counted them twice would need two.
    entries: [...new Map(findings.map((f) => [id(f), f])).values()].map((f) => ({
      id: id(f),
      kind: f.kind,
      file: f.file,
      stem: f.stem,
      detail: f.detail,
    })),
    measuredAt: new Date().toISOString().slice(0, 10),
    command: 'npx tsx scripts/check-i18n-key-families.mjs --write-baseline',
    scope: 'apps/web/app, apps/web/src (node_modules, .next and the generated subsets excluded)',
    note: 'A ratchet, not an allowlist: an entry here is a family a surface ships without. Fix it by writing the template inside the t() call and re-running gen-surface-catalogs, then re-run this with --write-baseline to lower the ratchet.',
  }
  writeFileSync(BASELINE, JSON.stringify(payload, null, 2) + '\n')
  console.log(
    `key families: baseline written with ${findings.length} entr(ies) in ${filesWithFindings} file(s)`,
  )
  process.exit(0)
}

const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : null
const known = new Set((baseline?.entries ?? []).map((e) => (typeof e === 'string' ? e : e.id)))
const fresh = findings.filter((f) => !known.has(id(f)))
const gone = [...known].filter((k) => !findings.some((f) => id(f) === k))

for (const f of fresh) {
  console.error(`NEW  ${f.kind} ${f.file}:${f.line} ${f.stem} - ${f.detail}`)
}
if (gone.length > 0) {
  // A baselined entry the tree no longer produces is allowance a real finding can spend without this
  // gate noticing, which is the one thing a ratchet baseline must not be. It fails here, the same
  // way every other baseline in this repo fails on its own slack (scripts/lib/baseline-slack.mjs),
  // rather than printing a line that a green board hides.
  console.error(
    `key families: ${gone.length} baselined entr(ies) are gone - lower the ratchet with: ` +
      'npx tsx scripts/check-i18n-key-families.mjs --write-baseline',
  )
  for (const entry of gone) console.error(`  GONE  ${entry}`)
  process.exit(1)
}
if (fresh.length > 0) {
  console.error(
    `key families: ${fresh.length} new finding(s) against ${findings.length} total and a baseline of ${known.size}. ` +
      'A family named in a template that is not the direct argument of t() is invisible to the subset generator, ' +
      'so the surface paints the fallback. Write the template inside the t() call, then run: npx tsx scripts/gen-surface-catalogs.mjs',
  )
  process.exit(1)
}
console.log(
  `key families: ${findings.length} finding(s) in ${filesWithFindings} file(s), ` +
    `${known.size} baselined, none new`,
)
