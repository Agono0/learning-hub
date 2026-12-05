/**
 * Scaffold a new interface language: `npm run new-locale -- <code> <English name> <native name> <ltr|rtl>`
 * e.g. `npm run new-locale -- fr French Français ltr`.
 *
 * It writes an EMPTY catalog (`packages/core/src/i18n/catalogs/<code>.ts`) and inserts one line at
 * each `new-locale:` anchor in the files that list catalogs by name (the manifest, the registry's
 * loader table, the server registration, and the two test setups). Nothing is translated: every
 * key falls back to English until a translator adds it, and `npm run check:i18n-coverage` prints
 * how many keys the new language has (`-- --missing <code>` lists the rest with their English text).
 *
 * It checks every anchor before it writes anything, so a failure leaves the tree untouched.
 * The insert helpers are exported for `scripts/new-locale.test.mjs`.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))

export const CODE = /^[a-z]{2,3}$/
const NAME = /^[^'"\\\r\n`$]+$/

/** The text with `line` inserted on its own line directly above the anchor line. */
export function insertAboveAnchor(text, anchor, line) {
  const marker = `// ${anchor}`
  const lines = text.split('\n')
  const at = lines.findIndex((l) => l.trim() === marker)
  if (at === -1) throw new Error(`anchor "${marker}" not found`)
  if (lines.filter((l) => l.trim() === marker).length !== 1) {
    throw new Error(`anchor "${marker}" appears more than once`)
  }
  const indent = lines[at].match(/^\s*/)[0]
  lines.splice(at, 0, indent + line)
  return lines.join('\n')
}

/** The edits for one locale, as [relative path, anchor, line] rows. */
export function planEdits({ code, englishName, nativeName, dir }) {
  const registerLine = `registerCatalog('${code}', ${code}Catalog)`
  const server = 'apps/web/src/server/register-catalogs.ts'
  const coreSetup = 'packages/core/tests/setup/i18n-catalogs.ts'
  const webSetup = 'apps/web/tests/setup/i18n-catalogs.ts'
  const imp = (path) => `import { catalog as ${code}Catalog } from '${path}'`
  return [
    [
      'packages/core/src/i18n/locales.ts',
      'new-locale:insert',
      `{ code: '${code}', englishName: '${englishName}', nativeName: '${nativeName}', dir: '${dir}', coverage: 'partial' },`,
    ],
    [
      'packages/core/src/i18n/catalogs/registry.ts',
      'new-locale:loader',
      `${code}: async () => (await import('./${code}')).catalog,`,
    ],
    [server, 'new-locale:import', imp(`@learning-hub/core/i18n/catalogs/${code}`)],
    [server, 'new-locale:register', registerLine],
    [coreSetup, 'new-locale:import', imp(`../../src/i18n/catalogs/${code}`)],
    [coreSetup, 'new-locale:register', registerLine],
    [webSetup, 'new-locale:import', imp(`@learning-hub/core/i18n/catalogs/${code}`)],
    [webSetup, 'new-locale:register', registerLine],
  ]
}

export function catalogStub({ code, englishName }) {
  return `/**
 * ${englishName} interface catalog (\`${code}\`).
 *
 * Keys are the English catalog's keys. A key left out shows its English text, which is the
 * intended way to build a language up: translate a screen at a time and ship what is done.
 * Never write an empty string for a key you have not translated: an empty value renders as blank
 * text, not as English, and the coverage check rejects it.
 *
 * See what is left:   npm run check:i18n-coverage -- --missing ${code}
 * Keep placeholders:  {name} and plural blocks must match the English text (the check compares).
 * Guide: docs/adding-a-language.md
 */
export const catalog: Record<string, string> = {
  // 'some.key': 'translated text',
}
`
}

export function scaffold(args, base = root) {
  const [code, englishName, nativeName, dir] = args
  if (!CODE.test(code ?? ''))
    throw new Error('code must be 2 or 3 lowercase letters, like fr or fil')
  if (!englishName || !NAME.test(englishName)) throw new Error('give the English name, no quotes')
  if (!nativeName || !NAME.test(nativeName)) throw new Error('give the native name, no quotes')
  if (dir !== 'ltr' && dir !== 'rtl') throw new Error('direction must be ltr or rtl')
  const manifest = readFileSync(join(base, 'packages/core/src/i18n/locales.ts'), 'utf8')
  if (new RegExp(`code: '${code}'`).test(manifest))
    throw new Error(`${code} is already in the manifest`)
  const file = join(base, `packages/core/src/i18n/catalogs/${code}.ts`)
  if (existsSync(file)) throw new Error(`${file} already exists`)
  const info = { code, englishName, nativeName, dir }
  // Compute every edit first; write only when all of them succeeded.
  const texts = new Map()
  for (const [path, anchor, line] of planEdits(info)) {
    const current = texts.get(path) ?? readFileSync(join(base, path), 'utf8')
    texts.set(path, insertAboveAnchor(current, anchor, line))
  }
  for (const [path, text] of texts) writeFileSync(join(base, path), text)
  writeFileSync(file, catalogStub(info))
  return { file, edited: [...texts.keys()] }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { file, edited } = scaffold(process.argv.slice(2))
    console.log(`created ${file}`)
    for (const path of edited) console.log(`edited  ${path}`)
    console.log(`\nNothing is translated yet; every key shows English. Next:`)
    console.log(`  npm run check:i18n-coverage -- --missing ${process.argv[2]}`)
  } catch (error) {
    console.error(`new-locale: ${error.message}`)
    console.error('usage: npm run new-locale -- <code> <English name> <native name> <ltr|rtl>')
    process.exit(1)
  }
}
