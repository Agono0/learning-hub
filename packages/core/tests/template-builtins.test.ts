/**
 * Built-in starter templates (spec 04 PGS-124 rule 1 and 2): the list a new workspace sees in the
 * gallery, and the body a page created from one arrives with.
 *
 * These are data tests, so they iterate the catalog rather than naming its members: a starter added
 * later is covered the day it lands, and a starter that breaks a rule fails here rather than in the
 * gallery.
 */
import { describe, expect, it } from 'vitest'
import {
  BUILT_IN_PREFIX,
  BUILT_IN_TEMPLATES,
  builtInGalleryTemplates,
  builtInLocale,
  builtInTemplate,
  isBuiltInTemplateId,
  renderBuiltInTemplate,
  starterValues,
} from '../src/templates/builtins/index'
import { TEMPLATE_CATEGORIES, searchTemplates, templateCategories } from '../src/templates/gallery'
import { templateReady, templateVariableNames } from '../src/templates/variables'

const ARABIC = /[\u0600-\u06FF]/
const LATIN = /[A-Za-z]/
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

describe('built-in starter templates', () => {
  it('gives every starter a unique prefixed id', () => {
    const ids = BUILT_IN_TEMPLATES.map((template) => template.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) {
      expect(id.startsWith(BUILT_IN_PREFIX)).toBe(true)
      expect(isBuiltInTemplateId(id)).toBe(true)
      expect(builtInTemplate(id)?.id).toBe(id)
    }
  })

  it('files every starter under a category the gallery knows', () => {
    for (const template of BUILT_IN_TEMPLATES) {
      const categories = templateCategories(template.category)
      expect(categories.length).toBeGreaterThan(0)
      for (const category of categories)
        expect(TEMPLATE_CATEGORIES).toContain(category as (typeof TEMPLATE_CATEGORIES)[number])
    }
  })

  it('ships both languages, complete, and the Arabic copy is really Arabic', () => {
    for (const template of BUILT_IN_TEMPLATES) {
      for (const lang of ['en', 'ar'] as const) {
        const text = template[lang]
        expect(text.title.trim().length).toBeGreaterThan(0)
        expect(text.description.trim().length).toBeGreaterThan(0)
        expect(text.body.trim().length).toBeGreaterThan(0)
      }
      expect(ARABIC.test(template.ar.title)).toBe(true)
      expect(ARABIC.test(template.ar.body)).toBe(true)
      expect(LATIN.test(template.en.title)).toBe(true)
    }
  })

  it('declares every variable its body uses, so the create form has a type for each', () => {
    for (const template of BUILT_IN_TEMPLATES) {
      const declared = template.variables.map((variable) => variable.name)
      for (const lang of ['en', 'ar'] as const) {
        for (const name of templateVariableNames(template[lang].body))
          expect(declared).toContain(name)
      }
    }
  })

  it('requires nothing, so a starter always creates a page in one action', () => {
    for (const template of BUILT_IN_TEMPLATES) {
      for (const variable of template.variables) expect(variable.required).not.toBe(true)
    }
  })

  it('renders in both languages with the date filled and nothing blocking', () => {
    const now = Date.UTC(2026, 11, 3, 9, 0, 0)
    for (const template of BUILT_IN_TEMPLATES) {
      for (const lang of ['en', 'ar'] as const) {
        const rendered = renderBuiltInTemplate(template.id, { locale: lang, now })
        expect(rendered).not.toBeNull()
        if (!rendered) continue
        expect(rendered.title).toBe(template[lang].title)
        expect(templateReady(rendered.render)).toBe(true)
        expect(rendered.render.body).not.toContain('{{')
        const date = starterValues(template.variables, now).date
        expect(ISO_DATE.test(date)).toBe(true)
        expect(rendered.render.body).toContain(date)
      }
    }
  })

  it('leaves an unfilled name visible as a placeholder instead of an empty space', () => {
    const rendered = renderBuiltInTemplate('builtin:cornell-note', { locale: 'en' })
    expect(rendered?.render.unfilled).toContain('topic')
    expect(rendered?.render.body).toContain('[topic]')
  })

  it('lets a caller override the date the starter fills', () => {
    const rendered = renderBuiltInTemplate('builtin:exam-plan', {
      locale: 'en',
      values: { date: '2026-12-20' },
    })
    expect(rendered?.render.body).toContain('2026-12-20')
  })

  it('answers null for an id that names no starter', () => {
    expect(renderBuiltInTemplate('builtin:not-a-starter')).toBeNull()
    expect(builtInTemplate('tpl-123')).toBeNull()
    expect(isBuiltInTemplateId('tpl-123')).toBe(false)
  })

  it('reads the interface language, and defaults to English rather than guessing', () => {
    expect(builtInLocale('ar')).toBe('ar')
    expect(builtInLocale('ar-EG')).toBe('ar')
    expect(builtInLocale('en-GB')).toBe('en')
    expect(builtInLocale(undefined)).toBe('en')
    expect(builtInLocale('')).toBe('en')
  })
})

describe('the starters in the gallery', () => {
  it('marks every card built in, with a preview and its categories', () => {
    const cards = builtInGalleryTemplates('en')
    expect(cards).toHaveLength(BUILT_IN_TEMPLATES.length)
    for (const card of cards) {
      expect(card.builtIn).toBe(true)
      expect(card.body.trim().length).toBeGreaterThan(0)
      const [shown] = searchTemplates([card])
      expect(shown?.builtIn).toBe(true)
      expect(shown?.preview.trim().length).toBeGreaterThan(0)
      expect(shown?.categories.length).toBeGreaterThan(0)
      expect(shown?.disabledReason).toBeNull()
    }
  })

  it('finds an Arabic starter by a query written without the marks', () => {
    const cards = searchTemplates(builtInGalleryTemplates('ar'), { query: 'كورنيل' })
    expect(cards.map((card) => card.id)).toContain('builtin:cornell-note')
  })

  it('ranks a personal template above a built-in one at equal score', () => {
    const builtIn = builtInGalleryTemplates('en').find((card) => card.id === 'builtin:cornell-note')
    expect(builtIn).toBeDefined()
    if (!builtIn) return
    const personal = { ...builtIn, id: 'tpl-mine', builtIn: false }
    const ranked = searchTemplates([builtIn, personal], { query: 'cornell' })
    expect(ranked.map((card) => card.id)).toEqual(['tpl-mine', 'builtin:cornell-note'])
  })
})
