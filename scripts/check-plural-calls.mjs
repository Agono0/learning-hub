/**
 * check:plural-calls. Fails when a formatted string reaches a plural argument, including through a
 * dynamic key, a local variable or a local formatter closure. Rules and the reason live in
 * plural-call-rules.mjs. No baseline: the tree has no such call, and a new one should be fixed
 * (pass the number; the translator formats it with the numerals preference).
 *
 * Run: `npm run check:plural-calls`.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadTs } from './lib/ts-module.mjs'

const { ar: arabicCatalog } = await loadTs(
  '../packages/core/src/i18n/catalogs/ar.ts',
  'check:plural-calls',
  import.meta.url,
)
const { en: englishCatalog } = await loadTs(
  '../packages/core/src/i18n/catalogs/en.ts',
  'check:plural-calls',
  import.meta.url,
)
import { pluralArguments } from './plural-args-rules.mjs'
import { scanSource } from './plural-call-rules.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const SKIP = new Set(['node_modules', '.next', 'out', 'dist', '.git', 'tests', 'coverage'])

function sources(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) sources(path, out)
    else if (/\.tsx?$/.test(entry.name) && !/\.(d|test)\.tsx?$/.test(entry.name)) out.push(path)
  }
  return out
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const catalogs = [arabicCatalog, englishCatalog]
  const pluralArgs = pluralArguments(catalogs)
  const keys = new Set(catalogs.flatMap((c) => Object.keys(c)))
  const findings = []
  for (const dir of ['apps', 'packages']) {
    for (const file of sources(join(root, dir))) {
      const text = readFileSync(file, 'utf8')
      if (!/\b(?:t|tr|tShared|translate|say|tIdle|tL6)\(/.test(text)) continue
      findings.push(
        ...scanSource(text, relative(root, file).split('\\').join('/'), pluralArgs, keys),
      )
    }
  }
  console.log(
    `${pluralArgs.size} plural keys, ${findings.length} formatted value(s) reach a plural argument`,
  )
  for (const f of findings) console.log(`  ${f.where} ${f.key} ${f.arg}: ${f.value}`)
  if (findings.length > 0) {
    console.error(
      '\nA plural block needs a number and throws on a string. Pass the number itself; the translator applies the numerals preference.',
    )
    process.exit(1)
  }
  console.log('no formatted plural argument')
}
