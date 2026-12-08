/**
 * Glossary vocabulary gate (#2457).
 *
 * Five object terms the Arabic catalog must not use for the wrong object. This is not a style
 * checker: a term that is not in TERMS is never reported, there is no fuzzy matching, and every row
 * says in one line why a hit is wrong. A legitimate use is an allowlist entry that names the key
 * and the reason - the table changes only when a word is wrong on its face.
 *
 * Register rows are deliberately absent. Banning «ليس» or «لم» would red-light the 316 files that
 * are still MSA on the first run, and a gate that does that gets turned off within a week. They
 * belong here once every file carries a register flag the gate can read.
 *
 * What it cannot see: the deck row is key-scoped, so a deck value sitting under a key whose name
 * never says "deck" escapes it. The glossary audit (docs/arabic-glossary.md) is what catches those;
 * this gate is the tripwire for the words that came back, not a replacement for the audit.
 *
 * Registry, not filenames: `catalogs/ar.ts` is loaded by name - it holds ~1,300 keys and does not
 * end in `.ar.ts`, so a filename glob would be short - and it carries every lane.
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadTs } from './lib/ts-module.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const ALLOWLIST = join(root, 'scripts', 'glossary-allowlist.json')

const TERMS = [
  {
    id: 'deck',
    terms: ['حزمة', 'حزم'],
    // حزمة is the right word for a pack: an .apkg, a language or audio pack, an exam pack, a
    // diagnostic bundle. The row only fires where the key says the thing is a deck.
    keyPattern: /deck/i,
    context: 'a deck: the set of cards a review session draws from',
    replacement: 'مجموعة (plural مجموعات)',
    reason:
      'the deck word was swept to مجموعة across 21 strings (docs/I18N-ARABIC-DECK-WORD.md) and came back at ar.ts:1183',
  },
  {
    id: 'card',
    terms: ['كارت', 'كروت'],
    context: 'a review card',
    replacement: 'بطاقة (plural بطاقات)',
    reason: 'l7 used كارت 112 times against بطاقة 9; one word per object in every register',
  },
  {
    id: 'settings',
    terms: ['تظبيط', 'تظبيطات'],
    context: 'settings',
    replacement: 'الإعدادات',
    reason: 'تظبيط means repairing something broken, not adjusting a setting',
  },
  {
    id: 'note',
    terms: ['ملحوظة', 'ملحوظات'],
    context: 'a note',
    replacement: 'ملاحظة (plural ملاحظات)',
    reason: 'one word per object: the note word is ملاحظة in every lane',
  },
  {
    id: 'session-credits',
    terms: ['طاقة المراجعة'],
    context: "a session's energy or credits",
    replacement: 'طاقة الجلسة',
    reason: 'session is جلسة; مراجعة is the activity, not the thing that carries the credits',
  },
]

// Arabic letters, for the word boundary. `ال` is allowed in front of a term so the definite and
// plural forms hit the same row.
const AR = '\u0621-\u063A\u0641-\u064A'
const TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g

const strip = (value) => value.replace(TASHKEEL, '')
const pattern = (term) => new RegExp(`(?:^|[^${AR}])(?:ال)?${strip(term)}(?:[^${AR}]|$)`, 'u')

const MATCHERS = TERMS.flatMap((row) =>
  row.terms.map((term) => ({ row, term, re: pattern(term), keyPattern: row.keyPattern })),
)

const { ar: arabicCatalog } = await loadTs(
  '../packages/core/src/i18n/catalogs/ar.ts',
  'check:glossary',
  import.meta.url,
)

const entries = Object.entries(arabicCatalog).filter(([, value]) => typeof value === 'string')

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // A run that reads no value guards nothing: an empty catalog is a failure, not a pass.
  if (entries.length === 0) {
    console.error(
      'glossary: scanned 0 values - the catalog did not load, so this check proved nothing',
    )
    process.exit(1)
  }

  const allowlist = existsSync(ALLOWLIST) ? JSON.parse(readFileSync(ALLOWLIST, 'utf8')) : {}
  const findings = []
  for (const [key, value] of entries) {
    const text = strip(value)
    for (const { row, term, re, keyPattern } of MATCHERS) {
      if (keyPattern && !keyPattern.test(key)) continue
      if (!re.test(text)) continue
      findings.push({ key, term, row, value })
      break
    }
  }

  const reported = findings.filter((f) => !(f.key in allowlist))
  const listAll = process.argv.includes('--list')
  for (const f of listAll ? findings : reported) {
    console.error(`glossary: ${f.key}`)
    console.error(`  ${f.row.id}: «${f.term}» in «${f.value.slice(0, 90)}»`)
    console.error(`  -> ${f.row.replacement} - ${f.row.reason}`)
  }
  const stale = Object.keys(allowlist).filter((key) => !(key in arabicCatalog))
  if (stale.length) {
    for (const key of stale) console.error(`glossary: allowlist entry ${key} is not in any catalog`)
    console.error('glossary: remove stale allowlist entries by hand; they hide a key that is gone')
    process.exit(1)
  }
  if (reported.length) {
    console.error(
      `glossary: ${entries.length} values scanned, ${findings.length} finding(s), ${reported.length} not allowlisted`,
    )
    console.error(
      'Use the replacement, or add the key to scripts/glossary-allowlist.json with one line saying why this use is legitimate.',
    )
    process.exit(1)
  }
  console.log(
    `glossary: ok (${entries.length} values scanned, ${findings.length} finding(s), all allowlisted with a reason)`,
  )
}

export { MATCHERS, TERMS, strip }
