/**
 * Arabic catalog quality ratchet (spec 13.11 FMT-007, ARB-001) - run via
 * `npm run check:arabic`.
 *
 * Key parity is already enforced by scripts/check-i18n-parity.mjs, which today
 * reports 7976 keys in both catalogs. This checks the quality of what sits
 * behind those keys. Two rules, and a baseline, so the findings that predate
 * the rule cannot red main:
 *
 *  - untranslated: the Arabic value has no Arabic letters and carries a Latin
 *    word that is not a product name, an acronym or a unit. A placeholder-only
 *    value ({count} / {max}) is not untranslated and is never reported.
 *  - literal-digit: a number is written into the Arabic sentence instead of
 *    arriving as a placeholder, so it cannot follow the reader's numeral
 *    setting and a translator cannot change it. Each finding says why:
 *      placeholder-missing - the English value has a placeholder the Arabic lacks
 *      hardcoded-quantity  - digits in prose with no placeholder on either side
 *    Digits that belong to an identifier or a formula (FSRS-6, SO3, 1.2.3) are
 *    skipped, and say so in the code rather than the report, and so is a CSS
 *    colour literal (#4f46e5): a colour has no reader-facing numeral.
 *
 * A value that is input syntax rather than prose is never reported as
 * untranslated: a path (/settings?tab=access) and a field:value query example
 * (tag:biology before:2026-03-01) are shown so the reader can copy them, and
 * translating either one would break the example it teaches.
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const BASELINE = join(root, 'scripts', 'arabic-quality-baseline.json')
const LANES = join(root, 'packages', 'core', 'src', 'i18n', 'catalogs', 'lanes')

/**
 * Screens whose copy is not a lane pair: a module in `packages/core` that carries the English and
 * the Arabic for one screen side by side, because the screen has to render words before a catalog
 * chunk can load (the crash screen is the case that forced it, `app/global-error.tsx`).
 *
 * A lane is found by its two files in the folder above; a module like this is invisible to that
 * walk, so its Arabic was checked by nothing but its own field-by-field parity helper. That helper
 * only catches a missing field, never a wrong word. Listing the module here puts its Arabic under
 * the same rules as every lane value: no English prose in the Arabic, no number written into the
 * sentence.
 */
const SIDE_BY_SIDE = [
  { file: 'packages/core/src/crash-client/index.ts', export: 'CRASH_COPY' },
  // The whole-file copy modules: the sources in the inventory whose entire file is a string map
  // rather than a map inside a component. Each exports one object with `en` and `ar` beside each
  // other, so its Arabic can be read the way a lane pair's is. The maps inside .tsx components are
  // not here: pulling values out of JSX-bearing files is a different parser and a different risk,
  // and this list should not grow a shape nobody has read the findings for.
  { file: 'apps/web/src/lib/form-strings.ts', export: 'FORM_STRINGS' },
  { file: 'apps/web/src/components/quality-checks-copy.ts', export: 'QUALITY_COPY' },
  { file: 'apps/web/src/components/pages/aliases-strings.ts', export: 'ALIAS_STRINGS' },
  { file: 'apps/web/src/components/backup/legacy-scan-strings.ts', export: 'LEGACY_SCAN_STRINGS' },
  { file: 'apps/web/src/components/backup/safety-strings.ts', export: 'SAFETY_STRINGS' },
  { file: 'apps/web/src/lib/skill-graph-copy.ts', export: 'SKILL_GRAPH_COPY' },
  { file: 'apps/web/src/lib/marketplace-offline-copy.ts', export: 'MARKETPLACE_OFFLINE_COPY' },
  { file: 'apps/web/app/settings/sections/pause-precheck-copy.ts', export: 'PAUSE_PRECHECK_COPY' },
  {
    file: 'apps/web/src/components/reading/reading-direction-copy.ts',
    export: 'READING_DIRECTION_COPY',
  },
  {
    file: 'apps/web/src/components/reading/reading-direction-copy.ts',
    export: 'RESURFACE_DIRECTION_COPY',
  },
]

const ARABIC = /[\u0600-\u06FF]/
/**
 * A word of three or more characters starting with a letter of any script (the caller has already
 * ruled out Arabic letters). Three, as the Latin rule always had, so a unit or an initial is not prose.
 */
const OTHER_SCRIPT_WORD = /\p{L}[\p{L}\p{N}.+'\u2019-]{2,}/gu

/**
 * Latin tokens that are names, not untranslated prose. A product name stays in
 * Latin inside an Arabic sentence; without this list every "Anki" reads as a
 * translation gap.
 */
export const PROPER_NOUNS = new Set([
  'macos',
  'ios',
  'ipados',
  'android',
  'windows',
  'linux',
  'json',
  'markdown',
  'html',
  'csv',
  'pdf',
  'png',
  'svg',
  'mp3',
  'mp4',
  'url',
  'api',
  'http',
  'https',
  'fsrs',
  'anki',
  'ankiconnect',
  'openai',
  'anthropic',
  'gemini',
  'deepseek',
  'google',
  'three.js',
  'threejs',
  'e-ink',
  'spotlight',
  'palette',
  'zen',
  'chat',
  'pro',
  'plus',
  'max',
  'cc',
  'by',
  'ai',
  'gpt',
  'claude',
  'srs',
  'e',
  'ink',
  'low',
  'poly',
  'low-poly',
  'example.com',
  'e',
  'g',
  // Standard names, written the same in every language (a rule gap, not a translation gap).
  'doi',
  'isbn',
  // Metric and format acronyms, and the formats whose own name is the value. Arabic technical
  // writing keeps these in Latin: they are names and labels, not untranslated prose. Each one was
  // read in its own catalog value before it was added here.
  'epub',
  'webdav',
  'rmssd',
  'edi',
  'mrr',
  'adl',
  'pdl',
  // The sync providers a value names in a list: product names, not prose.
  'nextcloud',
  'koofr',
  'fastmail',
  'nas',
])

const PLACEHOLDER_ANY = /\{[^{}]*\}/g

function placeholdersOf(text) {
  // Every `{name}` the value carries, at any depth, but never an ICU branch body. A plural reads
  // `{count, plural, one {comment} other {comments}}`: `count` is a placeholder, and the braces
  // around `comment` hold text the reader sees, so reading them as placeholders made every English
  // plural look like it carried `{comments}` the Arabic lacked. A placeholder *inside* a branch
  // (`{size}` in every branch of a plural) is still a placeholder, so the walk recurses into bodies.
  const out = []
  walk(text, false)
  return out

  function walk(chunk, insidePlaceholder) {
    let i = 0
    while (i < chunk.length) {
      if (chunk[i] !== '{') {
        i += 1
        continue
      }
      let depth = 0
      let j = i
      for (; j < chunk.length; j++) {
        if (chunk[j] === '{') depth += 1
        else if (chunk[j] === '}') {
          depth -= 1
          if (depth === 0) break
        }
      }
      if (j >= chunk.length) return
      const body = chunk.slice(i + 1, j)
      if (insidePlaceholder) {
        walk(body, false) // a branch body: the text in it, and any placeholder inside it
      } else {
        const head = /^\s*([A-Za-z_][\w]*)\s*(?:,|$)/.exec(body)
        if (head) out.push(head[1].toLowerCase())
        walk(body, true) // the selector list and its branches
      }
      i = j + 1
    }
  }
}

/** True when the digits at `index` belong to an identifier or a formula. */
export function isIdentifierDigit(text, index, length) {
  const before = text.slice(Math.max(0, index - 6), index)
  const after = text.slice(index + length, index + length + 4)
  // FSRS-6, SO3, macOS 14, v6, c1::answer: a digit glued to a Latin word.
  if (/[A-Za-z]$/.test(before) || /[A-Za-z][-_.]$/.test(before)) return true
  // 0.1, 12,5, 1.2.3: a decimal or a version, not a count.
  if (/\d[.,]$/.test(before)) return true
  if (/^[.,]\d/.test(after)) return true
  return false
}

/**
 * Digits that a translator would want as a placeholder: a quantity standing in
 * Arabic prose. Years in a citation, a numbered-list label, and digits next to
 * an operator or an identifier are all literal on purpose.
 */

/**
 * The ICU argument that contains offset `i`, as {type, part, parts}: which brace argument it is
 * inside, which comma-separated element of that argument, and how many elements there are.
 *
 * The containing argument is found by walking the braces up to `i` and keeping the ones still open,
 * so an argument that already closed cannot be mistaken for the one the offset is in - a digit in
 * prose sitting between two arguments is in neither of them.
 */
export function icuContextAt(text, i) {
  const stack = []
  for (let k = 0; k < i; k++) {
    if (text[k] === '{') stack.push(k)
    else if (text[k] === '}') stack.pop()
  }
  if (stack.length === 0) return null
  const open = stack[stack.length - 1]
  let depth = 0
  let close = -1
  for (let k = open; k < text.length; k++) {
    if (text[k] === '{') depth++
    else if (text[k] === '}') {
      depth--
      if (depth === 0) {
        close = k
        break
      }
    }
  }
  if (close === -1) return null
  // Top-level elements only: a nested {plural branch} is one element, not several.
  const parts = []
  let current = ''
  let nested = 0
  for (const ch of text.slice(open + 1, close)) {
    if (ch === '{') nested++
    else if (ch === '}') nested--
    if (ch === ',' && nested === 0) {
      parts.push(current)
      current = ''
    } else current += ch
  }
  parts.push(current)
  let acc = 0
  for (let p = 0; p < parts.length; p++) {
    const start = acc
    const end = acc + parts[p].length
    if (i - (open + 1) >= start && i - (open + 1) <= end) {
      return { type: (parts[1] ?? '').trim(), part: p, parts: parts.length }
    }
    acc = end + 1
  }
  return null
}

/**
 * True when offset `i` is in the style element of an ICU number, date, time, duration or percent
 * argument, as in `{seconds, number, 1}`. That element says how the value is formatted, so a digit
 * there is not a number written into the sentence and rewriting it would change the formatting.
 *
 * Only those types take a style element. `plural` and `select` take branches, whose prose is where a
 * hardcoded number is exactly the defect the rule exists for, so their digits are never skipped.
 */
export function insideIcuStyle(text, i) {
  const context = icuContextAt(text, i)
  if (!context) return false
  if (!/^(number|date|time|duration|percent|currency)$/.test(context.type)) return false
  return context.part >= 2
}

export function quantityDigits(ar) {
  const out = []
  for (const m of ar.matchAll(/\d+/g)) {
    const i = m.index ?? 0
    const len = m[0].length
    if (isIdentifierDigit(ar, i, len)) continue
    // {seconds, number, 1}: the third element of an ICU argument is its style, not a quantity. The
    // digit run sits inside a brace argument that already has two commas behind it, so it is the
    // fixed-fraction-digits setting the value is formatted with, never a number written into prose.
    if (insideIcuStyle(ar, i)) continue
    const before = ar.slice(0, i)
    const after = ar.slice(i + len)
    // "Windows 11", "HTTP 404", "Safari 17": a digit run that immediately follows a Latin-script
    // word is a product or version name, not a quantity. A digit run beside an Arabic noun, or one
    // that agrees with a count, is still a finding - this exempts the name, not the number.
    if (/[A-Za-z][A-Za-z0-9.+\-]*\s*$/.test(before)) continue
    // (1971), (d = 0.47): a citation or an aside, not a quantity.
    if (before.lastIndexOf('(') > before.lastIndexOf(')') && after.includes(')')) continue
    // "1. " opening a numbered list.
    // Also on a later line: a sample outline or list shown as input syntax.
    if (/^\s*\d+\.\s/m.test(ar)) continue
    // 404: the HTTP status code the page answers with, a name and not a count.
    if (m[0] === '404') continue
    // 3xx / 5xx: the status class the server answers with, a name and not a count. The digit
    // regex takes "3" out of "3xx", so the class is read from what follows the run as well as
    // from the run itself - the older test could never match, which left every 3xx a finding.
    if (/^[1-5]xx$/.test(m[0]) || /^[1-5]xx\b/.test(m[0] + after.slice(0, 2))) continue
    // "Butterfield & Metcalfe, 2008" and "Dörner (1996": a year in a citation.
    if (/^(?:1[5-9]|20)\d\d$/.test(m[0]) && /[(,،]\s*$/.test(before)) continue
    // "Type - or 1. then a space": an enumeration marker, not a quantity.
    if (after.startsWith('. ')) continue
    // NEXT_PUBLIC_BLOCKS_EDITOR=1, prop("Amount") * 2: code, not prose.
    if (/[=<>*/+%]/.test(before.slice(-10) + after.slice(0, 10))) continue
    // #4f46e5: a CSS colour literal, not a quantity, so it keeps its digits.
    if (/#[0-9a-fA-F]*$/.test(before) && /^[0-9a-fA-F]/.test(after + '0')) {
      const hex = /#[0-9a-fA-F]{3,8}\b/.exec(ar.slice(Math.max(0, i - 8), i + len + 8))
      if (hex !== null) continue
    }
    // {hour}:00 and the 1-4 key range: a format suffix and a shortcut hint.
    if (before.endsWith(':')) continue
    if (/\d-$/.test(before) || /^-\d/.test(after)) continue
    out.push(m[0])
  }
  return out
}

/** A formula shown as a formula: the same string in both locales, on purpose. */
export function isFormula(value) {
  if (ARABIC.test(value)) return false
  return /[=×^]/.test(value) && /[A-Za-z]/.test(value)
}

/** A path the reader types, and a field:value query example: syntax, not prose. */
export function isInputSyntax(value) {
  const text = value.trim()
  if (text === '') return false
  // /settings?tab=access - a route the reader opens.
  if (/^\/[^\s]*$/.test(text)) return true
  // tag:biology before:2026-03-01 - search tokens the reader types as they are.
  return text.split(/\s+/).every((token) => /^[A-Za-z_][\w.-]*:\S+$/.test(token))
}

/** A generated file name: Latin, a {placeholder} somewhere, and a file extension at the end. */
export function isFileName(text) {
  return /\{/.test(text) && /^[\w{}.+-]+\.(json|csv|txt|md|pdf|zip|ics)$/.test(text)
}

/** Findings for one key, before the baseline is applied. */
export function scanValue(key, en, ar) {
  const found = []
  if (typeof en !== 'string') return found
  // Keys ending `.en` hold a deliberately English string kept next to its `.ar` twin (the form
  // time estimates a respondent sees in the form's own language), so they are not Arabic prose.
  if (/\.en$/.test(key)) return found
  // An English string with no Arabic entry at all. The walk in collectFindings only ever visited
  // keys that already had an Arabic value, so a lane could ship English-only copy and this check
  // said nothing: this is the case the "no Arabic" finding exists to catch.
  if (typeof ar !== 'string') {
    found.push({ rule: 'untranslated', key, why: 'no Arabic entry for this key' })
    return found
  }

  // vault-archive-{date}.json - a file name the reader sees on disk, built from a placeholder and
  // an extension. Translating it would break the export, the same class as the path and the query
  // example isInputSyntax already exempts.
  if (!ARABIC.test(ar) && isFileName(ar)) return found

  if (!ARABIC.test(ar) && !isInputSyntax(ar) && !isFormula(ar)) {
    // Placeholders are not prose: {title} must not read as the English word "title".
    const bare = ar.replace(PLACEHOLDER_ANY, ' ')
    // Any letter here is from a script other than Arabic: the value has no Arabic letters, so a
    // French, Cyrillic, Greek, Han or Hebrew word is as untranslated as an English one. Digits and
    // punctuation are not letters, so a count or a placeholder-only value is not reported.
    const prose = (bare.match(OTHER_SCRIPT_WORD) ?? []).filter(
      (w) => !PROPER_NOUNS.has(w.toLowerCase()),
    )
    if (prose.length > 0) {
      found.push({ rule: 'untranslated', key, why: `no Arabic letters; carries "${prose[0]}"` })
    }
  }

  const arSlots = placeholdersOf(ar)
  const missing = placeholdersOf(en).filter((s) => !arSlots.includes(s))
  if (missing.length > 0) {
    found.push({
      rule: 'literal-digit',
      key,
      why: `placeholder-missing: en has {${missing[0]}}, ar does not`,
    })
    return found
  }

  const prose = quantityDigits(ar)
  if (prose.length > 0) {
    found.push({
      rule: 'literal-digit',
      key,
      why: `hardcoded-quantity: "${prose[0]}" written into the sentence`,
    })
  }
  return found
}

/** Every lane catalog with its two locale maps, read from the source modules. */
export async function loadLanes(dir = LANES) {
  // One row per lane, holding both locales. A lane is two files, `name.ts` and `name.ar.ts`, and each
  // exports only its own locale, so a row built from one file has one map empty and `scanValue` then
  // returns nothing for every key in it. That is what made this gate report the baseline's own length
  // and nothing else: it read 582 files, found 0 findings and could not fail.
  const byLane = new Map()
  // The aggregates (`ar-lanes.ts`, `en-lanes.ts`, ...) import every lane in the folder, and their
  // specifiers are extensionless (`./a11-calibration-panel.ar` for a file named
  // `a11-calibration-panel.ar.ts`): tsx resolves that, node and vitest do not, which is why this
  // gate's own test died on it. They carry no lane of their own - every row below comes from a
  // lane's own two files - so they are skipped rather than resolved.
  const AGGREGATES = new Set(['ar-lanes.ts', 'en-lanes.ts', 'files.ts', 'ar.ts', 'lane-loaders.ts'])
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.ts') || f === 'index.ts' || AGGREGATES.has(f)) continue
    const mod = await import(pathToFileURL(join(dir, f)).href)
    const base = f.replace(/\.ar\.ts$/, '.ts')
    const row = byLane.get(base) ?? {
      file: `packages/core/src/i18n/catalogs/lanes/${base}`,
      en: {},
      ar: {},
    }
    if (f.endsWith('.ar.ts')) row.ar = mod.ar ?? {}
    else row.en = mod.en ?? {}
    byLane.set(base, row)
  }
  // A base with only one locale is not a lane: `ar.ts` and `en-lanes.ts` are the merged catalogs,
  // `lane-loaders.ts` and `files.ts` are plumbing, and a lane always ships `name.ts` with
  // `name.ar.ts`. Those are dropped rather than reported as half-empty rows. The merged `ar.ts` is
  // still not scanned by this check - it has no English twin to compare against.
  return [...byLane.values()].filter(
    (row) => Object.keys(row.en).length > 0 && Object.keys(row.ar).length > 0,
  )
}

/** A side-by-side module's two locale maps, flattened to `key` and `key.subkey` for the rules. */
function flattenCopy(value, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(value ?? {})) {
    const key = prefix ? `${prefix}.${k}` : k
    if (typeof v === 'string') out[key] = v
    else if (v && typeof v === 'object') flattenCopy(v, key, out)
  }
  return out
}

/**
 * The side-by-side modules as rows of the same shape `loadLanes` returns, so `collectFindings`,
 * `comparedCount` and `unpairedKeys` treat them like any other pair. A module that does not export
 * the shape it is listed for is a failure, not a skip: a source that silently contributes nothing
 * would make this list a decoration.
 */
export async function loadSideBySide(sources = SIDE_BY_SIDE, base = root) {
  const rows = []
  for (const source of sources) {
    // A bare path still means the crash module, which is what this list held before it grew.
    const rel = typeof source === 'string' ? source : source.file
    const name = typeof source === 'string' ? 'CRASH_COPY' : source.export
    const mod = await import(pathToFileURL(join(base, rel)).href)
    const copy = mod[name]
    if (!copy?.en || !copy?.ar) {
      throw new Error(`${rel}: expected ${name} with en and ar maps, found none`)
    }
    rows.push({ file: rel, en: flattenCopy(copy.en), ar: flattenCopy(copy.ar) })
  }
  return rows
}

/** Every source this check compares: the lane pairs and the side-by-side modules. */
export async function loadSources() {
  return [...(await loadLanes()), ...(await loadSideBySide())]
}

/**
 * Keys an Arabic map holds that its lane's English map does not.
 *
 * A value with no English string beside it cannot be judged: the comparison needs both sides, and
 * `scanValue` returns nothing for a pair it cannot form. That is how this gate reported zero findings
 * for a day after ca08aed8a split the maps into separate modules, and a green line was the only thing
 * anyone saw. So the count is now part of the answer: a key without its English twin fails the check
 * instead of quietly leaving the comparison.
 */
export function unpairedKeys(lanes) {
  const out = []
  for (const lane of lanes ?? []) {
    for (const key of Object.keys(lane.ar ?? {})) {
      if (typeof (lane.en ?? {})[key] !== 'string') out.push(`${lane.file}:${key}`)
    }
  }
  return out.sort()
}

/** How many Arabic values this run could actually compare against an English string. */
export function comparedCount(lanes) {
  let n = 0
  for (const lane of lanes ?? []) {
    for (const key of Object.keys(lane.ar ?? {})) {
      if (typeof (lane.en ?? {})[key] === 'string') n += 1
    }
  }
  return n
}

/** All findings, keyed `file:key`, value is the reason. */
export async function collectFindings(lanes) {
  const rows = lanes ?? (await loadSources())
  const out = {}
  for (const lane of rows) {
    // The union of both maps: a key present in `en` with no Arabic value is a finding, and
    // walking `lane.ar` alone could never reach it.
    for (const key of new Set([...Object.keys(lane.en), ...Object.keys(lane.ar)])) {
      for (const f of scanValue(key, lane.en[key], lane.ar[key])) {
        out[`${lane.file}:${key}`] = f.why
      }
    }
  }
  return out
}

/** New findings, or ones whose reason changed: those are regressions. */
export function regressions(current, baseline) {
  return Object.entries(current)
    .filter(([id, why]) => baseline[id] !== why)
    .map(([id, why]) => ({ id, why, was: baseline[id] }))
}

/**
 * The whole check as a function, so a test can run it over a planted lane pair and read the exit
 * code the CLI would return. 0 when nothing is new or changed, 1 otherwise.
 */
export async function runCheck({ lanes, baseline, log = console.error } = {}) {
  const current = await collectFindings(lanes)
  const bad = regressions(current, baseline ?? {})
  for (const b of bad) {
    log(`arabic: ${b.id}`)
    log(`  ${b.why}${b.was ? ` (baselined as: ${b.was})` : ' (not in the baseline)'}`)
  }
  return bad.length === 0 ? 0 : 1
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const lanes = await loadSources()
  const current = await collectFindings(lanes)
  const ids = Object.keys(current)
  const unpaired = unpairedKeys(lanes)
  // Printed before any verdict, and printed even when the check fails: a run that compared nothing
  // and a run that compared 12,000 values must not look the same in a log.
  console.error(
    `arabic: compared ${comparedCount(lanes)} values across ${lanes.length} lanes, ${unpaired.length} of them without an English twin`,
  )
  if (unpaired.length > 0) {
    for (const id of unpaired.slice(0, 12)) {
      console.error(`arabic: ${id}`)
      console.error('  no English string beside this value, so nothing was compared')
    }
    if (unpaired.length > 12) console.error(`arabic: ... and ${unpaired.length - 12} more`)
    console.error(
      'Pair the value with its English twin in the same lane, or remove it. A value the check cannot compare is not a pass: with no other finding this run exits 2, the could-not-run code, and a real finding still exits 1.',
    )
    // No exit here, and that is the point. A value this run could not compare is a could-not-run, and
    // a could-not-run must never hide a measured finding: the findings are computed below and exit 1
    // if there are any, and only a run with none of them falls through to exit 2 (#7560, #7998,
    // docs/checks-without-install.md).
  }
  if (process.argv.includes('--update')) {
    // `--update` is the one command that rewrites the record, so it refuses the same blindness the
    // check refuses: a value it cannot compare must never be written down as if it had been measured.
    if (unpaired.length > 0) {
      console.error(
        `arabic: refusing --update, ${unpaired.length} Arabic value(s) have no English string to compare against (${unpaired[0]} ...)`,
      )
      process.exit(1)
    }
    const sorted = Object.fromEntries(
      Object.entries(current).sort(([a], [b]) => a.localeCompare(b)),
    )
    writeFileSync(BASELINE, JSON.stringify(sorted, null, 2) + '\n')
    const byRule = { untranslated: 0, 'literal-digit': 0 }
    for (const why of Object.values(sorted)) {
      if (why.startsWith('no Arabic')) byRule.untranslated += 1
      else byRule['literal-digit'] += 1
    }
    console.log(
      `arabic baseline written: ${ids.length} findings (${byRule.untranslated} untranslated, ${byRule['literal-digit']} literal-digit) from ${comparedCount(lanes)} compared values`,
    )
  } else {
    const baseline = requireBaseline(BASELINE, 'baseline')
    const lanes = await loadSources()
    const values = lanes.reduce((n, l) => n + Object.keys(l.ar).length, 0)
    if (values === 0) {
      console.error(
        'arabic: read 0 Arabic values from the lane catalogs, so nothing was measured - exit 2 is could-not-run, not a finding.',
      )
      process.exit(2)
    }
    if ((await runCheck({ lanes, baseline })) === 1) {
      console.error('Pass the number as a placeholder, or translate the value.')
      process.exit(1)
    }
    // Nothing was found, and some values could not be compared: that is a could-not-run, not a pass.
    if (unpaired.length > 0) process.exit(2)
    const stale = Object.keys(baseline).filter((id) => !(id in current)).length
    console.log(
      `arabic: ok (${comparedCount(lanes)} values compared, ${Object.keys(baseline).length} baselined findings, none new or changed, ${stale} baseline entries no longer found)`,
    )
  }
}

/**
 * A gate's baseline is its memory of what was already wrong. Absent, the gate would compare the
 * tree against nothing and report no findings - "nothing is wrong" and "I have no baseline" would
 * read the same, in the one situation where the baseline matters most. So an absent file is an
 * error naming the file, not an empty baseline. A present file that is empty still means "no debt".
 */
function requireBaseline(file, what) {
  if (!existsSync(file)) {
    console.error(
      `check-arabic-quality: no ${what} at ${file} - refusing to report "no findings" against nothing, which is a could-not-run (exit 2)`,
    )
    process.exit(2)
  }
  return JSON.parse(readFileSync(file, 'utf8'))
}
