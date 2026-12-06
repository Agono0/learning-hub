import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import {
  activeAfterDelete,
  duplicateName,
  layoutChoices,
  newLayoutId,
  templateChoices,
  type LayoutSummaryRow,
} from '../src/lib/layout-switcher'

const here = dirname(fileURLToPath(import.meta.url))
const WEB = resolve(here, '..')

function row(id: string, name: string, position: number, items = 4): LayoutSummaryRow {
  return { id, name, surface: 'dashboard', position, items, updatedAt: '2026-12-01T00:00:00.000Z' }
}

const t = createTranslator('en').t

describe('layout switcher model (DSG-007, DSG-008)', () => {
  it('offers the six starter templates in spec order, labelled', () => {
    expect(templateChoices(t).map((c) => c.id)).toEqual([
      'minimal',
      'focus',
      'exam-prep',
      'reading',
      'gamer',
      'planner',
    ])
    expect(templateChoices(t)[1]!.label).toBe('Focus')
    expect(createTranslator('ar').t('designer.layout.template.focus')).toBe('تركيز')
  })

  it('pluralizes the widget count in both languages', () => {
    const en = createTranslator('en').t
    const ar = createTranslator('ar').t
    expect(en('designer.layout.switcher.items', { n: 1 })).toBe('1 widget')
    expect(en('designer.layout.switcher.items', { n: 3 })).toBe('3 widgets')
    expect(stripIsolates(ar('designer.layout.switcher.items', { n: 0 }))).toBe('لا عناصر')
    expect(stripIsolates(ar('designer.layout.switcher.items', { n: 1 }))).toBe('عنصر واحد')
    expect(stripIsolates(ar('designer.layout.switcher.items', { n: 2 }))).toBe('عنصران')
    expect(stripIsolates(ar('designer.layout.switcher.items', { n: 5 }))).toBe('5 عناصر')
    expect(stripIsolates(ar('designer.layout.switcher.items', { n: 11 }))).toBe('11 عنصرًا')
  })

  it('lists saved dashboards in switcher order and names the unnamed ones', () => {
    const choices = layoutChoices(
      [row('b', 'Exam week', 2), row('a', 'Morning', 1), row('c', '   ', 3)],
      t,
    )
    expect(choices.map((c) => c.label)).toEqual(['Morning', 'Exam week', 'Untitled dashboard'])
  })

  it('always lands somewhere after a delete', () => {
    const layouts = [row('a', 'Morning', 1), row('b', 'Exam week', 2)]
    expect(activeAfterDelete(layouts, 'a', 'b')).toBe('b')
    expect(activeAfterDelete(layouts, 'b', 'b')).toBe('a')
    expect(activeAfterDelete([row('a', 'Morning', 1)], 'a', 'a')).toBeNull()
    expect(activeAfterDelete(layouts, 'zzz', null)).toBeNull()
  })

  it('never gives two dashboards the same name', () => {
    expect(duplicateName('Morning', [])).toBe('Morning copy')
    expect(duplicateName('Morning', ['Morning copy'])).toBe('Morning copy 2')
    expect(duplicateName('Morning', ['Morning copy', 'morning COPY 2'])).toBe('Morning copy 3')
    expect(duplicateName('   ', [])).toBe('Dashboard copy')
  })

  it('mints an id that is free', () => {
    const layouts = [row('focus', 'Focus', 1), row('focus-2', 'Focus 2', 2)]
    expect(newLayoutId('focus', layouts)).toBe('focus-3')
    expect(newLayoutId('planner', layouts)).toBe('planner')
  })
})

describe('dashboard layout copy (EN and AR)', () => {
  const sources = [
    'src/components/dashboard/layout/LayoutSwitcher.tsx',
    'src/components/dashboard/layout/DashboardCustomizer.tsx',
    'src/components/dashboard/layout/DashboardGrid.tsx',
    'app/page.tsx',
  ]
  const used = new Set<string>()
  for (const file of sources) {
    const src = readFileSync(join(WEB, file), 'utf8')
    for (const match of src.matchAll(/['"`](designer\.layout\.[A-Za-z0-9_.]+)['"`]/g))
      used.add(match[1]!)
  }
  // Template labels are resolved from the template id, so they appear as a prefix rather than a literal.
  for (const id of ['minimal', 'focus', 'exam-prep', 'reading', 'gamer', 'planner'])
    used.add(`designer.layout.template.${id}`)

  it('finds the keys the layout components use', () => {
    expect(used.size).toBeGreaterThan(40)
  })

  it('has every one of them in English and Arabic', () => {
    const en = createTranslator('en')
    const ar = createTranslator('ar')
    const missing = [...used].flatMap((key) => [
      ...(en.has(key) ? [] : [`en:${key}`]),
      ...(ar.has(key) ? [] : [`ar:${key}`]),
    ])
    expect(missing).toEqual([])
  })

  it('writes Arabic copy in Arabic, not English', () => {
    const ar = createTranslator('ar')
    const latin = [...used].filter((key) => !/[\u0600-\u06FF]/.test(ar.t(key)))
    expect(latin).toEqual([])
  })
})
