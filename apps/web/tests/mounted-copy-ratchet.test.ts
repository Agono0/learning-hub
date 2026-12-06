/**
 * Mounted-copy ratchet: English copy in the files a page mounts.
 *
 * `online-hub-copy.test.ts` reads `app/online/page.tsx` for English text nodes. The page held none,
 * and the Community Library tab still rendered in English in an Arabic page, because the copy lived
 * in `LibraryPanels.tsx`, which the page mounts. A check that reads the page and not what it mounts
 * says "clean" about a screen that is not.
 *
 * This reads each listed page and every component it imports directly (`./` and `@/` imports that
 * resolve to a .tsx file), and looks for English copy in the places a person ends up reading it:
 *
 *   text      a JSX text node starting with a capital letter
 *   attr      a label, placeholder, title, aria-label, alt, description, hint, message, error,
 *             notice or reason attribute given a string literal
 *   setter    a `setX('Some words')` or `setX({ text: 'Some words' })` call (English held in state
 *             shows up later as a toast, callout or announcement), words with a space only
 *
 * What it cannot see: a literal in a module-level constant, a function return or a template string
 * (`LICENSE_PLAIN` in LibraryPanels was one), and components imported through another component.
 * It is a source scan, not a render. Pass means "none of these three shapes", not "translated".
 *
 * It is a ratchet. The current findings are recorded in `scripts/mounted-copy-baseline.json` and
 * are existing debt, not a clean bill: a new finding fails and names the file and the literal, and
 * a baseline entry that stops being a finding fails too, so a fixed literal has to leave the file.
 * To add a page, add it to PAGES and record what it already has.
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))
const WEB = pathResolve(here, '..')
const REPO = pathResolve(WEB, '../..')

/** Pages under watch, relative to apps/web. Keep it to pages whose baseline is reviewable. */
const PAGES = ['app/online/page.tsx', 'app/settings/page.tsx']

const ATTRS = 'label|placeholder|title|aria-label|alt|description|hint|message|error|notice|reason'

export interface CopyFinding {
  kind: 'text' | 'attr' | 'setter'
  literal: string
}

/** The source with comments blanked, so prose in a comment is not read as copy. */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
}

export function findCopy(source: string): CopyFinding[] {
  const text = stripComments(source)
  const found: CopyFinding[] = []
  const add = (kind: CopyFinding['kind'], raw: string) => {
    const literal = raw.replace(/\s+/g, ' ').trim()
    if (/[A-Za-z]{3,}/.test(literal)) found.push({ kind, literal })
  }
  for (const m of text.matchAll(/(?<![=-])>\s*([A-Z][^<>{}=;()]*?)\s*</g)) add('text', m[1]!)
  for (const m of text.matchAll(new RegExp(`\\b(?:${ATTRS})="([^"]+)"`, 'g'))) add('attr', m[1]!)
  for (const m of text.matchAll(
    /\bset[A-Z]\w*\(\s*(?:\{[^{}]*?\b(?:text|message|error|notice)\s*:\s*)?'([^']{3,})'/g,
  )) {
    if (/\s/.test(m[1]!)) add('setter', m[1]!)
  }
  return found
}

function resolveImport(from: string, spec: string): string | null {
  let base: string
  if (spec.startsWith('@/')) base = join(WEB, 'src', spec.slice(2))
  else if (spec.startsWith('.')) base = pathResolve(dirname(from), spec)
  else return null
  for (const candidate of [`${base}.tsx`, join(base, 'index.tsx')]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
  }
  return null
}

function mountedFiles(page: string): string[] {
  const abs = join(WEB, page)
  const files = new Set([abs])
  const source = readFileSync(abs, 'utf8')
  for (const m of source.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
    const resolved = resolveImport(abs, m[1]!)
    if (resolved) files.add(resolved)
  }
  return [...files]
}

/** `file` -> sorted unique "kind: literal" lines, for every watched page. */
function currentFindings(): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const page of PAGES) {
    for (const file of mountedFiles(page)) {
      const rel = file.slice(WEB.length + 1)
      const lines = new Set(
        findCopy(readFileSync(file, 'utf8')).map((f) => `${f.kind}: ${f.literal}`),
      )
      if (lines.size > 0) out[rel] = [...(out[rel] ?? []), ...lines]
    }
  }
  for (const k of Object.keys(out)) out[k] = [...new Set(out[k])].sort()
  return out
}

const baseline: { entries: Record<string, string[]> } = JSON.parse(
  readFileSync(join(REPO, 'scripts/mounted-copy-baseline.json'), 'utf8'),
)
const findings = currentFindings()

describe('mounted copy ratchet', () => {
  it('has no English copy in a mounted file that is not already in the baseline', () => {
    const fresh: string[] = []
    for (const [file, lines] of Object.entries(findings)) {
      const known = new Set(baseline.entries[file] ?? [])
      for (const line of lines) if (!known.has(line)) fresh.push(`${file} -> ${line}`)
    }
    // Name the file and the literal: the next lane should not have to hunt.
    expect(fresh, 'English copy a page mounts, outside the translator').toEqual([])
  })

  it('keeps no baseline entry that is no longer a finding', () => {
    const stale: string[] = []
    for (const [file, lines] of Object.entries(baseline.entries)) {
      const now = new Set(findings[file] ?? [])
      for (const line of lines) if (!now.has(line)) stale.push(`${file} -> ${line}`)
    }
    expect(stale, 'fixed or changed: remove it from scripts/mounted-copy-baseline.json').toEqual([])
  })

  it('catches the three shapes in a component the page mounts', () => {
    const sample = [
      'export function Zorp() {',
      "  const [n, setN] = useState('')",
      "  const go = () => setN({ tone: 'danger', text: 'Zorp the flange first' })",
      '  return (',
      '    <section aria-label="Flange gauge">',
      '      <h3>Flange gauge panel</h3>',
      '      {n}',
      '    </section>',
      '  )',
      '}',
    ].join('\n')
    expect(findCopy(sample)).toEqual([
      { kind: 'text', literal: 'Flange gauge panel' },
      { kind: 'attr', literal: 'Flange gauge' },
      { kind: 'setter', literal: 'Zorp the flange first' },
    ])
  })

  it('does not read a comment or an identifier-only state value as copy', () => {
    const sample = ['// Zorp the flange first', "setTab('rooms')", '<p>{t(k)}</p>'].join('\n')
    expect(findCopy(sample)).toEqual([])
  })
})
