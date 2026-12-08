#!/usr/bin/env node
/**
 * @file check-preview-entries.mjs
 * @description Every relative import in a render-preview entry resolves to a file.
 *
 * Why: the preview entries import the app's page modules by relative path, and nothing checked
 * those paths. When the private vault page moved to /secrets (#7027) the entry kept importing
 * `../app/private-vault/page`, a directory that no longer exists. esbuild only reports that when it
 * bundles the entry, and the entries are bundled by the browser specs, so the break sat in the tree
 * and `check:unused` was the only thing that noticed - as a knip "unresolved import", one number
 * among a backlog, which is not where a broken build belongs.
 *
 * A per-file parse cannot catch it either: `check:parses` builds each file on its own, and a
 * specifier that resolves to nothing parses perfectly. Resolution is the check.
 */
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ENTRY_DIR = join(ROOT, 'apps/web/render-preview')

/** The specifier of every relative import or re-export in `source`, with its line number. */
export function relativeImports(source) {
  const out = []
  const pattern = /(?:^|\n)\s*(?:import|export)[^;\n]*?from\s+['"](\.[^'"]+)['"]/g
  let match
  while ((match = pattern.exec(String(source ?? '')))) {
    // The match may start on the newline before the import; the line the reader sees is the one
    // after it.
    const start = match.index + (match[0].startsWith('\n') ? 1 : 0)
    const line = String(source).slice(0, start).split('\n').length
    out.push({ specifier: match[1], line })
  }
  return out
}

/**
 * Whether `specifier`, written in `fromFile`, names a file. Node and esbuild both accept the
 * extensionless forms, so a directory with an index file counts.
 */
export function resolves(fromFile, specifier, exists = existsSync) {
  const base = resolve(dirname(fromFile), specifier)
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.mjs`,
    join(base, 'index.ts'),
    join(base, 'index.tsx'),
  ]
  return candidates.some((candidate) => {
    if (!exists(candidate)) return false
    try {
      return !statSync(candidate).isDirectory()
    } catch {
      return true
    }
  })
}

/** Every `*-entry.tsx` (and `entry.tsx`) in the preview directory. */
export function entryFiles(dir = ENTRY_DIR) {
  return readdirSync(dir)
    .filter((name) => name === 'entry.tsx' || name.endsWith('-entry.tsx'))
    .sort()
    .map((name) => join(dir, name))
}

export function brokenImports(
  files,
  read = (path) => readFileSync(path, 'utf8'),
  exists = existsSync,
) {
  const broken = []
  for (const file of files) {
    for (const { specifier, line } of relativeImports(read(file))) {
      if (!resolves(file, specifier, exists)) broken.push({ file, line, specifier })
    }
  }
  return broken
}

function main() {
  const files = entryFiles()
  if (!files.length) {
    console.error(
      'preview-entries: found no entry files, which is a broken run and not a clean tree',
    )
    process.exit(2)
  }
  const broken = brokenImports(files)
  if (broken.length) {
    for (const { file, line, specifier } of broken) {
      console.error(
        `preview-entries: ${file.slice(ROOT.length + 1)}:${line} imports ${specifier}, which does not resolve`,
      )
    }
    console.error(
      `preview-entries: ${broken.length} broken import(s) across ${files.length} entry files`,
    )
    process.exit(1)
  }
  console.log(`preview-entries: ${files.length} entry files, every relative import resolves`)
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) main()
