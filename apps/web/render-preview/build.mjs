#!/usr/bin/env node
/**
 * One builder for the component harness (RV-10).
 *
 * Every entry used to be a hand-copied esbuild command in RUN.md (five flags' worth of aliases,
 * defines, externals and a banner, repeated per entry, plus a shell script for the tax panel), which
 * is how the runners and their builds drifted apart. This is that command once:
 *
 *   cd apps/web
 *   node render-preview/build.mjs billing-screen      # panel.css + billing-screen-bundle.js
 *   node render-preview/build.mjs browser schedule    # more than one entry
 *   node render-preview/build.mjs --all               # every entry in the tree
 *   node render-preview/build.mjs --list              # what the entries are
 *
 * Two kinds of entry:
 *
 * - A browser entry (`<name>-entry.tsx`) is bundled with esbuild into `<name>-bundle.js` next to it
 *   (`browser-entry.tsx` writes `bundle.js`, which is what `reader.html` loads). The aliases stand
 *   in for `next/link`, `@/lib/transport` and `next/navigation`, so the bundle never pulls in the hub
 *   worker, better-sqlite3 or a Next runtime: the page is a `file://` document.
 * - A generator (`entry.tsx`, `nav-entry.tsx`) is a Node script that renders static HTML with
 *   `renderToStaticMarkup` and writes the shells the runner photographs. It is run with tsx, once per
 *   variant (`VARIANT=en|ar`, `NAV_LOCALE=en|ar`).
 *
 * The stylesheet is compiled first by default (`build-css.mjs`, the app's real Tailwind output into
 * `panel.css`), because every shell links it; `--no-css` skips it when it has not changed.
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { BROWSER_BUNDLE } from './bundle-contract.mjs'
import { build as esbuild } from 'esbuild'

const here = import.meta.dirname
const web = path.resolve(here, '..')
const root = path.resolve(web, '../..')

/** The esbuild command every browser entry used to repeat in RUN.md, in one place. */
const BUNDLE_OPTIONS = {
  bundle: true,
  tsconfig: path.join(here, 'tsconfig.json'),
  // The contract both render harnesses share (bundle-contract.mjs): jsx, iife, the `process` stub
  // that used to live here as a `--define`/`--banner` pair, and the `.svg` loader.
  ...BROWSER_BUNDLE,
  alias: {
    'next/link': path.join(here, 'stub-link.tsx'),
    'next/navigation': path.join(here, 'stub-navigation.ts'),
    '@/lib/transport': path.join(here, 'stub-transport.ts'),
  },
  // Server-only imports stay external: nothing in a browser bundle may reach for them, and leaving
  // them external keeps the failure at import time instead of in a 2 MB inlined sqlite shim.
  external: ['node:*', 'fs', 'path', 'url', 'better-sqlite3'],
  logLevel: 'warning',
}

/** Generators write HTML shells rather than bundles: one tsx run per variant. */
const GENERATORS = {
  diagnostics: {
    script: 'render-preview/entry.tsx',
    env: { en: { VARIANT: 'en' }, ar: { VARIANT: 'ar' } },
  },
  nav: {
    script: 'render-preview/nav-entry.tsx',
    env: { ar: { NAV_LOCALE: 'ar' }, en: { NAV_LOCALE: 'en' } },
  },
}

/** `<name>-entry.tsx` in this directory, mapped to the bundle its shell loads. */
function entries() {
  const found = new Map()
  for (const file of fs.readdirSync(here)) {
    if (!file.endsWith('-entry.tsx')) continue
    const name = file.slice(0, -'-entry.tsx'.length)
    found.set(name, {
      kind: 'bundle',
      entry: file,
      out: name === 'browser' ? 'bundle.js' : `${name}-bundle.js`,
    })
  }
  for (const [name, generator] of Object.entries(GENERATORS)) {
    found.set(name, { kind: 'generator', ...generator })
  }
  return found
}

function tsxBin() {
  const local = path.join(root, 'node_modules', '.bin', 'tsx')
  return fs.existsSync(local) ? local : null
}

function run(command, args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: web,
      env: { ...process.env, ...env },
      stdio: 'inherit',
    })
    child.on('error', reject)
    child.on('exit', (code) =>
      code === 0 ? resolve() : reject(new Error(`${command} ${args.join(' ')} exited ${code}`)),
    )
  })
}

async function buildCss() {
  await import('./build-css.mjs')
}

async function buildBundle(name, spec) {
  const outfile = path.join(here, spec.out)
  await esbuild({ ...BUNDLE_OPTIONS, entryPoints: [path.join(here, spec.entry)], outfile })
  const bytes = fs.statSync(outfile).size
  console.log(`${name}: ${spec.entry} -> ${spec.out} (${bytes} bytes)`)
}

async function buildGenerator(name, spec) {
  const tsx = tsxBin()
  for (const [variant, env] of Object.entries(spec.env)) {
    // tsx is a root dev dependency; `npx` is the fallback for a checkout that has not installed yet.
    // The render tsconfig is the one with `jsx: react-jsx`: the app's own keeps JSX for Next, and a
    // generator run under it renders through `React.createElement` with no React in scope.
    const args = ['--tsconfig', 'render-preview/tsconfig.json', spec.script]
    if (tsx) await run(tsx, args, env)
    else await run('npx', ['tsx', ...args], env)
    console.log(`${name}: ${spec.script} ${variant}`)
  }
}

function usage(message) {
  if (message) console.error(message)
  console.error(
    'usage: node render-preview/build.mjs <entry>... [--no-css] [--all] [--list] [--allow-missing-fonts]',
  )
  process.exit(2)
}

async function main(argv) {
  const known = entries()
  const requested = []
  let css = true
  let all = false
  let list = false
  for (const arg of argv) {
    // Widths, overflow and spacing measured with --no-css are not trustworthy: the page keeps linking
    // whatever panel.css was built last, so a class added since then is not in the stylesheet and
    // every element measures as if it had no width limit. Build the CSS before believing a number.
    if (arg === '--no-css') css = false
    else if (arg === '--css') css = true
    else if (arg === '--all') all = true
    else if (arg === '--list') list = true
    // Accepted here only so it reaches build-css.mjs, which reads process.argv itself: it is the
    // explicit way to build a frame you already know is fallback type (#8044).
    else if (arg === '--allow-missing-fonts') continue
    else if (arg.startsWith('--')) usage(`unknown option ${arg}`)
    else requested.push(arg)
  }

  if (list || (!requested.length && !all)) {
    console.log('entries:')
    for (const [name, spec] of known) {
      const target =
        spec.kind === 'bundle' ? spec.out : `${path.basename(spec.script)} (one run per variant)`
      console.log(`  ${name.padEnd(16)} ${target}`)
    }
    if (!list && !requested.length && !all) usage()
    if (list) return 0
  }

  const names = all
    ? [...known.entries()]
        .filter(([, spec]) => {
          if (!spec.stale) return true
          console.log(`skipping ${spec.script}: ${spec.stale}`)
          return false
        })
        .map(([name]) => name)
    : requested
  const unknown = names.filter((name) => !known.has(name))
  if (unknown.length) usage(`unknown entry ${unknown.join(', ')}; see --list`)

  if (css) await buildCss()
  for (const name of names) {
    const spec = known.get(name)
    if (spec.kind === 'bundle') await buildBundle(name, spec)
    else await buildGenerator(name, spec)
  }
  console.log(`${names.length} entr${names.length === 1 ? 'y' : 'ies'} built`)
  return 0
}

const invokedDirectly =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)
if (invokedDirectly) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (error) => {
      console.error(error instanceof Error ? error.message : error)
      process.exit(1)
    },
  )
}

export { entries, main, BUNDLE_OPTIONS }
