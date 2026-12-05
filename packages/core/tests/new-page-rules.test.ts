/**
 * New page rules (spec 04 PGS-122, PGS-870, PGS-871): a child from a page menu ignores the workspace
 * default parent, a default parent that was deleted or cannot be edited falls back to Inbox, two
 * creations in one second both succeed with a suffix on the second, an empty title template becomes
 * the localized Untitled word, an unknown token stays text, a date token follows the calendar and the
 * numeral setting, the focus plan selects the title, the automatic cards question is asked once, and
 * an offline page reconciles its parent on sync.
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_NEW_PAGE_SETTINGS,
  autoCardsDecision,
  calendarDate,
  newPageFocus,
  planNewPage,
  readNewPageSettings,
  reconcileOfflineParent,
  resolveNewPageParent,
  titleFromTemplate,
  type NewPageSettings,
} from '../src/pages/new-page'

const settings = (over: Partial<NewPageSettings> = {}): NewPageSettings => ({
  ...DEFAULT_NEW_PAGE_SETTINGS,
  ...over,
})

const ids = (...values: string[]) => new Set(values)

describe('the parent', () => {
  it('gives a child from a page menu that page, whatever the default is', () => {
    const choice = resolveNewPageParent({
      requestedParentId: 'child-parent',
      settings: settings({ defaultParentId: 'inbox' }),
      liveIds: ids('child-parent', 'inbox'),
      editableIds: ids('child-parent', 'inbox'),
      inboxId: 'inbox',
    })
    expect(choice).toEqual({ parentId: 'child-parent', fallback: null, inboxId: 'inbox' })
  })

  it('falls back to Inbox when the default parent was deleted, and says so', () => {
    const choice = resolveNewPageParent({
      requestedParentId: null,
      settings: settings({ defaultParentId: 'gone' }),
      liveIds: ids('inbox'),
      editableIds: ids('inbox'),
      inboxId: 'inbox',
    })
    expect(choice).toEqual({ parentId: 'inbox', fallback: 'deleted', inboxId: 'inbox' })
  })

  it('falls back to Inbox when the default parent cannot be edited', () => {
    const choice = resolveNewPageParent({
      requestedParentId: null,
      settings: settings({ defaultParentId: 'readonly' }),
      liveIds: ids('readonly', 'inbox'),
      editableIds: ids('inbox'),
      inboxId: 'inbox',
    })
    expect(choice).toEqual({ parentId: 'inbox', fallback: 'not-editable', inboxId: 'inbox' })
  })

  it('uses the default parent when it is usable, and the root when there is no Inbox', () => {
    expect(
      resolveNewPageParent({
        settings: settings({ defaultParentId: 'course' }),
        liveIds: ids('course'),
        editableIds: ids('course'),
        inboxId: null,
      }).parentId,
    ).toBe('course')
    expect(
      resolveNewPageParent({
        settings: settings(),
        liveIds: ids(),
        editableIds: ids(),
        inboxId: 'inbox',
      }).parentId,
    ).toBeNull()
  })
})

describe('the title', () => {
  const base = {
    now: new Date(2026, 10, 30, 9, 5).getTime(),
    locale: 'en',
    untitled: 'Untitled',
  }

  it('fills the date, the time and the counter', () => {
    expect(titleFromTemplate('Note {{date}} {{time}} {{counter}}', { ...base, counter: 4 })).toBe(
      'Note 2026-11-30 09:05 4',
    )
  })

  it('writes the date in the Hijri calendar when the workspace uses it', () => {
    expect(titleFromTemplate('{{date}}', { ...base, calendar: 'islamic' })).toMatch(
      /^\d{4}-\d{2}-\d{2}$/,
    )
    expect(titleFromTemplate('{{date}}', { ...base, calendar: 'islamic' })).not.toBe(
      calendarDate(base.now, 'gregory', 'en'),
    )
  })

  it('writes Arabic-Indic digits when the numeral setting asks for them', () => {
    expect(titleFromTemplate('{{date}}', { ...base, numerals: 'arab' })).toBe('٢٠٢٦-١١-٣٠')
  })

  it('keeps an unknown token as text', () => {
    expect(titleFromTemplate('{{week}} notes', base)).toBe('{{week}} notes')
  })

  it('formats a date token with a format', () => {
    expect(titleFromTemplate('{{date:YYYY}}/{{date:MMM}}', base)).toBe('2026/Nov')
  })

  it('falls back to the localized Untitled word when the template is empty', () => {
    expect(titleFromTemplate('   ', { ...base, untitled: 'بلا عنوان' })).toBe('بلا عنوان')
  })

  it('suffixes a title that is already used instead of failing', () => {
    const first = titleFromTemplate('{{date}} notes', base)
    const second = titleFromTemplate('{{date}} notes', { ...base, taken: [first] })
    const third = titleFromTemplate('{{date}} notes', { ...base, taken: [first, second] })
    expect(first).toBe('2026-11-30 notes')
    expect(second).toBe('2026-11-30 notes 2')
    expect(third).toBe('2026-11-30 notes 3')
  })

  it('treats a taken title case-insensitively', () => {
    expect(titleFromTemplate('Weekly plan', { ...base, taken: ['weekly PLAN'] })).toBe(
      'Weekly plan 2',
    )
  })
})

describe('focus, cards and offline', () => {
  it('selects the title, and focuses the body only when the setting says so', () => {
    expect(newPageFocus(true)).toEqual({ focus: 'title', selectAll: true })
    expect(newPageFocus(false)).toEqual({ focus: 'body', selectAll: false })
  })

  it('asks about automatic cards once, then remembers the answer', () => {
    expect(autoCardsDecision(settings(), { hasLearningBlocks: true })).toBe('ask')
    expect(autoCardsDecision(settings({ autoCards: true }), { hasLearningBlocks: true })).toBe(
      'auto',
    )
    expect(autoCardsDecision(settings({ autoCards: false }), { hasLearningBlocks: true })).toBe(
      'skip',
    )
    expect(autoCardsDecision(settings(), { hasLearningBlocks: false })).toBe('skip')
    expect(autoCardsDecision(settings(), null)).toBe('skip')
  })

  it('moves an offline page to the parent the sync reports, or to Inbox when it is gone', () => {
    expect(
      reconcileOfflineParent({
        localParentId: 'a',
        remoteParentId: 'b',
        remoteDeleted: false,
        inboxId: 'inbox',
      }),
    ).toEqual({ parentId: 'b', notice: 'moved' })
    expect(
      reconcileOfflineParent({
        localParentId: 'a',
        remoteParentId: 'a',
        remoteDeleted: true,
        inboxId: 'inbox',
      }),
    ).toEqual({ parentId: 'inbox', notice: 'inbox' })
    expect(
      reconcileOfflineParent({
        localParentId: 'a',
        remoteParentId: 'a',
        remoteDeleted: false,
        inboxId: 'inbox',
      }),
    ).toEqual({ parentId: 'a', notice: null })
  })
})

describe('the settings and the plan', () => {
  it('reads its settings and ignores a value of the wrong type', () => {
    const read = readNewPageSettings([
      { key: 'pages.new.default-parent', value: 'inbox' },
      { key: 'pages.new.title-template', value: '{{date}} notes' },
      { key: 'pages.new.autofocus-title', value: 'yes' },
      { key: 'pages.new.auto-cards', value: true },
    ])
    expect(read.defaultParentId).toBe('inbox')
    expect(read.titleTemplate).toBe('{{date}} notes')
    expect(read.autofocusTitle).toBe(true)
    expect(read.autoCards).toBe(true)
  })

  it('plans the whole creation in one call', () => {
    const plan = planNewPage({
      requestedParentId: null,
      settings: settings({
        defaultParentId: 'course',
        titleTemplate: '{{date}} lecture',
        defaultTemplateId: 'tpl-1',
      }),
      liveIds: ids('course', 'inbox', 'tpl-1'),
      editableIds: ids('course', 'inbox'),
      inboxId: 'inbox',
      takenTitles: ['2026-11-30 lecture'],
      untitled: 'Untitled',
      now: new Date(2026, 10, 30, 9, 5).getTime(),
      locale: 'en',
      template: { id: 'tpl-1', hasLearningBlocks: true },
    })
    expect(plan).toEqual({
      parentId: 'course',
      parentFallback: null,
      title: '2026-11-30 lecture 2',
      focus: 'title',
      selectAll: true,
      templateId: 'tpl-1',
      autoCards: 'ask',
    })
  })

  it('keeps a title the caller typed, and drops a default template that no longer exists', () => {
    const plan = planNewPage({
      requestedTitle: ' My note ',
      settings: settings({ defaultTemplateId: 'gone', titleTemplate: '{{date}}' }),
      liveIds: ids('inbox'),
      editableIds: ids('inbox'),
      inboxId: 'inbox',
      takenTitles: [],
      untitled: 'Untitled',
      now: 1,
      locale: 'en',
      template: null,
    })
    expect(plan.title).toBe('My note')
    expect(plan.templateId).toBeNull()
    expect(plan.autoCards).toBe('skip')
  })
})
