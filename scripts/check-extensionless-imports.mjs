#!/usr/bin/env node
/**
 * check-extensionless-imports.mjs - an extensionless relative import only works while the file it
 * names has an extension every resolver already tries.
 *
 * Why this exists. On 2026-12-06 one rename took out four instruments in a day: #4531 replaced
 * `lanes/lane-loaders.ts` with `lane-loaders.mjs`, and `registry.ts` still imported
 * `./lanes/lane-loaders` with no extension. TypeScript and Next resolve that; esbuild's default
 * extension list has no `.mjs`, so the route-byte gate, the render sweep and the hub-worker bundle
 * each died with "Could not resolve" and none of them could say why. The arabic gate's
 * `./a11-calibration-panel.ar` (a `.ar.ts` file) is the same shape.
 *
 * The rule: an extensionless relative import is fine when it names a `.ts`, `.tsx`, `.js` or `.jsx`
 * file, because those are what every resolver in this repo tries first. It is a defect when the
 * only file that matches carries another extension - `.mjs`, `.json`, `.css`, an `.ar.ts` twin -
 * because then only some of the resolvers can find it.
 *
 * Run: node scripts/check-extensionless-imports.mjs [repo-root]
 * Exit 0 when every extensionless relative import resolves to a default-extension file.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DEFAULT = ['.ts', '.tsx', '.js', '.jsx']
const SOURCE = /\.(?:ts|tsx|mjs|cjs|js|jsx)$/
const SKIP = new Set(['node_modules', '.next', '.git', 'dist', 'build', 'coverage', '.turbo'])
/** Extensions a specifier could be missing, beyond the four every resolver tries. */
const CANDIDATES = ['.mjs', '.cjs', '.json', '.css', '.ar.ts', '.ar.tsx']
/**
 * The two that were already there when this check landed, with the reason each is not a bug today.
 * Both name the generated lane table that #4531 turned into a `.mjs`; TypeScript resolves the pair
 * through `lane-loaders.d.ts` and Next resolves the extension, and every bundler in the repo was
 * taught `.mjs` by #4706, #4709 and #4764. A third one, or a new one anywhere, fails.
 */
const KNOWN = new Map([
  [
    'packages/core/src/i18n/catalogs/registry.ts',
    'imports ./lanes/lane-loaders, whose .mjs twin has a .d.ts TypeScript resolves; every bundler here now lists .mjs',
  ],
  [
    'packages/core/tests/i18n-ensure-lanes.test.ts',
    'the same lane table from the test side, run by node with the .mjs it loads',
  ],
])

/** `import x from './y'`, `export … from './y'`, `import('./y')`, `require('./y')`. */
const SPEC = /(?:from\s*|import\s*\(\s*|require\s*\(\s*)['"](\.[^'"]*)['"]/g

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const full = join(dir, name)
    if (statSync(full).isDirectory()) yield* walk(full)
    else if (SOURCE.test(name)) yield full
  }
}

/**
 * The extension an extensionless specifier would need, or null when a default extension or an
 * index file already matches, or undefined when nothing on disk matches.
 */
export function realExtension(spec, fromFile) {
  const base = resolve(dirname(fromFile), spec)
  const last = spec.slice(spec.lastIndexOf('/') + 1)
  if (extname(last)) return null
  if (DEFAULT.some((ext) => existsSync(base + ext))) return null
  if (existsSync(join(base, 'index.ts')) || existsSync(join(base, 'index.tsx'))) return null
  for (const ext of CANDIDATES) if (existsSync(base + ext)) return ext
  return undefined
}

function main() {
  const root = process.argv[2] ? resolve(process.argv[2]) : ROOT
  const findings = []
  const knownSeen = new Set()
  let scanned = 0
  for (const dir of ['apps', 'packages', 'scripts']) {
    const start = join(root, dir)
    if (!existsSync(start)) continue
    for (const file of walk(start)) {
      scanned += 1
      for (const m of readFileSync(file, 'utf8').matchAll(SPEC)) {
        const ext = realExtension(m[1], file)
        if (ext === null || ext === undefined) continue
        const known = KNOWN.get(relative(root, file))
        if (known) {
          knownSeen.add(relative(root, file))
          continue
        }
        findings.push(
          `${relative(root, file)}: import "${m[1]}" resolves only with the ${ext} extension`,
        )
      }
    }
  }
  // A scan of nothing is not a pass: with no files under the three roots the loop above adds no
  // findings, and the run used to print "ok: 0 source file(s)" and exit 0.
  if (scanned === 0) {
    console.error(
      'check-extensionless-imports could not run: no source files under apps, packages or scripts, so nothing was compared',
    )
    return 2
  }
  for (const file of KNOWN.keys()) {
    if (!knownSeen.has(file))
      console.log(`stale: ${file} is in KNOWN but no longer imports a non-default extension`)
  }
  // Printed before the findings branch: a red used to return above both this count and the stale
  // KNOWN list, so the person running it saw the findings and nothing about what was scanned.
  console.log(
    `ok: ${scanned} source file(s), no extensionless import of a non-default extension${knownSeen.size ? ` (${knownSeen.size} known, listed above)` : ''}`,
  )
  if (findings.length) {
    for (const finding of findings) console.log(`FAIL ${finding}`)
    console.log(
      `\n${findings.length} extensionless import(s) of a file whose extension is not .ts/.tsx/.js/.jsx. Write the extension in the specifier, or rename the file to one every resolver finds.`,
    )
    return 1
  }
  return 0
}

process.exit(main())
