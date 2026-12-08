#!/usr/bin/env node
/**
 * Generates a per-surface subset catalog from the keys that surface's files actually paint.
 *
 * Why. A lane module (`apps/web/src/ui/lane-catalogs/<lane>.ts`) registers a whole English lane, so
 * every route that reaches it pays for every key in that lane. Measured with the route-bytes gate,
 * that is 47 to 84 KB on each of 158 routes. This writes one module per surface holding only the
 * keys the surface's own files call, so a surface ships its words and not its neighbour's.
 *
 * A surface is a directory holding a `*-lanes.ts` manifest (see scripts/check-surface-lanes.mjs),
 * and its subtree until a nested manifest takes over.
 *
 *   tsx scripts/gen-surface-catalogs.mjs           # write, and say how many it rewrote
 *   tsx scripts/gen-surface-catalogs.mjs --check   # exit 1 when a committed subset is stale
 *
 *   bun run gen:surface-catalogs            # write
 *   bun run check:surface-catalogs          # exit 1 when a committed subset is stale
 *
 * It runs under plain node as well as under tsx. LANE_FILES comes from the TypeScript catalog, whose
 * lane modules import their siblings without an extension, which node's resolver refuses; the script
 * registers the hook in `scripts/lib/ts-extensionless.mjs` and imports that catalog dynamically,
 * because a static import is resolved before the hook could be installed (#5973).
 * `check:surface-catalogs` is the npm script for `--check` and it is listed in `scripts/run-checks.mjs`,
 * so the runner fails on a stale subset under src/ui/lane-catalogs/subsets.
 *
 * A call written as a template - `t(\`studios.repr.tier.${tier}\`)` - is read as the namespace its
 * head names, and every lane key under that namespace joins the subset, so the key is there when the
 * surface paints it. A key chosen by a ternary, held in a variable or built by string concatenation
 * is still invisible here; scripts/check-i18n-dynamic-keys.mjs ratchets that population so it only
 * shrinks.
 *
 * That sentence used to claim `check:surface-catalogs` was part of `check:i18n` and that CI proved
 * the committed subsets current. It was not and CI did not: no package script named it, so twelve
 * stale subsets accumulated behind a gate that was described in this header and never applied. A
 * comment describing a guard that does not run is worse than no comment, because it stops the next
 * reader from looking.
 *
 * A subset may be written by hand when this generator cannot be run. The transform is deterministic
 * and order-stable - keys sort with `[...set].sort()` (default code-unit order), values pass through
 * `JSON.stringify` untouched, and nothing derived reaches the file: no hash, count, version or
 * timestamp - so a hand-written entry is byte-identical to this script's output if it follows the
 * rule, which is four steps:
 *
 *   1. add the key to the lane catalog and to its `.ar.ts` twin;
 *   2. call it as `t('<lane>.<key>')` from a file in a surface whose manifest declares that lane: a
 *      key no file calls is a key this script omits, and a lane declared in the wrong manifest is
 *      dropped in silence;
 *   3. insert `    "<key>": "<value>",` in sorted position in every `<slug>--<lane>.ts` whose
 *      surface calls it;
 *   4. change nothing else: the banner, the lane name and the closing `})` are fixed text.
 *
 * Nobody has to take that on trust. `--check` compares exact string equality. `check:surface-catalogs`
 * is a member of scripts/run-checks.mjs, so a stale subset fails the build on every branch, and
 * scripts/check-surface-subsets-against-base.mjs runs the same check at the door for a branch that
 * moved a manifest or edited a subset, naming the stale files. The runner is the complete one and
 * the door is the fast one: when they disagree, the runner is right. A hand-written subset is a
 * claim the door checks, not one it accepts.
 */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import './lib/ts-extensionless.mjs'
const { LANE_FILES } = await import('../packages/core/src/i18n/catalogs/lanes/files.ts')
import { findStaticKeyCalls, templateKeyStem } from './lib/i18n-key-args.mjs'

// LH_GATE_ROOT lets a test point this generator at a scratch tree.
const root = process.env.LH_GATE_ROOT ?? dirname(dirname(fileURLToPath(import.meta.url)))
const WEB = join(root, 'apps/web')
const OUT = join(WEB, 'src/ui/lane-catalogs/subsets')
const ROOTS = [join(WEB, 'app'), join(WEB, 'src')]
const MANIFEST = /-lanes\.ts$/
const SKIP = new Set([
  'node_modules',
  '.next',
  '.next-route-bytes',
  '.rbx',
  '.next-rb-chunks',
  // Its own output. Counting the generated subsets as surface source would credit every lane in the
  // repo to `src/ui`, which is where they all live.
  'subsets',
])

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
// Exit 2 is this repo's could-not-run contract: nothing was compared, so this is not a verdict on
// the tree. A throw here would exit 1 with a stack, which land-ready would have to read as a crash
// by its shape rather than by the generator saying so.
if (surfaces.size === 0) {
  console.error(
    `no surface manifests found under ${
      ROOTS.filter(existsSync)
        .map((r) => relative(root, r))
        .join(', ') || '(none of the roots exist)'
    }; nothing was compared`,
  )
  process.exit(2)
}

const owner = (file) => {
  for (let d = dirname(file); ; d = dirname(d)) {
    if (surfaces.has(d)) return d
    if (d === dirname(d) || d === root) return undefined
  }
}

const CALLS = [
  /\bt\.t\(\s*'([^'\\]+)'/g,
  /\bt\.t\(\s*"([^"\\]+)"/g,
  /\bt\(\s*'([^'\\]+)'/g,
  /\bt\(\s*"([^"\\]+)"/g,
  /\bkey:\s*'([^'\\]+)'/g,
]

/**
 * A key a template literal names: `t(\`studios.repr.tier.${tier}\`)`. Without this the generator
 * saw nothing in that call, dropped the key from the subset, and the surface painted the raw dotted
 * key - in English too, because the fallback chain ends at the key. The stem comes from
 * `templateKeyStem`, which ends it at a dot so `studios.repr.tier.` can never swallow
 * `studios.repr.tiered.`.
 */
const TEMPLATE_CALLS = [/\bt\.t\(\s*`([^`]*)`/g, /\bt\(\s*`([^`]*)`/g]

const slug = (dir) =>
  relative(WEB, dir)
    .split(sep)
    .join('-')
    .replace(/[^a-zA-Z0-9-]/g, '-') || 'root'

/**
 * The keys a source file names, added to `set` for the lanes a surface declares.
 *
 * A file can be a surface's own component or a core module that component imports, which is why
 * this is a function: `VaultHistoryPanel` paints `vaultitems.history.unknownAuthor`, and the core
 * module it imports is what names that key.
 *
 * What this collection sees, and what it does not. It sees `t()` calls, template calls, and a map
 * whose binding name contains KEY. It does NOT see a function that returns key literals, and that
 * gap shipped: `historyLimits()` and `comparisonLimits()` in
 * `packages/core/src/private-vault/versions.ts` returned literal lists, no subset carried them, and
 * the version panel painted seven dotted key names under the list for every English reader. Nothing
 * caught it because there is no English source string behind those keys: the fallback chain ends at
 * the key, so unlike every other gap in this area the English page broke too. `ensureAllLanes` is
 * not called on that route (outside tests it is called only in `QualityChecksPanel`), so no later
 * rescue ran either. Both functions now return `Object.values()` of a KEY-named map.
 *
 * A comment claiming a shape is covered is not a gate. If a new way of naming keys appears, teach
 * the collection below about it or name the keys in a KEY-named map; do not write a note here.
 */

/**
 * The keys a map from a value to the key it paints holds, such as the vault panel's
 *
 *   const BAND_KEY = { tiny: 'vaultitems.history.band.tiny', ... } as const
 *
 * The property is not called `key`, so no call pattern saw it and the four band keys reached no
 * subset at all - the badge painted `vaultitems.history.band.tiny` on a client-side navigation.
 * The binding's name has to say KEY, because a map of dotted strings is otherwise as likely to be
 * message ids, feature flags or routes as catalog keys.
 */
function keyMapKeys(text) {
  const keys = []
  const declared =
    /\bconst\s+([A-Za-z_$][\w$]*KEY[A-Za-z_$]*)\s*(?::[^=]*)?=\s*\{([\s\S]*?)\}\s*(?:as const)?/g
  let m
  while ((m = declared.exec(text)) !== null) {
    const entry = /\b[A-Za-z_$][\w$]*:\s*'([^'\\]+)'/g
    let e
    while ((e = entry.exec(m[2])) !== null) keys.push(e[1])
  }
  return keys
}

/**
 * Names a surface file binds to a translator, so `tIdle('l6.idle.summary')` counts as a call.
 *
 * A `CALLS` list of the names someone happened to write loses keys one alias at a time: the reading
 * page binds `const { t: tIdle } = useAppTranslator(locale)`, and none of its idle keys reached a
 * subset because the list knew `t(` and `t.t(` and nothing else. The names come from the file
 * instead - a renamed `t` out of a translator hook, or a hook's return bound to a name - so a new
 * alias needs no edit here.
 *
 * The bound name is only ever used to find keys that must also exist in a declared lane, so a false
 * positive costs a subset entry, never a wrong key.
 */
const TRANSLATOR_HOOK = /(?:use\w*[tT]ranslator\w*|\w*[tT]ranslator\w*|createTranslator)/

function translatorNames(text) {
  const names = new Set()
  const destructured = /\bconst\s*\{([^{}]*)\}\s*=\s*(use\w+)\s*\(/g
  let m
  while ((m = destructured.exec(text)) !== null) {
    if (!TRANSLATOR_HOOK.test(m[2])) continue
    for (const part of m[1].split(',')) {
      const piece = part.trim()
      const renamed = /^t\s*:\s*([A-Za-z_$][\w$]*)$/.exec(piece)
      if (renamed) names.add(renamed[1])
      else if (piece === 't') names.add('t')
    }
  }
  const direct = /\bconst\s+([A-Za-z_$][\w$]*)\s*=\s*(use\w+)\s*\(/g
  while ((m = direct.exec(text)) !== null) {
    if (TRANSLATOR_HOOK.test(m[2])) names.add(m[1])
  }
  return names
}

function collectKeys(text, lanes, set) {
  const addKey = (key) => {
    for (const lane of lanes) {
      const map = LANE_FILES[lane]?.en
      if (map && key in map) {
        const s = set.get(lane) ?? new Set()
        s.add(key)
        set.set(lane, s)
      }
    }
  }
  const addPrefix = (stem) => {
    for (const lane of lanes) {
      const map = LANE_FILES[lane]?.en
      if (!map) continue
      const s = set.get(lane) ?? new Set()
      for (const key of Object.keys(map)) if (key.startsWith(stem)) s.add(key)
      set.set(lane, s)
    }
  }
  for (const key of keyMapKeys(text)) addKey(key)
  for (const re of CALLS) {
    re.lastIndex = 0
    let m
    while ((m = re.exec(text)) !== null) addKey(m[1])
  }
  for (const re of TEMPLATE_CALLS) {
    re.lastIndex = 0
    let m
    while ((m = re.exec(text)) !== null) {
      const spec = templateKeyStem(m[1])
      if (!spec) continue
      if (spec.kind === 'key') addKey(spec.value)
      else addPrefix(spec.value)
    }
  }
  // A call whose key is written in the same file but not at the call: a ternary with literal
  // branches, or a read into a file-local map of string literals. 76 call sites in the tree were
  // invisible to the collection above, and their subsets dropped the keys they paint.
  for (const call of findStaticKeyCalls(text)) {
    for (const key of call.keys) addKey(key)
  }
  for (const name of translatorNames(text)) {
    if (name === 't') continue
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    for (const re of [
      new RegExp('\\b' + escaped + "\\(\\s*'([^'\\\\]+)'", 'g'),
      new RegExp('\\b' + escaped + '\\(\\s*"([^"\\\\]+)"', 'g'),
    ]) {
      let m
      while ((m = re.exec(text)) !== null) addKey(m[1])
    }
    const templated = new RegExp('\\b' + escaped + '\\(\\s*`([^`]*)`', 'g')
    let m
    while ((m = templated.exec(text)) !== null) {
      const spec = templateKeyStem(m[1])
      if (!spec) continue
      if (spec.kind === 'key') addKey(spec.value)
      else addPrefix(spec.value)
    }
  }
}

/**
 * A core module a surface imports, resolved to its file on disk, or null.
 *
 * Only deep paths are followed (`@learning-hub/core/private-vault/versions`). A barrel import
 * (`@learning-hub/core/private-vault`) names no single module, and guessing which one it re-exports
 * from is how a subset grows to carry a whole catalog it never paints.
 */
const coreModule = (spec) => {
  const m = /^@learning-hub\/core\/(.+)$/.exec(spec)
  if (!m) return null
  for (const candidate of [`${m[1]}.ts`, `${m[1]}.tsx`, `${m[1]}/index.ts`]) {
    const file = join(root, 'packages/core/src', candidate)
    if (existsSync(file)) return file
  }
  return null
}

const IMPORT_FROM = /from\s+['"](@learning-hub\/core\/[^'"]+)['"]/g

/**
 * One read per file, for the whole run.
 *
 * This generator used to read every surface file twice - once to collect the keys it names, once
 * again in the pass that attributes the keys of the core modules a surface imports - and that second
 * pass walked all 4,609 files once per surface to find the ones it owned (541 x 4,609 `owner()`
 * calls). On a cold worktree the reads are the cost: the door checks a landing out into a worktree
 * nothing has read, so every read is a miss. The text is 21 MB, the sets are the same sets, and the
 * output is byte-identical - both passes decide from `owner(file)`, and grouping by it once cannot
 * change which surface a file belongs to.
 */
const textCache = new Map()
function textOf(file) {
  let text = textCache.get(file)
  if (text === undefined) {
    text = readFileSync(file, 'utf8')
    textCache.set(file, text)
  }
  return text
}

/** The files each surface owns, decided once: `owner(file)` does not change between the passes. */
const filesByOwner = new Map()
for (const file of files) {
  const dir = owner(file)
  if (!dir) continue
  const owned = filesByOwner.get(dir)
  if (owned) owned.push(file)
  else filesByOwner.set(dir, [file])
}

const wanted = new Map()
for (const [dir, owned] of filesByOwner) {
  const lanes = surfaces.get(dir)
  const set = wanted.get(dir) ?? new Map()
  for (const file of owned) {
    const text = textOf(file)
    if (!text.includes('t(') && !text.includes('key:') && !text.includes('@learning-hub/core/'))
      continue
    collectKeys(text, lanes, set)
  }
  wanted.set(dir, set)
}

/**
 * The second half: keys a surface reaches through a core helper rather than naming itself.
 *
 * `check:surface-lanes` reported 0 violations before and after a fix that changed what a person
 * sees, because a gate that only sees a key when the surface's own files name it cannot see a key a
 * helper names. Attributing the imported module's keys closes that class for every surface.
 */
for (const [dir, lanes] of surfaces) {
  const set = wanted.get(dir) ?? new Map()
  for (const file of filesByOwner.get(dir) ?? []) {
    const text = textOf(file)
    if (!text.includes('@learning-hub/core/')) continue
    IMPORT_FROM.lastIndex = 0
    let m
    while ((m = IMPORT_FROM.exec(text)) !== null) {
      const module = coreModule(m[1])
      if (!module) continue
      collectKeys(textOf(module), lanes, set)
    }
  }
  wanted.set(dir, set)
}

const banner = (dir, lanes) => {
  const rel = relative(root, dir).split(sep).join('/')
  const lines = [
    `The catalog keys ${rel} paints, and nothing else.`,
    '',
    `Lanes this surface declares: ${lanes.join(', ') || 'none'}.`,
    'A lane it renders whole stays on the whole-lane module; the lanes here are subsets.',
    '',
    'GENERATED by scripts/gen-surface-catalogs.mjs. Do not edit by hand.',
  ]
  return ['/**', ...lines.map((l) => (l ? ` * ${l}` : ' *')), ' */'].join('\n')
}

const written = new Map()
/**
 * One module per surface and lane, not one per surface. A surface's files import different lanes:
 * folding them into a single module made a component that painted one lane carry every lane its
 * surface names, which grew `/review` by 246 KB (issue #3813). Per lane, a file pays for the lanes it
 * imports and the keys its surface calls in them - never the surface's other lanes.
 */
for (const [dir, lanes] of surfaces) {
  const set = wanted.get(dir) ?? new Map()
  for (const lane of lanes) {
    const keys = [...(set.get(lane) ?? [])].sort()
    if (keys.length === 0) continue
    const map = LANE_FILES[lane].en
    const pairs = keys.map((k) => `    ${JSON.stringify(k)}: ${JSON.stringify(map[k])},`).join('\n')
    const text = `${banner(dir, [lane])}
import { registerLaneCatalogs } from '@learning-hub/core/i18n'

registerLaneCatalogs({
  ${JSON.stringify(lane)}: {
${pairs}
  },
})
`
    written.set(join(OUT, `${slug(dir)}--${lane}.ts`), text)
  }
}

/**
 * A lane named in the wrong manifest is a silent loss, and this is the shape it takes.
 *
 * It happened here: a lane was added to `src/components/shared-lanes.ts`, which is the manifest for
 * files directly under `src/components`, while its keys were painted by `src/components/share/`,
 * which has its own `share-lanes.ts`. The collection skips a key whose lane the surface does not
 * declare, so no subset was written for it, the run reported every subset current, and the panel
 * would have painted dotted keys in both languages. "0 rewritten" beside a non-zero lane count was
 * the only signal, and a person had to notice it.
 *
 * The test is narrow on purpose. A manifest may name a lane that nothing under it paints for good
 * reasons (a lane a nested surface owns, a lane kept for a helper), and a check that fails on those
 * would be turned off within a day. What cannot be right is a lane named by a manifest whose keys are
 * painted by a *nested* surface that does not name it: that lane is one directory too high, and the
 * surface that paints it will render the key.
 */
const keysNamedIn = (text) => {
  const named = new Set()
  for (const re of CALLS) {
    re.lastIndex = 0
    let m
    while ((m = re.exec(text)) !== null) named.add(m[1])
  }
  for (const key of keyMapKeys(text)) named.add(key)
  return named
}

const misplaced = []
for (const [dir, lanes] of surfaces) {
  const set = wanted.get(dir) ?? new Map()
  const nested = files.filter(
    (file) => file !== dir && file.startsWith(dir + sep) && owner(file) !== dir,
  )
  if (nested.length === 0) continue
  // Keyed by the nested surface that paints it, so a lane both manifests declare is not an offender:
  // the nested subset carries it and the empty parent one costs nothing.
  const paintedBy = new Map()
  for (const file of nested) {
    const nestedOwner = owner(file)
    const named = keysNamedIn(readFileSync(file, 'utf8'))
    if (named.size === 0) continue
    const bucket = paintedBy.get(nestedOwner) ?? new Set()
    for (const key of named) bucket.add(key)
    paintedBy.set(nestedOwner, bucket)
  }
  for (const lane of lanes) {
    if ((set.get(lane)?.size ?? 0) > 0) continue
    const map = LANE_FILES[lane]?.en ?? {}
    for (const [nestedOwner, named] of paintedBy) {
      if ((surfaces.get(nestedOwner) ?? []).includes(lane)) continue
      const painted = [...named].filter((key) => key in map)
      if (painted.length === 0) continue
      misplaced.push({ dir, lane, nestedOwner, painted: painted.slice(0, 3) })
      break
    }
  }
}
if (misplaced.length > 0) {
  console.error(
    `surface catalogs: ${misplaced.length} lane(s) are named one manifest too high - nothing was written`,
  )
  for (const row of misplaced) {
    console.error(
      `  ${relative(root, row.dir)} names ${row.lane}, but ${relative(root, row.nestedOwner)} paints ${row.painted.join(', ')} and does not name it`,
    )
  }
  console.error(
    '  Move the lane to the nested surface manifest, and mirror it in that surface lane-catalog module.',
  )
  process.exit(1)
}

const check = process.argv.includes('--check')
const stale = []
// A committed subset this run would not write is not a subset any more: the surface stopped painting
// those keys, or a lane it registers whole took the file over. `--check` compared only the files it
// wrote, so an orphan sat in the tree green forever, and the next `--write` put a hand-deleted one
// back (issue #4932).
const orphans = existsSync(OUT)
  ? readdirSync(OUT)
      .filter((name) => name.endsWith('.ts'))
      .map((name) => join(OUT, name))
      .filter((path) => !written.has(path))
  : []
// A write run reports what it actually rewrote, not what it looked at. Every run regenerates all
// subsets in memory, so "wrote 484 subset(s)" was printed whether or not a byte changed, and that
// line read as evidence of 484 changed files when the diff had none. A subset whose text already
// matches is not written and is not counted.
const rewritten = []
for (const [path, text] of written) {
  if (check) {
    if (!existsSync(path) || readFileSync(path, 'utf8') !== text) stale.push(relative(root, path))
  } else {
    if (existsSync(path) && readFileSync(path, 'utf8') === text) continue
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, text)
    rewritten.push(relative(root, path))
  }
}
if (check) {
  for (const path of orphans) stale.push(`${relative(root, path)} (no surface writes it: orphan)`)
  if (stale.length) {
    console.error(
      `surface catalogs: ${stale.length} stale subset(s) - run scripts/gen-surface-catalogs.mjs`,
    )
    for (const p of stale) console.error(`  ${p}`)
    process.exit(1)
  }
  console.log(`surface catalogs: ${written.size} subset(s) current`)
  process.exit(0)
}
for (const path of orphans) {
  rmSync(path)
  console.log(`  removed ${relative(root, path)} (no surface writes it)`)
}
console.log(
  `surface catalogs: ${written.size} subset(s) current, ${rewritten.length} rewritten, ${orphans.length} removed`,
)
for (const p of rewritten) console.log(`  ${p}`)
