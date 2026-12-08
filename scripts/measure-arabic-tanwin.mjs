/**
 * Arabic tanwin census (ARB-001 / FMT-007 follow-up). Run via
 * `npm run measure:tanwin`, which needs tsx because the catalogs are .ts.
 *
 * The repo owner's instruction, relayed through Instinct, is that tanwin stays
 * where the word is an adverbial accusative and that any sweep is applied by a
 * script rather than by hand. A sweep needs a census first, and a census needs
 * an instrument that anyone can re-run, so this is that instrument.
 *
 * For every lane catalog it counts Arabic keys, and within them:
 *   - tanwin      keys whose value carries fathatan, dammatan or kasratan;
 *   - adverbial   of those, keys carrying tanwin on a word in ADVERBIAL, the
 *                 conservative list of adverbial accusatives below. These are
 *                 the ones the owner's rule keeps;
 *   - other       keys carrying tanwin only on words the list does not know,
 *                 which is where a counted noun in the accusative shows up;
 *   - manyPlain   keys with an ICU `many {` branch whose last Arabic word ends
 *                 in a bare alif, i.e. the counted noun after a number was left
 *                 without its tanwin. Nothing about those needs an editorial
 *                 judgement, which is why they are the cheapest place for the
 *                 scripted pass to start.
 *
 * Self-checks, run before the census, exit 1 on failure:
 *   1. a planted fixture with recorded counts must be classified exactly;
 *   2. the glob must find more than one lane, and the per-file keys plus the
 *      base catalog's keys must add up to the assembled `ar` catalog exactly, so
 *      a broken glob cannot report a plausible smaller number. Every key in the
 *      shipped catalog is in exactly one of the counted files.
 */
import { readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { loadTs } from './lib/ts-module.mjs'

const { CATALOGS } = await loadTs(
  '../packages/core/src/i18n/index.ts',
  'measure:tanwin',
  import.meta.url,
)

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const CATALOGS_DIR = join(root, 'packages', 'core', 'src', 'i18n', 'catalogs')
const LANES = join(CATALOGS_DIR, 'lanes')

const ARABIC_TOKEN = /[\u0621-\u064A\u064B-\u064D]+/g
const TANWIN = /[\u064B-\u064D]/

/**
 * Adverbial accusatives (maf'ul mutlaq / zarf / hal) that appear in UI copy.
 * Deliberately short and literal: a word belongs here when its tanwin is the
 * accusative marker of an adverbial, never when it is the tanwin of a counted
 * noun or of an indefinite predicate. Every entry carries its own tanwin, so a
 * match is a word-for-word comparison and not a guess about grammar.
 */
export const ADVERBIAL = new Set([
  'أبدًا',
  'أساسًا',
  'أصلًا',
  'إطلاقًا',
  'احتياطيًا',
  'أسبوعيًا',
  'إضافيًا',
  'فعليًا',
  'أولًا',
  'آليًا',
  'بدلًا',
  'بطيئًا',
  'تاليًا',
  'تحديدًا',
  'تقريبًا',
  'تلقائيًا',
  'تمامًا',
  'ثالثًا',
  'ثانيًا',
  'جدًا',
  'جيدًا',
  'حاليًا',
  'حرفيًا',
  'خاصةً',
  'خصوصًا',
  'دائمًا',
  'رسميًا',
  'سابقًا',
  'سريعًا',
  'سنويًا',
  'شخصيًا',
  'شهريًا',
  'صعبًا',
  'عامةً',
  'غالبًا',
  'عالميًا',
  'عوضًا',
  'عمومًا',
  'فقط',
  'فعليًا',
  'قليلًا',
  'كثيرًا',
  'كليًا',
  'لاحقًا',
  'مؤقتًا',
  'مباشرةً',
  'محليًا',
  'مسبقًا',
  'مستقلًا',
  'معًا',
  'مثلًا',
  'مطلقًا',
  'منفصلًا',
  'نهائيًا',
  'واضحًا',
  'يدويًا',
  'يوميًا',
  'أحيانًا',
  'إجباريًا',
  'اختياريًا',
  'أخيرًا',
  'إجمالًا',
  'أيضًا',
  'حتمًا',
  'سهلًا',
])

/** Classifies one Arabic value. Pure, so the fixture can reach it. */
export function classify(value) {
  const words = String(value).match(ARABIC_TOKEN) ?? []
  const tanwin = words.some((word) => TANWIN.test(word))
  const adverbial = words.some((word) => ADVERBIAL.has(word))
  let manyPlain = false
  for (const match of String(value).matchAll(/many\s*\{([^{}]*)\}/g)) {
    const branchWords = match[1].match(ARABIC_TOKEN) ?? []
    const last = branchWords[branchWords.length - 1]
    if (last && last.endsWith('\u0627') && !TANWIN.test(last)) manyPlain = true
  }
  return { tanwin, adverbial, otherTanwin: tanwin && !adverbial, manyPlain }
}

/** Counts one catalog. Pure. */
export function countCatalog(ar) {
  const row = { keys: 0, tanwinKeys: 0, adverbialKeys: 0, otherTanwinKeys: 0, manyPlainKeys: 0 }
  for (const value of Object.values(ar)) {
    row.keys += 1
    const hit = classify(value)
    if (hit.tanwin) row.tanwinKeys += 1
    if (hit.adverbial) row.adverbialKeys += 1
    if (hit.otherTanwin) row.otherTanwinKeys += 1
    if (hit.manyPlain) row.manyPlainKeys += 1
  }
  return row
}

const FIXTURE = {
  'f.adverbial': 'يُحفظ تلقائيًا بعد كل تغيير',
  'f.other': 'بطاقةٌ واحدة',
  'f.plain': 'حفظ التغييرات',
  'f.manyPlain': '{count, plural, many {# قسما} other {# قسم}}',
  'f.manyTanwin': '{count, plural, many {# قسمًا} other {# قسم}}',
}
const FIXTURE_EXPECTED = {
  keys: 5,
  tanwinKeys: 3,
  adverbialKeys: 1,
  otherTanwinKeys: 2,
  manyPlainKeys: 1,
}

export function selfCheck() {
  const problems = []
  const got = countCatalog(FIXTURE)
  for (const [field, want] of Object.entries(FIXTURE_EXPECTED)) {
    if (got[field] !== want)
      problems.push(`fixture ${field}: expected ${want}, counted ${got[field]}`)
  }
  return problems
}

async function loadLanes() {
  const out = []
  for (const name of readdirSync(LANES).sort()) {
    if (!name.endsWith('.ts') || name === 'index.ts') continue
    const mod = await import(pathToFileURL(join(LANES, name)).href)
    out.push({ file: `lanes/${name}`, ar: mod.ar ?? {} })
  }
  const base = await import(pathToFileURL(join(CATALOGS_DIR, 'ar.ts')).href)
  // ar.ts spreads the lanes in, so the base file already holds every lane key.
  // Counting it whole would count them twice; what belongs to it alone is what
  // the lanes do not define.
  const laneKeys = new Set(out.flatMap((lane) => Object.keys(lane.ar)))
  const baseOnly = Object.fromEntries(
    Object.entries(base.ar ?? {}).filter(([key]) => !laneKeys.has(key)),
  )
  out.push({ file: 'ar.ts (base catalog, keys outside lanes)', ar: baseOnly })
  return out
}

const json = process.argv.includes('--json')
const wantKeys = process.argv.includes('--keys')
const problems = selfCheck()
if (problems.length > 0) {
  console.error('self-check failed, the numbers below would be wrong:')
  for (const problem of problems) console.error(`  ${problem}`)
  process.exit(1)
}

const lanes = await loadLanes()
if (lanes.length < 10) {
  console.error(`self-check failed: found ${lanes.length} lane catalogs, expected more than 10`)
  process.exit(1)
}

const rows = lanes.map(({ file, ar }) => ({ file, ...countCatalog(ar) }))
const total = rows.reduce(
  (sum, row) => {
    for (const field of [
      'keys',
      'tanwinKeys',
      'adverbialKeys',
      'otherTanwinKeys',
      'manyPlainKeys',
    ]) {
      sum[field] += row[field]
    }
    return sum
  },
  { file: 'TOTAL', keys: 0, tanwinKeys: 0, adverbialKeys: 0, otherTanwinKeys: 0, manyPlainKeys: 0 },
)

const assembled = Object.keys(CATALOGS.ar).length
if (total.keys !== assembled) {
  console.error(
    `self-check failed: counted keys add up to ${total.keys} but the assembled ar catalog has ${assembled}, so the glob missed a file`,
  )
  process.exit(1)
}

if (wantKeys) {
  // The key list, so the future scripted pass starts from the census instead of
  // re-deriving it: `--keys` prints one line per key that carries tanwin or a
  // bare-alif many branch, with which of the two it hit.
  for (const { file, ar } of lanes) {
    for (const [key, value] of Object.entries(ar)) {
      const hit = classify(value)
      const flags = [
        hit.adverbial ? 'adverbial' : hit.tanwin ? 'other-tanwin' : '',
        hit.manyPlain ? 'many-plain' : '',
      ]
        .filter(Boolean)
        .join(',')
      if (flags) console.log(`${file}\t${key}\t${flags}`)
    }
  }
} else if (json) {
  console.log(JSON.stringify({ total, rows }, null, 2))
} else {
  const order = ['file', 'keys', 'tanwinKeys', 'adverbialKeys', 'otherTanwinKeys', 'manyPlainKeys']
  const lines = [
    order.join('\t'),
    ...rows
      .sort((a, b) => b.tanwinKeys - a.tanwinKeys)
      .map((row) => order.map((field) => row[field]).join('\t')),
    order.map((field) => total[field]).join('\t'),
  ]
  console.log(lines.join('\n'))
  console.log(
    `\n${lanes.length} files, ${total.keys} ar keys, ${total.tanwinKeys} with tanwin: ${total.adverbialKeys} on an adverbial accusative, ${total.otherTanwinKeys} only on other words, ${total.manyPlainKeys} with a many branch ending in a bare alif`,
  )
}
