/**
 * Widget catalog metadata, validation and search (spec 06.06 DSG-500). The panel's rules are: both
 * languages everywhere, one of six groups, honest previews and a refused entry instead of a broken card.
 */
import { describe, expect, it } from 'vitest'
import {
  catalogProblem,
  catalogSections,
  hasArabic,
  previewFor,
  registerWidgets,
  searchWidgets,
  subtitleFor,
  WIDGET_GROUP_LABEL_KEY,
  WIDGET_GROUPS,
  type WidgetMetadata,
} from '../src/designer/catalog'

function widget(over: Partial<WidgetMetadata> = {}): WidgetMetadata {
  return {
    id: 'review-queue',
    title: 'Review queue',
    titleAr: 'قائمة المراجعة',
    description: 'Cards due for review today',
    descriptionAr: 'البطاقات المستحقة للمراجعة اليوم',
    group: 'learning',
    keywords: ['review', 'cards', 'مراجعة', 'بطاقات'],
    preview: 'sample',
    ...over,
  }
}

describe('catalog metadata validation (DSG-500 rules 1, 3, 6, 7)', () => {
  it('accepts a complete widget', () => {
    expect(catalogProblem(widget())).toBeNull()
  })

  it('refuses a widget with no Arabic keyword', () => {
    const problem = catalogProblem(widget({ keywords: ['review', 'cards'] }))
    expect(problem?.code).toBe('missing_arabic_keyword')
  })

  it('refuses an entry with no description', () => {
    expect(catalogProblem(widget({ description: '  ' }))?.code).toBe('missing_field')
  })

  it('refuses a widget in a group outside the fixed six', () => {
    const problem = catalogProblem(widget({ group: 'sandbox' as WidgetMetadata['group'] }))
    expect(problem?.code).toBe('unknown_group')
    expect(WIDGET_GROUPS).toHaveLength(6)
  })

  it('refuses a plugin widget with no plugin name', () => {
    expect(catalogProblem(widget({ group: 'plugins' }))?.code).toBe('missing_field')
    expect(catalogProblem(widget({ group: 'plugins', pluginName: 'Anki bridge' }))).toBeNull()
  })

  it('refuses a duplicate id and keeps the first registration', () => {
    const { accepted, refused } = registerWidgets([
      widget(),
      widget({ title: 'Review queue again' }),
      widget({ id: 'streak', title: 'Streak', keywords: ['streak', 'سلسلة'] }),
    ])
    expect(accepted.map((entry) => entry.id)).toEqual(['review-queue', 'streak'])
    expect(refused).toEqual([
      {
        id: 'review-queue',
        code: 'duplicate_id',
        reason: 'A widget with the id "review-queue" is already registered.',
      },
    ])
  })

  it('hasArabic sees Arabic letters and not Latin ones', () => {
    expect(hasArabic('مراجعة')).toBe(true)
    expect(hasArabic('review')).toBe(false)
  })
})

describe('catalog search (DSG-500 rule 2)', () => {
  const entries = [
    widget(),
    widget({
      id: 'streak',
      title: 'Streak',
      titleAr: 'سلسلة',
      description: 'Days in a row',
      descriptionAr: 'أيام متتالية',
      keywords: ['streak', 'habit', 'سلسلة', 'عادة'],
      group: 'focus',
    }),
    widget({
      id: 'quote',
      title: 'Daily quote',
      titleAr: 'اقتباس يومي',
      description: 'One line of review for the day',
      descriptionAr: 'سطر للمراجعة اليومية',
      keywords: ['quote', 'اقتباس'],
      group: 'content',
    }),
  ]

  it('ranks an exact title above a prefix and a prefix above a description hit', () => {
    expect(searchWidgets(entries, 'streak')[0]?.entry.id).toBe('streak')
    expect(searchWidgets(entries, 'review')[0]?.entry.id).toBe('review-queue')
    expect(searchWidgets(entries, 'review')[0]?.score).toBe(4)
    expect(searchWidgets(entries, 'daily quote')[0]).toMatchObject({ score: 5, matched: 'title' })
    expect(searchWidgets(entries, 'quote')[0]).toMatchObject({ score: 3, matched: 'title' })
  })

  it('matches an Arabic keyword typed without the hamza', () => {
    const matches = searchWidgets(entries, 'سلسله')
    expect(matches[0]?.entry.id).toBe('streak')
  })

  it('matches the Arabic title', () => {
    expect(searchWidgets(entries, 'اقتباس')[0]?.entry.id).toBe('quote')
  })

  it('matches a description as the last resort', () => {
    const matches = searchWidgets(entries, 'line')
    expect(matches.map((match) => match.entry.id)).toEqual(['quote'])
    expect(matches[0]).toMatchObject({ matched: 'description', score: 1 })
  })

  it('returns nothing for a term no widget carries', () => {
    expect(searchWidgets(entries, 'flashcards')).toEqual([])
  })

  it('lists everything in registry order for an empty query', () => {
    expect(searchWidgets(entries, '   ').map((match) => match.entry.id)).toEqual([
      'review-queue',
      'streak',
      'quote',
    ])
  })

  it('sections keep the fixed group order and drop empty groups', () => {
    const sections = catalogSections(entries)
    expect(sections.map((section) => section.group)).toEqual(['learning', 'focus', 'content'])
    expect(sections[1]?.labelKey).toBe(WIDGET_GROUP_LABEL_KEY.focus)
    expect(catalogSections(entries, 'اقتباس').map((section) => section.group)).toEqual(['content'])
  })
})

describe('preview and subtitle (DSG-500 rules 4, 5, 6)', () => {
  it('an entry that needs data says so instead of previewing sample numbers', () => {
    expect(previewFor(widget())).toBe('sample')
    expect(previewFor(widget({ preview: 'needs_data' }))).toBe('needs_data')
  })

  it('only a plugin widget carries a plugin subtitle', () => {
    expect(subtitleFor(widget({ group: 'plugins', pluginName: 'Anki bridge' }))).toBe('Anki bridge')
    expect(subtitleFor(widget())).toBeNull()
  })
})
