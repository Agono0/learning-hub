import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * Design-law gate (docs/ui-design-signature.md §3.4-3.6, §2 law 4/8;
 * ui-ux-next-plan.md Phase 1 acceptance 2-4 + Phase 2 acceptance 3).
 *
 * These greps encode the bans that are mechanically checkable:
 * 1. No ghost vocabulary — shadcn-style tokens that resolve to nothing in this
 *    Tailwind v4 @theme (bg-card, text-primary, text-muted-foreground, …).
 * 2. No red-* utilities — danger is rose, backed by --danger-* tokens.
 * 3. No dead animation classes — every animate-* class must exist in
 *    globals.css or the Tailwind core.
 * 4. No window.alert / window.confirm — calm error/confirm surfaces only.
 *
 * Each matcher is a named function so the last case can plant text against it. A gate is only
 * worth its red when it still fires on a real violation, and a gate that reports correct code
 * gets switched off instead of fixed.
 *
 * Writing the next test (rule, not preference): no test may assert that its subject is the last,
 * newest or current one — "538 is the final migration", "this is the newest key", "the current
 * default". Those assertions go red on every future addition, so the next person updates the
 * number without reading why it was there, and the test stops meaning anything. Pin the thing
 * itself: the id, the value, the behaviour.
 */

const here = dirname(fileURLToPath(import.meta.url))
const WEB = resolve(here, '..')

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) walk(p, out)
    else if (/\.tsx$/.test(name)) out.push(p)
  }
  return out
}

const files = walk(join(WEB, 'app')).concat(walk(join(WEB, 'src')))
const sourceOf = new Map(files.map((f) => [f, readFileSync(f, 'utf8')]))

const rel = (f: string) => f.slice(WEB.length + 1)

/** Comments are prose about the law, not the law's subject. */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}

/**
 * The same comments, blanked instead of removed: a comment becomes spaces and its newlines stay, so
 * every line after it keeps its number. A law that reports a position has to read this, not
 * `stripComments`, or its line is as many rows too high as there are comment lines above the call.
 */
function blankComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '))
    .replace(
      /^([ \t]*)\/\/.*$/gm,
      (comment, indent: string) => indent + ' '.repeat(comment.length - indent.length),
    )
}

// --- animation law (§3.5) -------------------------------------------------------------------

/** Classes written as intent that were never defined anywhere. */
const DEAD_ANIMATION = /animate-in|animate-fadeIn|zoom-in-\d+|fade-in-\d+|slide-in-from-[\w-]+/

/** Utilities that DO exist and are allowed: Tailwind core plus this app's @theme keyframes. */
const ANIMATION_ALLOWED = new Set([
  // Tailwind core: `animation: none`, the partner of every animate-* under motion-reduce.
  'animate-none',
  'animate-spin',
  'animate-ping',
  'animate-pulse',
  'animate-bounce',
  'animate-glow-pulse',
  'animate-fade-in',
  'animate-fade-in-fast',
  'animate-fade-in-up',
  'animate-scale-in',
])

/** Every animation class on a line that the app cannot resolve, dead or invented. */
function unknownAnimations(line: string): string[] {
  const dead = line.match(DEAD_ANIMATION)
  if (dead) return [dead[0]]
  return [...line.matchAll(/\b(animate-[\w-]+)/g)]
    .map((m) => m[1]!)
    .filter((name) => !ANIMATION_ALLOWED.has(name))
}

// --- calm surfaces (§2 law 4) ---------------------------------------------------------------

/**
 * True when the paren at `open` closes a method signature rather than a call: a signature is
 * followed by its return type (`confirm(jobId: string): Promise<void>`), a call is followed by
 * whatever the expression needs. The law bans calling the browser dialog, not naming a method
 * after it.
 */
function isSignature(line: string, open: number): boolean {
  let depth = 0
  for (let i = open; i < line.length; i++) {
    const c = line[i]
    if (c === '(') depth++
    else if (c === ')') {
      depth--
      if (depth === 0)
        return line
          .slice(i + 1)
          .trimStart()
          .startsWith(':')
    }
  }
  return false
}

/** alert( / confirm( calls on a line, ignoring member names, other identifiers and signatures. */
function alertConfirmOffenders(line: string): string[] {
  const hits: string[] = []
  for (const m of stripComments(line).matchAll(/(^|[^.\w])(window\.)?(alert|confirm)\s*\(/g)) {
    if (isSignature(line, m.index! + m[0].length - 1)) continue
    hits.push(m[0])
  }
  return hits
}

/**
 * Every alert/confirm call in these sources, with the line it is actually on and the text as
 * written. The report is a line number, so it comes from the raw source; the matcher runs on the
 * comment-blanked copy of the same line, which keeps every line where it was.
 */
function alertConfirmHits(sources: Map<string, string>): { where: string; text: string }[] {
  const found: { where: string; text: string }[] = []
  for (const [file, raw] of sources) {
    const blanked = blankComments(raw).split('\n')
    raw.split('\n').forEach((line, i) => {
      if (alertConfirmOffenders(blanked[i] ?? '').length > 0) {
        found.push({ where: `${file.startsWith(WEB) ? rel(file) : file}:${i + 1}`, text: line })
      }
    })
  }
  return found
}

/**
 * Accepted entries for the alert/confirm law. This is not a narrowed law: the call site is named,
 * dated, given a reason and given the condition that removes it, and the gate fails if an entry
 * stops matching anything, so an exemption cannot rot into a silent hole.
 */
// Empty on purpose, and it should stay that way. src/ui/ConfirmDialog.tsx is the app's one
// confirmation surface now, and a new window.confirm() should fail this gate rather than earn a
// row here. The debt it replaced is still real and is not what this list tracks: of the 19 files
// that hand-roll their own aria-modal dialog, three (SiteBlockList, the inbox discard flow,
// DeletePageDialog) have moved onto ConfirmDialog and sixteen still carry their own copy.
const CONFIRM_EXEMPTIONS: {
  file: string
  call: string
  since: string
  reason: string
  removeWhen: string
}[] = []

// --- ghost vocabulary (§3.4) ----------------------------------------------------------------

/** shadcn's names for a palette this app does not have. Matched, then resolved against the theme. */
const BANNED_GHOST =
  /\b(?:[\w-]+:)*(?:bg|text|border|ring|divide|fill|stroke)-(?:card|popover|background|muted|accent|destructive|ring)(?:-\w+)?(?:\/\d+)?(?=[\s"'`)}])|\b(?:[\w-]+:)*(?:text|fill|stroke)-(?:primary|foreground|muted-foreground|accent-foreground)(?:\/\d+)?(?=[\s"'`)}])|\b(?:[\w-]+:)*(?:bg|border|ring)-(?:primary|secondary)(?:\/\d+)?(?=[\s"'`)}])/g

/** The colour name a utility names: `hover:text-primary` -> `primary`, `bg-card/50` -> `card`. */
function ghostColourName(utility: string): string {
  const base = utility.slice(utility.lastIndexOf(':') + 1)
  return base.replace(/^(?:bg|text|border|ring|divide|fill|stroke)-/, '').replace(/\/\d+$/, '')
}

/**
 * The colour names this app's CSS and Tailwind's theme define, as `--color-<name>`.
 *
 * Derived rather than listed: a hand-kept list of "names that exist" goes stale the day a token is
 * renamed, and the ghost list then reports working code with no way to tell it apart from a real
 * hole. The token law below reads the same two sources for the same reason.
 */
function themeColourNames(): Set<string> {
  return new Set(
    [...definedCustomProperties()]
      .filter((name) => name.startsWith('--color-'))
      .map((name) => name.slice('--color-'.length)),
  )
}

/** Banned utilities on a line that nothing in the theme defines. */
function ghostUtilities(line: string, colourNames: Set<string>): string[] {
  const out: string[] = []
  for (const match of line.matchAll(BANNED_GHOST)) {
    const utility = match[0]
    if (!colourNames.has(ghostColourName(utility))) out.push(utility)
  }
  return out
}

describe('design laws (ui-design-signature §3.4-3.6)', () => {
  it('has source files to scan', () => {
    expect(files.length).toBeGreaterThan(50)
  })

  it('renders zero ghost utility classes (§3.4 banned vocabulary)', () => {
    // The shadcn-style names that resolve to nothing in this @theme, so the generated utilities
    // paint nothing (they were silently invisible). The vocabulary is the list of names to check,
    // not a verdict: a name on it that this app does define is not a ghost. `border-secondary` is
    // the case that proved it - `app/globals.css:77` defines `--color-secondary:
    // var(--text-secondary)`, so the two settings panels that use it draw a real border and the law
    // was reporting correct code. A name nothing defines still fails.
    const colourNames = themeColourNames()
    const offenders: string[] = []
    for (const [file, src] of sourceOf) {
      src.split('\n').forEach((line, i) => {
        for (const utility of ghostUtilities(line, colourNames)) {
          offenders.push(`${rel(file)}:${i + 1}: ${utility} in ${line.trim().slice(0, 140)}`)
        }
      })
    }
    expect(offenders, `ghost classes found:\n${offenders.join('\n')}`).toEqual([])
  })

  it('the ghost law fires on a name nothing defines and passes one the theme carries', () => {
    // Both directions, because a law that stops firing is not fixed and a law that fires on code
    // that works gets switched off instead of read.
    const theme = new Set(['secondary'])
    expect(ghostUtilities('className="border border-secondary p-4"', theme)).toEqual([])
    expect(ghostUtilities('className="text-primary"', theme)).toEqual(['text-primary'])
    expect(ghostUtilities('className="hover:bg-card focus:text-muted-foreground"', theme)).toEqual([
      'hover:bg-card',
      'focus:text-muted-foreground',
    ])
  })

  it('uses rose, never red, for danger (§3.2 one hue per meaning)', () => {
    const red =
      /\b(?:[\w-]+:)*(?:bg|text|border|ring|from|to|via|divide|fill|stroke)-red-\d+(?:\/\d+)?(?=[\s"'`)}])/
    const offenders: string[] = []
    for (const [file, src] of sourceOf) {
      const lines = src.split('\n')
      lines.forEach((line, i) => {
        if (red.test(line)) offenders.push(`${rel(file)}:${i + 1}: ${line.trim().slice(0, 140)}`)
      })
    }
    expect(offenders, `red-* classes found:\n${offenders.join('\n')}`).toEqual([])
  })

  it('does not spread rose past the sites that already use it (§3.2: rose means danger)', () => {
    // Rose is the danger hue, so a rose class on a selected state, a link or a primary action says
    // the opposite of what the control does (the /practice "Make it count" link was red). A
    // mechanical test cannot tell a danger site from a misuse, and cannot tell the one allowed
    // exception (a rose live/recording dot or ring, ui-design-signature.md 3.2) from a rose fill, so
    // it does NOT enforce 'rose only for danger or a recording marker'; it is a ratchet: each file may
    // not use rose more often than the baseline records. A new rose use fails here; if it really is
    // danger (an error, a wrong answer, a destructive confirm), prefer the --danger-* tokens
    // (text-danger-text, bg-danger-soft); if the utility is right, raise that file's count in
    // tests/design-laws-rose-baseline.json in the same change, and say why in the PR. A row whose
    // count has dropped is pruned in the same change: the row is a ceiling, and a ceiling above the
    // tree is allowance, not a record.
    const rose =
      /\b(?:[\w-]+:)*(?:bg|text|border|ring|from|to|via|divide|fill|stroke|accent|shadow|outline)-rose-\d+/g
    const counts: Record<string, number> = {}
    for (const [file, src] of sourceOf) {
      const n = (stripComments(src).match(rose) ?? []).length
      if (n > 0) counts[rel(file)] = n
    }
    const baseline = JSON.parse(
      readFileSync(join(WEB, 'tests/design-laws-rose-baseline.json'), 'utf8'),
    ) as Record<string, number>
    const grew = Object.entries(counts)
      .filter(([f, n]) => n > (baseline[f] ?? 0))
      .map(([f, n]) => `${f}: ${n} rose classes, baseline ${baseline[f] ?? 0}`)
    expect(grew, `rose used beyond the baseline:\n${grew.join('\n')}`).toEqual([])
    // The other half of a ratchet, and the half this law was missing: a row above the tree is
    // allowance a new rose class can spend without this test noticing. The dark-token law below
    // already works this way; 13 rows had drifted (33 occurrences of allowance) before it was added.
    const stale = Object.keys(baseline)
      .filter((f) => (counts[f] ?? 0) < baseline[f]!)
      .map((f) => `${f}: baseline ${baseline[f]}, now ${counts[f] ?? 0} - prune the row`)
    expect(stale, `rose baseline rows that no longer match:\n${stale.join('\n')}`).toEqual([])
  })

  it('never uses dead or undefined animation classes (§3.5)', () => {
    const offenders: string[] = []
    for (const [file, src] of sourceOf) {
      src.split('\n').forEach((line, i) => {
        for (const name of unknownAnimations(line)) {
          offenders.push(`${rel(file)}:${i + 1}: unknown ${name}`)
        }
      })
    }
    expect(offenders, `animation-law violations:\n${offenders.join('\n')}`).toEqual([])
  })

  it('never calls window.alert or window.confirm (§2 law 4 — calm surfaces only)', () => {
    const found = alertConfirmHits(sourceOf)
    const used = new Set<number>()
    const offenders = found
      .filter((hit) => {
        const idx = CONFIRM_EXEMPTIONS.findIndex(
          (e) => e.file === hit.where.split(':')[0] && hit.text.includes(e.call),
        )
        if (idx === -1) return true
        used.add(idx)
        return false
      })
      .map((hit) => `${hit.where}: ${hit.text.trim().slice(0, 140)}`)
    expect(offenders, `alert/confirm calls found:\n${offenders.join('\n')}`).toEqual([])

    // An exemption that no longer matches anything is a hole nobody is watching.
    const stale = CONFIRM_EXEMPTIONS.filter((_, i) => !used.has(i)).map((e) => e.file)
    expect(
      stale,
      `exemptions that no longer match a call (delete them):\n${stale.join('\n')}`,
    ).toEqual([])
  })

  it('the gate itself still catches a real call and not a signature', () => {
    // A gate that stops firing is not fixed. These plants exercise the gate's own matchers over
    // text, so they hold whether or not a live file breaks the law on the day they run.
    expect(alertConfirmOffenders("window.confirm('Delete?')")).toHaveLength(1)
    expect(alertConfirmOffenders("if (!confirm('Delete?')) return")).toHaveLength(1)
    expect(alertConfirmOffenders("alert('Saved')")).toHaveLength(1)
    expect(alertConfirmOffenders('confirm(jobId, fingerprint, choice)')).toHaveLength(1)
    expect(alertConfirmOffenders('window.alert(message)')).toHaveLength(1)
    // names, not calls: a panel's confirm(jobId, fingerprint, choice) is a method
    expect(
      alertConfirmOffenders('  confirm(jobId: string, fingerprint: string, choice: Choice): void'),
    ).toEqual([])
    expect(alertConfirmOffenders('  alert(message: string): void')).toEqual([])
    expect(alertConfirmOffenders('const ok = await apiConfirm(id)')).toEqual([])
    expect(alertConfirmOffenders('// window.confirm is banned')).toEqual([])

    // And the animation allow-list: the utilities it got wrong must pass, an invented class
    // and a dead one must still be reported.
    expect(unknownAnimations('motion-reduce:animate-none')).toEqual([])
    expect(unknownAnimations('animate-spin')).toEqual([])
    expect(unknownAnimations('animate-wiggle')).toEqual(['animate-wiggle'])
    expect(unknownAnimations('animate-in fade-in-0')).toEqual(['animate-in'])
  })

  it('reports the line the call is on, not the line a comment-stripped copy leaves it at', () => {
    // The number in the report is what a person opens the file to find. This plant has five comment
    // lines above the call, which is the shape that used to shift it: the law named
    // TabsBlock.tsx:139 for a call at :147.
    const planted = new Map([
      [
        'src/planted.tsx',
        [
          '/**',
          ' * Three comment lines',
          ' * above the call.',
          ' */',
          '// and one line comment',
          "if (!window.confirm('Delete?')) return",
        ].join('\n'),
      ],
    ])
    const hits = alertConfirmHits(planted)
    expect(hits.map((hit) => hit.where)).toEqual(['src/planted.tsx:6'])
    expect(hits[0]!.text).toContain('window.confirm')
  })
})

// --- token law: var(--x) has to resolve -----------------------------------------------------

/**
 * A `var(--token)` that nothing defines is not a style, it is a hole: the property falls back to
 * its initial value, so a border draws nothing and a surface paints nothing. Six of them shipped in
 * ten files and every test stayed green, because a missing custom property is invisible to a test
 * and obvious on a screen.
 *
 * Resolution is checked against the two places a custom property can actually come from here: this
 * app's own CSS, and Tailwind's theme. That second source is the whole point - a hardcoded allowlist
 * of theme names would need a new entry for every Tailwind release, and a stale allowlist is the
 * same failure as an exemption with a false reason. Namespaces Tailwind injects at build time
 * (`--tw-*`) are excluded by prefix, which is a namespace test rather than a list.
 */
function cssFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) cssFiles(p, out)
    else if (/\.css$/.test(name)) out.push(p)
  }
  return out
}

const TAILWIND_THEME = resolve(WEB, '../../node_modules/tailwindcss/theme.css')

function definedCustomProperties(): Set<string> {
  const defined = new Set<string>()
  const sources = cssFiles(join(WEB, 'app'))
    .concat(cssFiles(join(WEB, 'src')))
    .concat([TAILWIND_THEME])
  for (const file of sources) {
    let css: string
    try {
      css = readFileSync(file, 'utf8')
    } catch {
      continue // Tailwind is absent in a tree without node_modules; the app's own CSS still counts.
    }
    for (const match of css.matchAll(/^\s*(--[a-zA-Z0-9-]+)\s*:/gm)) defined.add(match[1])
  }
  return defined
}

/**
 * The body of every `style={{ ... }}` expression container in a file, braces balanced. A class list
 * is not the only place a component sets a custom property: `style={{ '--col-grow': ... }}` on
 * ColumnsBlock.tsx is the same declaration written the other way, and it resolves at runtime.
 *
 * Whitespace between the two braces is not a different construct: prettier writes `style={` and the
 * object on the next line when the object ends with a cast, which is how StatusMark.tsx's ten
 * `--sm-*` properties - all of them set on its own element, all of them read as undefined - stayed
 * invisible to a scan that looked for the literal `style={{`.
 */
function styleObjectBodies(src: string): string[] {
  const bodies: string[] = []
  for (const match of src.matchAll(/style=\s*\{\s*\{/g)) {
    const first = match.index + match[0].length
    let depth = 1
    let j = first
    for (; j < src.length; j++) {
      if (src[j] === '{') depth++
      else if (src[j] === '}' && --depth === 0) break
    }
    if (j < src.length) bodies.push(src.slice(first, j))
  }
  return bodies
}

/**
 * Custom properties a component defines on itself: in its class list, `[--nav-row:34px]`, or in a
 * `style={{...}}` object, `'--col-grow': c.ratio * 1000`. Tailwind emits the first as a real
 * declaration and React sets the second on the element, so `var(--x)` beside either resolves; a
 * scan of CSS files alone cannot see them and reports a property defined where it is used.
 *
 * Only the `style` prop counts. A bare object literal with a `--x` key says nothing about the
 * element that consumes the property, so it is not evidence of a definition.
 */
function arbitraryPropertyDefinitions(sources: Map<string, string>): Set<string> {
  const defined = new Set<string>()
  for (const [, raw] of sources) {
    const src = stripComments(raw)
    for (const m of src.matchAll(/\[\s*(--[a-zA-Z0-9-]+)\s*:/g)) defined.add(m[1])
    for (const body of styleObjectBodies(src)) {
      for (const m of body.matchAll(/['"]?(--[a-zA-Z0-9-]+)['"]?\s*:/g)) defined.add(m[1])
    }
  }
  return defined
}

/** Every `var(--x)` a component uses that no CSS file defines, with one site for each. */
function undefinedTokenUses(sources: Map<string, string>, defined: Set<string>): string[] {
  const sites = new Map<string, string>()
  for (const [file, raw] of sources) {
    const src = stripComments(raw)
    // `var(--x, fallback)` resolves to the fallback when the property is absent, so a name with a
    // fallback is a deliberate default (a stored preference applied at runtime), not a hole. Only a
    // bare `var(--x)` falls back to the property's initial value, which is the failure this catches.
    for (const match of src.matchAll(/var\(\s*(--[a-zA-Z0-9-]+)\s*\)/g)) {
      const name = match[1]
      // `--tw-*` is injected by Tailwind's own utilities at build time, not written by this app.
      if (name.startsWith('--tw-') || defined.has(name)) continue
      if (!sites.has(name)) sites.set(name, file.startsWith(WEB) ? rel(file) : file)
    }
  }
  return [...sites].map(([name, file]) => `${name} (first at ${file})`).sort()
}

/**
 * Custom properties next/font declares on the document. `app/layout.tsx` loads the faces with
 * `Noto_Naskh_Arabic({ variable: '--font-arabic-naskh' })`, so the property exists at runtime while
 * no CSS file names it; a scan of stylesheets alone reports the component that uses it as a hole.
 * Read from the app tree rather than listed by hand, so a face added or removed there is accounted
 * for the same way.
 */
function nextFontDefinitions(): Set<string> {
  const defined = new Set<string>()
  for (const file of walk(join(WEB, 'app'))) {
    if (!/\.(ts|tsx)$/.test(file)) continue
    for (const m of stripComments(readFileSync(file, 'utf8')).matchAll(
      /variable:\s*'(--[a-zA-Z0-9-]+)'/g,
    ))
      defined.add(m[1])
  }
  return defined
}

describe('design laws: custom properties resolve', () => {
  it('every var(--token) in a component is defined by the app CSS or the Tailwind theme', () => {
    const defined = new Set([
      ...definedCustomProperties(),
      ...arbitraryPropertyDefinitions(sourceOf),
      ...nextFontDefinitions(),
    ])
    const missing = undefinedTokenUses(sourceOf, defined)
    expect(missing, `var() names nothing defines:\n${missing.join('\n')}`).toEqual([])
  })

  it('the matcher still fires on a name nothing defines', () => {
    // A gate that only ever reads code that passes is not a gate.
    const planted = new Map([
      ['src/planted.tsx', '<div className="border border-[var(--no-such-token)]" />'],
    ])
    expect(undefinedTokenUses(planted, definedCustomProperties())).toEqual([
      '--no-such-token (first at src/planted.tsx)',
    ])
  })

  it('a Tailwind theme name resolves without an entry in this app CSS', () => {
    const planted = new Map([
      ['src/planted.tsx', '<div className="text-[var(--color-amber-600)]" />'],
    ])
    expect(undefinedTokenUses(planted, definedCustomProperties())).toEqual([])
  })

  it('a property set through a style object resolves, and an unset one on the same element does not', () => {
    const definedFrom = (sources: Map<string, string>) =>
      new Set([...definedCustomProperties(), ...arbitraryPropertyDefinitions(sources)])

    // The shape ColumnsBlock.tsx uses: set on the element, consumed on the element.
    const set = new Map([
      [
        'src/planted.tsx',
        '<div style={{ \'--col-grow\': 400 } as React.CSSProperties} className="flex-[var(--col-grow)_1_0%]" />',
      ],
    ])
    expect(undefinedTokenUses(set, definedFrom(set))).toEqual([])

    // The shape StatusMark.tsx is written in: prettier breaks after `style={` because the object
    // ends with `as React.CSSProperties`, so the property is set on the element and still not
    // behind the literal `style={{`.
    const wrapped = new Map([
      [
        'src/planted.tsx',
        [
          '<div',
          '  style={',
          '    {',
          "      '--sm-size': `${size}px`,",
          '    } as React.CSSProperties',
          '  }',
          '  className="[gap:calc(var(--sm-size)*0.5)]"',
          '/>',
        ].join('\n'),
      ],
    ])
    expect(undefinedTokenUses(wrapped, definedFrom(wrapped))).toEqual([])

    // One property set, a different one consumed. The set one must not vouch for the other, or
    // accepting style objects would switch the law off for every file that sets any property.
    const mixed = new Map([
      [
        'src/planted.tsx',
        '<div style={{ \'--col-grow\': 40 }} className="flex-[var(--col-grow)_1_0%] w-[var(--not-set)]" />',
      ],
    ])
    expect(undefinedTokenUses(mixed, definedFrom(mixed))).toEqual([
      '--not-set (first at src/planted.tsx)',
    ])
  })

  it('a property set in an object that is not a style prop does not count as defined', () => {
    const planted = new Map([
      [
        'src/planted.tsx',
        "const cfg = { '--ghost': 1 }\n<div className=\"w-[var(--ghost)]\" />",
      ],
    ])
    const defined = new Set([...definedCustomProperties(), ...arbitraryPropertyDefinitions(planted)])
    expect(undefinedTokenUses(planted, defined)).toEqual(['--ghost (first at src/planted.tsx)'])
  })
})

// --- dark-only tokens (§3.3, the house pattern) ---------------------------------------------

/**
 * Tokens that exist only in the dark palette. `app/theme-palettes.css` defines them per palette and
 * the default palette is dark, so an unprefixed use resolves to navy even on a light page: the
 * Scenario field and the three assumption cards on model inquiry were dark boxes on a white page
 * because of exactly this. `docs/ui-design-signature.md` 3.3 states the pattern (a light utility
 * with the token behind `dark:`); this is the gate that makes breaking it fail.
 *
 * `--glass-bg` and `--glass-bg-strong` are not on the list, because they are not dark-only:
 * `app/globals.css:265` defines them for light (`color-mix(in oklab, #ffffff 62%, transparent)`)
 * and `:434` for dark (`color-mix(in oklab, var(--hub-panel) 58%, transparent)`). The list named
 * them, which made the law report the glass material's own fill - the one fill that is supposed to
 * be unprefixed - as a violation. The list was wrong and the code was right.
 */
const DARK_ONLY_TOKEN =
  'hub-panel|hub-panel-2|hub-sunken|hub-bg|hub-border|hub-border-strong'

const DARK_TOKEN_UTILITY = new RegExp(
  `(?:^|[\\s"\'\`])((?:[a-z-]+:)*)(?:bg|text|border|from|to|via|ring|fill|stroke|divide|outline|shadow)-(?:\\[var\\(--(?:${DARK_ONLY_TOKEN})\\)\\]|\\(--(?:${DARK_ONLY_TOKEN})\\))`,
  'g',
)

/** Every unprefixed use of a dark-palette token in a source, by line. */
function unprefixedDarkTokens(src: string): { line: number; token: string }[] {
  const out: { line: number; token: string }[] = []
  stripComments(src)
    .split('\n')
    .forEach((text, i) => {
      for (const m of text.matchAll(DARK_TOKEN_UTILITY)) {
        const variants = m[1] ?? ''
        if (variants.split(':').includes('dark')) continue
        out.push({ line: i + 1, token: m[0].trim() })
      }
    })
  return out
}

describe('design laws: a dark-only token carries dark:', () => {
  it('no file uses a dark-palette token without the dark: variant, beyond its baseline', () => {
    // A ratchet, like the rose law: each file may not carry more than the baseline records, and a
    // file that has been cleaned must have its row removed rather than left to rot. Raise a row
    // only with a reason in the PR, and prefer the pattern: `bg-white dark:bg-(--hub-panel)`.
    const counts: Record<string, number> = {}
    for (const [file, src] of sourceOf) {
      const n = unprefixedDarkTokens(src).length
      if (n > 0) counts[rel(file)] = n
    }
    const baseline = JSON.parse(
      readFileSync(join(WEB, 'tests/design-laws-dark-token-baseline.json'), 'utf8'),
    ) as Record<string, number>
    const grew = Object.entries(counts)
      .filter(([f, n]) => n > (baseline[f] ?? 0))
      .map(([f, n]) => `${f}: ${n} unprefixed dark tokens, baseline ${baseline[f] ?? 0}`)
    expect(
      grew,
      `dark-palette tokens used without dark: beyond the baseline:\n${grew.join('\n')}`,
    ).toEqual([])
    const stale = Object.keys(baseline)
      .filter((f) => (counts[f] ?? 0) < baseline[f]!)
      .map((f) => `${f}: baseline ${baseline[f]}, now ${counts[f] ?? 0} - prune the row`)
    expect(stale, `baseline rows that no longer match:\n${stale.join('\n')}`).toEqual([])
  })

  it('the matcher still fires on an unprefixed token', () => {
    const planted = '<div className="border border-[var(--hub-border)] bg-[var(--hub-sunken)]" />'
    expect(unprefixedDarkTokens(planted)).toEqual([
      { line: 1, token: 'border-[var(--hub-border)]' },
      { line: 1, token: 'bg-[var(--hub-sunken)]' },
    ])
  })

  it('accepts the house pattern and the Tailwind v4 shorthand behind dark:', () => {
    const planted = [
      '<div className="bg-white dark:bg-[var(--hub-panel)]" />',
      '<div className="border-neutral-200 dark:border-(--hub-border)" />',
    ].join('\n')
    expect(unprefixedDarkTokens(planted)).toEqual([])
  })

  it('does not fire on the glass fill, which is defined in both themes', () => {
    const planted = '<div className="bg-(--glass-bg) bg-[var(--glass-bg-strong)]" />'
    expect(unprefixedDarkTokens(planted)).toEqual([])
  })
})
