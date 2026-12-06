import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  A11Y_RULES,
  BASELINE,
  KNOWN_EXCEPTIONS,
  MAX_KNOWN_EXCEPTIONS,
} from '../../src/lib/a11y-rules'

const ROOTS = [join(__dirname, '../../src'), join(__dirname, '../../app')]

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (p.endsWith('.tsx')) out.push(p)
  }
  return out
}

const rule = (id: string) => A11Y_RULES.find((r) => r.id === id)!

describe('static accessibility rules (spec 22/06 REL-701)', () => {
  it('each rule fails on a fixture and names the line', () => {
    expect(rule('img-alt').check('<div>\n<img src="a.png" />\n</div>')).toEqual([2])
    expect(rule('img-alt').check('<img src="a.png" alt="" />')).toEqual([])
    expect(rule('img-alt').check('<img\n  src={x}\n  alt={t}\n/>')).toEqual([])
    expect(rule('no-positive-tabindex').check('<a tabIndex={2}>x</a>')).toEqual([1])
    expect(rule('no-positive-tabindex').check('<a tabIndex={-1} /><b tabIndex={0} />')).toEqual([])
  })

  it('the rule ids are unique and the exception list is capped, dated and reasoned', () => {
    expect(new Set(A11Y_RULES.map((r) => r.id)).size).toBe(A11Y_RULES.length)
    expect(KNOWN_EXCEPTIONS.length).toBeLessThanOrEqual(MAX_KNOWN_EXCEPTIONS)
    for (const e of KNOWN_EXCEPTIONS) {
      expect(e.reason.length).toBeGreaterThan(5)
      expect(e.since).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  it('click-needs-keyboard fails a mouse-only card and passes the keyboard-operable forms', () => {
    const r = rule('click-needs-keyboard')
    expect(r.check('<div>\n<div onClick={pick}>x</div>\n</div>')).toEqual([2])
    expect(r.check('<li\n key={a}\n onClick={() => pick(a)}\n>x</li>')).toEqual([1])
    expect(r.check('<div role="button" tabIndex={0} onKeyDown={k} onClick={pick}>x</div>')).toEqual(
      [],
    )
    expect(r.check('<div role="button" onClick={pick}>x</div>')).toEqual([1])
    expect(r.check('<div onClick={(e) => e.stopPropagation()}>x</div>')).toEqual([])
    expect(r.check('<div aria-hidden onClick={onClose} />')).toEqual([])
    expect(
      r.check('<div data-a11y-pointer-shortcut="a real button sits inside" onClick={p}>x</div>'),
    ).toEqual([])
    expect(r.check('<button onClick={pick}>x</button>')).toEqual([])
    expect(r.check('<div {...props} onClick={pick}>x</div>')).toEqual([])
  })

  it('external-link-rel and icon-button-name fail on a fixture', () => {
    const rel = rule('external-link-rel')
    expect(rel.check('<a href="x" target="_blank">go</a>')).toEqual([1])
    expect(rel.check('<a href="x" target="_blank" rel="noreferrer">go</a>')).toEqual([])
    expect(rel.check('<a href="x" target="_blank" rel="noopener noreferrer">go</a>')).toEqual([])
    const btn = rule('icon-button-name')
    expect(
      btn.check('<button type="button" onClick={f}>\n<X className="h-3" />\n</button>'),
    ).toEqual([1])
    expect(btn.check('<button aria-label={t(k)}><X /></button>')).toEqual([])
    expect(btn.check('<button title="Close"><X /></button>')).toEqual([])
    expect(btn.check('<button><X /> {t(k)}</button>')).toEqual([])
    expect(btn.check('<button>Save</button>')).toEqual([])
  })

  it('error-text-needs-alert and smooth-scroll-needs-guard fail on a fixture', () => {
    const err = rule('error-text-needs-alert')
    expect(err.check('<p className="text-xs text-rose-600">{error}</p>')).toEqual([1])
    // A failure paragraph must stay loud without its alert semantics.
    expect(err.check('<p className="text-danger-text">{t("l11b.report.failed")}</p>')).toEqual([1])
    // WorkloadBalancer: overdue is a status count; a sibling isError is not its content.
    expect(err.check('<span className="text-danger-text">{overdueCount} Overdue</span>{isError ? null : <aside />}')).toEqual([])
    // HUD: a decorative dot has no children; errorTaxonomy belongs to its parent.
    expect(err.check('<span><span className="bg-rose-500" /> Misc ({errorTaxonomy.misconceptionCount})</span>')).toEqual([])

    expect(err.check('<p role="alert" className="text-xs text-rose-600">{error}</p>')).toEqual([])
    expect(err.check('<div role="alert"><p className="text-rose-600">{error}</p></div>')).toEqual(
      [],
    )
    expect(err.check('<p className="text-rose-600">{t(\'static.label\')}</p>')).toEqual([])
    const smooth = rule('smooth-scroll-needs-guard')
    expect(smooth.check("el.scrollIntoView({ behavior: 'smooth' })")).toEqual([1])
    expect(smooth.check("el.scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto' })")).toEqual(
      [],
    )
    // The guard has to be at the call, in the code that reaches it.
    expect(
      smooth.check(
        "function f() {\n  if (!motionOK()) return\n  el.scrollIntoView({ behavior: 'smooth' })\n}",
      ),
    ).toEqual([])
    expect(smooth.check("function f() {\n  el.scrollIntoView({ behavior: 'smooth' })\n}")).toEqual([
      2,
    ])
    // A guard elsewhere in the file is not a guard: this is what the old whole-file check missed.
    expect(
      smooth.check(
        "const allowed = motionOK()\nfunction f() {\n  el.scrollIntoView({ behavior: 'smooth' })\n}",
      ),
    ).toEqual([3])
  })

  it('english-name-needs-lang fails an English name with no language mark', () => {
    const r = rule('english-name-needs-lang')
    expect(r.check('<button aria-label="Close">x</button>')).toEqual([1])
    expect(r.check('<button aria-label="Close" lang="en">x</button>')).toEqual([])
    // A translated name is not an English literal, and a kit component has to forward lang itself.
    expect(r.check('<button aria-label={t(k)}>x</button>')).toEqual([])
    expect(r.check('<IconButton aria-label="Close" />')).toEqual([])
  })

  it('modal-needs-trap fails a file that promises modality with no trap in it', () => {
    const modal = rule('modal-needs-trap')
    expect(modal.check('<div role="dialog" aria-modal="true">x</div>')).toEqual([1])
    expect(modal.check('<div aria-modal="false" />')).toEqual([])
    expect(
      modal.check('import { FocusTrap } from \'@/ui/FocusTrap\'\n<div aria-modal="true" />'),
    ).toEqual([])
    expect(
      modal.check("import { useModalOverlay } from '@/lib/modal-overlay'\n<p aria-modal='true' />"),
    ).toEqual([])
  })

  it('modal-needs-trap fails a file that promises modality with no trap in it', () => {
    const modal = rule('modal-needs-trap')
    expect(modal.check('<div role="dialog" aria-modal="true">x</div>')).toEqual([1])
    expect(modal.check('<div aria-modal="false" />')).toEqual([])
    expect(
      modal.check('import { FocusTrap } from \'@/ui/FocusTrap\'\n<div aria-modal="true" />'),
    ).toEqual([])
    expect(
      modal.check("import { useModalOverlay } from '@/lib/modal-overlay'\n<p aria-modal='true' />"),
    ).toEqual([])
  })

  it('the app source has no finding beyond the ratchet baseline, and the baseline only shrinks', () => {
    const files = ROOTS.flatMap((r) => walk(r))
    expect(files.length).toBeGreaterThan(50)
    const found: Record<string, Record<string, number>> = {}
    const failures: string[] = []
    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      const rel = file.split('/apps/web/')[1]!
      for (const r of A11Y_RULES) {
        if (KNOWN_EXCEPTIONS.some((e) => e.rule === r.id && file.endsWith(e.file))) continue
        const lines = r.check(source)
        const allowed = BASELINE[rel]?.[r.id] ?? 0
        if (lines.length > allowed)
          failures.push(
            `${r.id} ${rel}: ${lines.length} found, ${allowed} allowed, lines ${lines.join(',')}`,
          )
        if (lines.length < allowed)
          failures.push(
            `${r.id} ${rel}: fixed down to ${lines.length}, lower BASELINE from ${allowed}`,
          )
        if (lines.length) (found[rel] ??= {})[r.id] = lines.length
      }
    }
    for (const f of Object.keys(BASELINE))
      if (!found[f]) failures.push(`${f}: no findings left, remove it from BASELINE`)
    expect(failures).toEqual([])
  })
})
