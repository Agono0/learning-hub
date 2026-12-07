#!/usr/bin/env node
/**
 * check:i18n-duplicate-keys - a catalog file that binds a key twice cannot compile, and no gate
 * noticed until the compiler aborted the program (#6243).
 *
 * This asks the different question: within one object literal in one catalog file, is any name
 * bound twice? A finding here is a TS1117 waiting to happen, and the fix is in the catalog file,
 * not in a baseline.
 *
 * Usage:
 *   npx tsx scripts/check-i18n-duplicate-keys.mjs [--list]
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { duplicateKeysInSource } from './lib/i18n-duplicate-keys.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const CATALOGS = join(root, 'packages/core/src/i18n/catalogs')

function* filesUnder(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) yield* filesUnder(path)
    else if (path.endsWith('.ts') && !path.endsWith('.d.ts')) yield path
  }
}

const list = process.argv.includes('--list')
const findings = []
for (const path of filesUnder(CATALOGS)) {
  for (const finding of duplicateKeysInSource(readFileSync(path, 'utf8'), path)) {
    findings.push({ file: relative(root, path), ...finding })
  }
}

if (findings.length === 0) {
  console.log('duplicate catalog keys: none')
  process.exit(0)
}

for (const f of findings) {
  console.log(`${f.file}:${f.line}  "${f.key}" is bound ${f.count} times in one object literal`)
}
if (list) process.exit(0)
console.log(
  `\n${findings.length} key(s) bound twice inside one object literal. Each is a TS1117 that aborts the catalog program; fix the file.`,
)
process.exit(1)
