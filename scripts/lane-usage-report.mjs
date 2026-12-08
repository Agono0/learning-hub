#!/usr/bin/env node
/**
 * Lane usage report (read-only). For every catalog lane under
 * packages/core/src/i18n/catalogs/lanes it prints which `*-lanes.ts` manifests list it, where its
 * name appears as a string anywhere else in the repo, how many English keys it defines and how many
 * of those keys any source, test or script references. For every manifest it prints the directory it
 * governs, whether any file under that directory (down to the next manifest) calls t('...'), tr('...') or t?.('...'), and
 * whether a parent manifest already covers the subtree.
 *
 * A key counts as referenced when its exact text appears as a string literal outside the lane files,
 * or when it starts with a template-literal prefix (`'a.b.' + x`, `` `a.b.${x}` ``) that appears
 * outside them. That is deliberately generous: the report may call a lane used that is dead, never
 * the reverse.
 *
 * One exclusion from that corpus, because generosity there was a blind spot rather than a margin: the
 * generated surface subsets under `apps/web/src/ui/lane-catalogs` spell out every key of their lane
 * as a literal, so a lane that nothing renders still read as used. They are the lane's own copy in
 * another file, not evidence that a component asks for it. Everything else is still matched
 * generously, and the run prints the corpus it used so a count that moves can be traced to a change
 * of measurement rather than guessed at.
 *
 * Measured effect of the exclusion at cf4c031e12: no lane enters or leaves the dead list. It lowers
 * the referenced-key count by exactly one key on eight lanes (a16-capture-accessibility, are-board,
 * audio-packs-S6-AC, cap-i18n, context-variability-page, l6-ink-zones-S6-Q, l6-learning-capture,
 * l6d-reading-studio), and drops the lane's own subset from the name-mention column on 280 lanes.
 * It is here so that a lane whose only mention is its own subset cannot read as used later.
 *
 *   node scripts/lane-usage-report.mjs            # tables + totals
 *   node scripts/lane-usage-report.mjs --json     # machine readable
 *   node scripts/lane-usage-report.mjs --dead     # only the lane / manifest names proven dead
 *
 * Exits non-zero only when a file cannot be read.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const LANES_DIR = join(root, 'packages/core/src/i18n/catalogs/lanes')
const GENERATED = new Set(['index', 'files', 'ar', 'en-lanes', 'ar-lanes', 'lane-loaders'])
const SKIP = new Set([
  'node_modules',
  '.next',
  '.git',
  'dist',
  'coverage',
  '.turbo',
  '.render-preview',
])
// The lane's own generated copy: subsets under apps/web/src/ui/lane-catalogs restate every key of
// their lane, so counting them as a reference hides a lane no component asks for.
const LANE_CATALOGS = join(root, 'apps/web/src/ui/lane-catalogs')
const isLaneCatalogFile = (f) => f === LANE_CATALOGS || f.startsWith(LANE_CATALOGS + '/')
const TEXT = /\.(ts|tsx|js|jsx|mjs|cjs|json|md|mdx|yml|yaml|html|css|sh)$/
const SRC = /\.(ts|tsx|js|jsx|mjs|cjs)$/
const CORPUS_NOTE =
  "apps, packages, scripts, without the lane files and without apps/web/src/ui/lane-catalogs (a lane's own generated subsets restate its keys, so they are not evidence that a component asks for them)"
const asJson = process.argv.includes('--json')
const onlyDead = process.argv.includes('--dead')

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const path = join(dir, name)
    const st = statSync(path, { throwIfNoEntry: false })
    if (!st) continue
    if (st.isDirectory()) yield* walk(path)
    else if (TEXT.test(name)) yield path
  }
}
const read = (p) => readFileSync(p, 'utf8')

const laneNames = readdirSync(LANES_DIR)
  .filter((f) => f.endsWith('.ts') && !f.endsWith('.ar.ts'))
  .map((f) => f.slice(0, -3))
  .filter((n) => !GENERATED.has(n))
  .sort()
const laneFileSet = new Set()
for (const l of laneNames) {
  laneFileSet.add(join(LANES_DIR, `${l}.ts`))
  laneFileSet.add(join(LANES_DIR, `${l}.ar.ts`))
}
for (const g of GENERATED) laneFileSet.add(join(LANES_DIR, `${g}.ts`))

const files = [...walk(root)].filter((f) => !f.includes(join('render-preview', 'sweep', 'gen')))
const texts = new Map()
for (const f of files) texts.set(f, read(f))

// English keys per lane.
const KEYRE = /^\s+(?:'((?:[^'\\\n]|\\.)+)'|"((?:[^"\\\n]|\\.)+)"|([A-Za-z_$][\w$]*))\s*:/gm
function laneKeys(lane) {
  const text = read(join(LANES_DIR, `${lane}.ts`))
  const start = text.search(/export const en\b/)
  const body = start < 0 ? text : text.slice(start)
  const end = body.search(/\nexport const ar\b/)
  const en = end < 0 ? body : body.slice(0, end)
  const keys = new Set()
  for (const m of en.matchAll(KEYRE)) keys.add(m[1] ?? m[2] ?? m[3])
  return [...keys]
}

// Literals and template prefixes outside the lane files.
const literals = new Set()
const prefixes = new Set()
for (const [f, text] of texts) {
  if (laneFileSet.has(f) || !SRC.test(f) || isLaneCatalogFile(f)) continue
  for (const m of text.matchAll(/'((?:[^'\\\n]|\\.){1,160})'|"((?:[^"\\\n]|\\.){1,160})"/g))
    literals.add(m[1] ?? m[2])
  for (const m of text.matchAll(/`([^`$\n]{3,120})\$\{/g)) prefixes.add(m[1])
  for (const m of text.matchAll(/['"]([a-z][\w.-]*\.)['"]\s*\+/g)) prefixes.add(m[1])
}
const prefixList = [...prefixes].filter((p) => p.includes('.'))
const keyReferenced = (k) => literals.has(k) || prefixList.some((p) => k.startsWith(p))

// Manifests.
const manifests = []
for (const f of files) {
  if (!/-lanes\.ts$/.test(basename(f)) || !f.startsWith(join(root, 'apps'))) continue
  const m = /export\s+const\s+\w+\s*(?::[^=]+)?=\s*\[([^\]]*)\]/.exec(texts.get(f))
  if (!m) continue
  manifests.push({
    file: f,
    dir: dirname(f),
    lanes: [...m[1].matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]),
  })
}
const manifestDirs = new Map(manifests.map((m) => [m.dir, m]))
const ownerOf = (file) => {
  for (let d = dirname(file); ; d = dirname(d)) {
    if (manifestDirs.has(d)) return manifestDirs.get(d)
    if (d === dirname(d) || d === root) return undefined
  }
}
// t('k'), tr('k'), t?.('k') and tr(`k.${x}`): the gate only sees the first, but the others render words too.
const CALL = /\b(?:t|tr)\??\.?\(\s*(?:'[a-z][^'\\]{1,120}'|"[a-z][^"\\]{1,120}"|`[a-z][^`]{1,120}`)/
const tCallers = new Map()
for (const [f, text] of texts) {
  if (!SRC.test(f) || /-lanes\.ts$/.test(basename(f)) || !f.startsWith(join(root, 'apps'))) continue
  const o = ownerOf(f)
  if (o && CALL.test(text)) tCallers.set(o.dir, (tCallers.get(o.dir) ?? 0) + 1)
}

// Lane report.
const lanes = laneNames.map((lane) => {
  const listedBy = manifests
    .filter((m) => m.lanes.includes(lane))
    .map((m) => relative(root, m.file))
  const mentions = []
  const needle = new RegExp(
    `['"\`/]${lane.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\.ar)?['"\`]|/${lane}(?:\\.ar)?\\b`,
  )
  for (const [f, text] of texts) {
    if (laneFileSet.has(f) || isLaneCatalogFile(f)) continue
    if (text.includes(lane) && needle.test(text)) mentions.push(relative(root, f))
  }
  const keys = laneKeys(lane)
  const used = keys.filter(keyReferenced)
  return {
    lane,
    listedBy,
    mentions,
    keys: keys.length,
    usedKeys: used.length,
    files: existsSync(join(LANES_DIR, `${lane}.ar.ts`)) ? 2 : 1,
  }
})
// Generated loaders name every lane; they are in laneFileSet and so skipped above.
// A lane whose name is only in a *-lane-catalogs.ts or a manifest still counts as named.
const deadLanes = lanes
  .filter((l) => l.listedBy.length === 0 && l.mentions.length === 0 && l.usedKeys === 0)
  .map((l) => l.lane)

const surfaces = manifests.map((m) => {
  let parent
  for (let d = dirname(m.dir); d !== dirname(d) && d !== root; d = dirname(d))
    if (manifestDirs.has(d)) {
      parent = relative(root, manifestDirs.get(d).file)
      break
    }
  const callers = tCallers.get(m.dir) ?? 0
  const consumers = []
  for (const [f, text] of texts) {
    if (f === m.file || !text.includes(basename(m.file, '.ts'))) continue
    consumers.push(relative(root, f))
  }
  return {
    manifest: relative(root, m.file),
    dir: relative(root, m.dir),
    lanes: m.lanes.length,
    tCallFiles: callers,
    coveredByParent: parent ?? null,
    consumers,
  }
})
const deadManifests = surfaces
  .filter(
    (s) =>
      s.tCallFiles === 0 && s.consumers.filter((c) => !c.includes('-lane-catalogs.')).length === 0,
  )
  .map((s) => s.manifest)

if (asJson) {
  console.log(
    JSON.stringify({ corpus: CORPUS_NOTE, lanes, surfaces, deadLanes, deadManifests }, null, 2),
  )
} else if (onlyDead) {
  for (const l of deadLanes) console.log(`lane ${l}`)
  for (const m of deadManifests) console.log(`manifest ${m}`)
} else {
  console.log('LANES  (lane | manifests | string mentions | en keys | keys referenced | files)')
  for (const l of lanes)
    console.log(
      [l.lane, l.listedBy.length, l.mentions.length, l.keys, l.usedKeys, l.files].join(' | '),
    )
  console.log('\nMANIFESTS  (manifest | t() files in subtree | parent manifest | other consumers)')
  for (const s of surfaces)
    console.log(
      [s.manifest, s.tCallFiles, s.coveredByParent ?? '-', s.consumers.length].join(' | '),
    )
  const neverListed = lanes.filter((l) => l.listedBy.length === 0)
  console.log(`\ncorpus: ${CORPUS_NOTE}`)
  console.log(
    `\nlanes examined: ${lanes.length} (files ${lanes.reduce((a, l) => a + l.files, 0)} + ${GENERATED.size} generated)`,
  )
  console.log(`lanes listed by no manifest: ${neverListed.length}`)
  console.log(
    `lanes with no manifest, no string mention, no referenced key (dead): ${deadLanes.length}`,
  )
  console.log(`manifests examined: ${surfaces.length}`)
  console.log(
    `manifests with no t() caller in subtree and no consumer (dead): ${deadManifests.length}`,
  )
}
