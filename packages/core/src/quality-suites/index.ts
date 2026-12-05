/**
 * Accessibility and localisation checks that need no browser
 * (spec 22/06 REL-701, 702, 703, 704, 705, 706, 708).
 *
 * Pure checks over plain data: nodes a page render produced, colour pairs, two
 * message catalogs, fixture strings and the records kept in the repository.
 */

/* ---------------------------------------------------------------- REL-701 */

export type A11yRule =
  'img-alt' | 'form-label' | 'button-name' | 'heading-order' | 'tabindex-positive'

/** The rule list is fixed; adding a rule is a change to this list with its own test. */
export const A11Y_RULES: readonly A11yRule[] = [
  'img-alt',
  'form-label',
  'button-name',
  'heading-order',
  'tabindex-positive',
]

export const A11Y_EXCEPTION_CAP = 5

export interface PageNode {
  readonly selector: string
  readonly tag: string
  readonly alt?: string | null
  readonly label?: string | null
  readonly name?: string | null
  readonly tabindex?: number | null
  readonly decorative?: boolean
}

export interface A11yViolation {
  readonly rule: A11yRule
  readonly selector: string
}

export interface A11yException {
  readonly rule: A11yRule
  readonly selector: string
  readonly reason: string
  readonly date: string
}

export function checkPage(nodes: readonly PageNode[]): A11yViolation[] {
  const out: A11yViolation[] = []
  let lastHeading = 0
  for (const node of nodes) {
    const tag = node.tag.toLowerCase()
    if (tag === 'img' && !node.decorative && (node.alt === undefined || node.alt === null)) {
      out.push({ rule: 'img-alt', selector: node.selector })
    }
    if (['input', 'select', 'textarea'].includes(tag) && !node.label?.trim()) {
      out.push({ rule: 'form-label', selector: node.selector })
    }
    if (tag === 'button' && !node.name?.trim())
      out.push({ rule: 'button-name', selector: node.selector })
    const heading = /^h([1-6])$/.exec(tag)
    if (heading) {
      const level = Number(heading[1])
      if (lastHeading !== 0 && level > lastHeading + 1)
        out.push({ rule: 'heading-order', selector: node.selector })
      lastHeading = level
    }
    if (typeof node.tabindex === 'number' && node.tabindex > 0) {
      out.push({ rule: 'tabindex-positive', selector: node.selector })
    }
  }
  return out
}

export interface A11yRunReport {
  readonly pagesChecked: number
  readonly violations: readonly A11yViolation[]
  readonly problems: readonly string[]
}

/** A run that checked nothing is visible; exceptions are capped and need a reason and date. */
export function runA11y(
  pages: readonly { readonly name: string; readonly nodes: readonly PageNode[] }[],
  exceptions: readonly A11yException[] = [],
): A11yRunReport {
  const problems: string[] = []
  if (pages.length === 0) problems.push('No pages were checked.')
  if (exceptions.length > A11Y_EXCEPTION_CAP)
    problems.push(`More than ${A11Y_EXCEPTION_CAP} known exceptions.`)
  for (const e of exceptions)
    if (!e.reason.trim() || !e.date)
      problems.push(`Exception ${e.rule} ${e.selector} needs a reason and a date.`)
  const allowed = new Set(exceptions.map((e) => `${e.rule}|${e.selector}`))
  const violations = pages
    .flatMap((p) => checkPage(p.nodes))
    .filter((v) => !allowed.has(`${v.rule}|${v.selector}`))
  return { pagesChecked: pages.length, violations, problems }
}

/* ---------------------------------------------------------------- REL-702 / 706 / 703 */

export const KEYBOARD_FLOWS = [
  'sign-in',
  'open-course',
  'start-session',
  'answer-card',
  'end-session',
  'open-planner',
  'move-block',
  'export-plan',
] as const

export const SCREEN_READER_SCREENS = [
  'dashboard',
  'planner',
  'session',
  'course-page',
  'notification-settings',
  'account-deletion',
] as const

export const RTL_SCREENS = [...SCREEN_READER_SCREENS, 'room', 'exam-day'] as const

export function uncovered(required: readonly string[], covered: readonly string[]): string[] {
  const have = new Set(covered)
  return required.filter((name) => !have.has(name))
}

export interface ScreenReaderRecord {
  readonly screen: string
  readonly locale: 'en' | 'ar'
  readonly status: 'pass' | 'fail' | 'not-checked'
  readonly reader?: string
  readonly platform?: string
  readonly date?: string
  readonly issue?: string
}

export function reviewScreenReaderRecords(records: readonly ScreenReaderRecord[]): string[] {
  const problems: string[] = []
  for (const r of records) {
    const id = `${r.screen} (${r.locale})`
    if (r.status !== 'not-checked' && (!r.reader || !r.platform || !r.date))
      problems.push(`${id}: record the reader, platform and date.`)
    if (r.status === 'fail' && !r.issue) problems.push(`${id}: a failing screen links an item.`)
  }
  for (const screen of SCREEN_READER_SCREENS) {
    if (!records.some((r) => r.screen === screen && r.locale === 'ar'))
      problems.push(`${screen}: the Arabic pass is recorded separately.`)
  }
  return problems
}

/* ---------------------------------------------------------------- REL-704 */

/** Target for normal text; one constant, so raising it is a visible change. */
export const CONTRAST_TARGET = 4.5

function channel(value: number): number {
  const c = value / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

function luminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!m) throw new Error(`Not a six digit hex colour: ${hex}`)
  const n = Number.parseInt(m[1], 16)
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  )
}

export function contrastRatio(foreground: string, background: string): number {
  const a = luminance(foreground)
  const b = luminance(background)
  const [hi, lo] = a >= b ? [a, b] : [b, a]
  return (hi + 0.05) / (lo + 0.05)
}

export interface ColourPair {
  readonly name: string
  readonly foreground: string
  readonly background: string
}

/** Failing pairs with both colours and the computed ratio. */
export function failingPairs(pairs: readonly ColourPair[], target = CONTRAST_TARGET): string[] {
  return pairs
    .map((p) => ({ p, ratio: contrastRatio(p.foreground, p.background) }))
    .filter(({ ratio }) => ratio < target)
    .map(
      ({ p, ratio }) =>
        `${p.name}: ${p.foreground} on ${p.background} is ${ratio.toFixed(2)}:1, target ${target}:1`,
    )
}

/** A theme value with no pair is a failure, so a colour cannot be added without a result. */
export function colourWithoutPair(
  themeValues: readonly string[],
  pairs: readonly ColourPair[],
): string[] {
  const used = new Set(
    pairs.flatMap((p) => [p.foreground.toLowerCase(), p.background.toLowerCase()]),
  )
  return themeValues.filter((v) => !used.has(v.toLowerCase()))
}

/* ---------------------------------------------------------------- REL-705 */

export type Catalog = Readonly<Record<string, string>>

/**
 * The argument names a message takes from its caller.
 *
 * A top-level `{name}` and a top-level `{name, plural|select, ...}` both count. So does a `{name}`
 * written inside a plural or select branch: `{count, plural, one {# part} other {# parts}}` takes
 * only `count`, but `{count, plural, one {{size} in total} other {...}}` takes `count` and `size`,
 * and the caller has to pass both. Branch bodies are text otherwise: the `nothing` in
 * `=0 {nothing}` is a word, not an argument, so only brace groups that start with an identifier and
 * a `,` or `}` are read, and a branch body is only searched inside a plural/select construct.
 *
 * Reading every brace group as an argument reported `nothing` and `# part` as arguments; reading only
 * top-level ones reported a false mismatch whenever a translation wrapped the whole sentence in a
 * plural that the source wrote as a flat string.
 */
function placeholders(text: string): string[] {
  const names = new Set<string>()
  collectPlaceholders(text, names)
  return [...names].sort()
}

/** Index of the `}` that closes the `{` at `start`, or the end of the text when it is unbalanced. */
function closingBrace(text: string, start: number): number {
  let depth = 0
  for (let i = start; i < text.length; i++) {
    if (text[i] === '{') depth++
    else if (text[i] === '}') {
      depth--
      if (depth === 0) return i
    }
  }
  return text.length
}

/** The `selector {body}` bodies of a `plural`/`select` construct, as source text. */
function branchBodies(inner: string): string[] {
  const bodies: string[] = []
  let i = inner.indexOf(',')
  if (i < 0) return bodies
  i++
  while (i < inner.length) {
    while (i < inner.length && /\s/.test(inner[i]!)) i++
    if (i >= inner.length) break
    while (i < inner.length && !/[\s{]/.test(inner[i]!)) i++
    while (i < inner.length && /\s/.test(inner[i]!)) i++
    if (inner[i] !== '{') break
    const end = closingBrace(inner, i)
    bodies.push(inner.slice(i + 1, end))
    i = end + 1
  }
  return bodies
}

function collectPlaceholders(text: string, names: Set<string>): void {
  let i = 0
  while (i < text.length) {
    if (text[i] !== '{') {
      i++
      continue
    }
    const m = /^\{([a-zA-Z0-9_]+)\s*([,}])/.exec(text.slice(i))
    if (!m) {
      i++
      continue
    }
    names.add(m[1]!)
    const end = closingBrace(text, i)
    if (m[2] === ',') {
      const inner = text.slice(i + m[0].length, end)
      const type = /^\s*([a-zA-Z]+)/.exec(inner)?.[1] ?? ''
      if (type === 'plural' || type === 'select' || type === 'selectordinal') {
        for (const body of branchBodies(inner)) collectPlaceholders(body, names)
      }
    }
    i = end + 1
  }
}

export interface CoverageReport {
  readonly language: string
  readonly total: number
  readonly translated: number
  readonly percent: number
  readonly missing: readonly string[]
  readonly orphans: readonly string[]
  readonly placeholderMismatches: readonly string[]
}

export function coverageReport(
  language: string,
  source: Catalog,
  translation: Catalog,
): CoverageReport {
  const keys = Object.keys(source)
  const missing = keys.filter((k) => !(k in translation) || translation[k].trim() === '')
  const orphans = Object.keys(translation).filter((k) => !(k in source))
  const placeholderMismatches = keys.filter(
    (k) =>
      k in translation && placeholders(source[k]).join() !== placeholders(translation[k]).join(),
  )
  const translated = keys.length - missing.length
  return {
    language,
    total: keys.length,
    translated,
    percent: keys.length === 0 ? 100 : Math.round((translated / keys.length) * 1000) / 10,
    missing,
    orphans,
    placeholderMismatches,
  }
}

export function coverageProblems(report: CoverageReport, statedPercent: number | null): string[] {
  const out: string[] = []
  for (const key of report.missing) out.push(`${report.language}: missing ${key}`)
  for (const key of report.orphans) out.push(`${report.language}: orphan ${key}`)
  for (const key of report.placeholderMismatches)
    out.push(`${report.language}: placeholders differ in ${key}`)
  if (report.percent < 100 && statedPercent === null)
    out.push(`${report.language}: below 100% and coverage is not stated.`)
  if (statedPercent !== null && statedPercent !== report.percent) {
    out.push(`${report.language}: stated ${statedPercent}% but computed ${report.percent}%`)
  }
  return out
}

/* ---------------------------------------------------------------- REL-708 */

export const FIXTURE_KINDS = [
  'arabic-only-title',
  'arabic-title-latin-word',
  'name-latin-initial',
  'number-in-arabic',
  'url-in-arabic',
  'arabic-question-latin-answer',
  'latin-question-arabic-answer',
] as const
export type FixtureKind = (typeof FIXTURE_KINDS)[number]

/** Invented strings. No real person's name or contact detail. */
export const ARABIC_FIXTURES: Readonly<Record<FixtureKind, string>> = {
  'arabic-only-title': 'مقدمة في علم الأحياء الخلوي',
  'arabic-title-latin-word': 'دورة Python للمبتدئين',
  'name-latin-initial': 'سامي ك. الحداد',
  'number-in-arabic': 'راجع 25 بطاقة قبل الساعة 9',
  'url-in-arabic': 'المصدر: https://example.test/lesson/4 للمراجعة',
  'arabic-question-latin-answer': 'ما اسم عضية إنتاج الطاقة؟ ||| Mitochondria',
  'latin-question-arabic-answer': 'What is the capital of Egypt? ||| القاهرة',
}

const ARABIC = /[\u0600-\u06FF]/

export function reviewFixtures(fixtures: Readonly<Record<string, string>>): string[] {
  const out: string[] = []
  for (const kind of FIXTURE_KINDS) {
    const value = fixtures[kind]
    if (!value || !value.trim()) out.push(`${kind}: missing or empty.`)
    else if (!ARABIC.test(value)) out.push(`${kind}: contains no Arabic.`)
  }
  if (!/[A-Za-z]/.test(fixtures['arabic-title-latin-word'] ?? ''))
    out.push('arabic-title-latin-word: needs a Latin word.')
  if (!/\d/.test(fixtures['number-in-arabic'] ?? '')) out.push('number-in-arabic: needs a number.')
  if (!/https?:\/\//.test(fixtures['url-in-arabic'] ?? '')) out.push('url-in-arabic: needs a URL.')
  return out
}
