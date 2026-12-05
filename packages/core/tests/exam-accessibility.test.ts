import { describe, expect, it } from 'vitest'
import {
  EXAM_ACCESSIBILITY_SELF_TEST,
  EXAM_AIDS,
  EXAM_SELF_CHECK_ITEMS,
  announceEvent,
  autoSubmitAt,
  examFocusOrder,
  examKeyAction,
  examResultsView,
  focusRing,
  mapStateSummary,
  navigationAnnouncement,
  pagedPosition,
  questionGroupLabel,
  resolveExamAids,
  runExamSelfCheck,
  selfTestSummary,
  submitControl,
  trapFree,
} from '../src/exam-sim/accessibility'
import { ar } from '../src/i18n/catalogs/ar'
import { en } from '../src/i18n/catalogs/en'

describe('exam aids (ARE-122)', () => {
  it('turns on a learner preference the profile allows', () => {
    const resolved = resolveExamAids({
      profileAllowed: ['extra_time', 'reading_support'],
      userPrefs: ['extra_time'],
    })
    expect(resolved.active).toEqual(['extra_time'])
    expect(resolved.available).toEqual(['reading_support'])
  })

  it('keeps a locked aid on whatever the learner prefers', () => {
    const resolved = resolveExamAids({
      profileAllowed: ['extra_time'],
      profileLocked: ['extra_time'],
      userPrefs: [],
    })
    expect(resolved.active).toEqual(['extra_time'])
    expect(resolved.locked).toEqual(['extra_time'])
    expect(resolved.available).toEqual([])
  })

  it('never activates a preference the profile does not allow', () => {
    const resolved = resolveExamAids({
      profileAllowed: ['reading_support'],
      userPrefs: ['extra_time'],
    })
    expect(resolved.active).toEqual([])
  })

  it('reports an unknown aid name instead of dropping it silently', () => {
    const resolved = resolveExamAids({
      profileAllowed: ['extra_time', 'more_time'],
      userPrefs: ['bigger_font'],
    })
    expect(resolved.unknown).toEqual(['more_time', 'bigger_font'])
    expect(resolved.active).toEqual([])
  })

  it('knows every aid in the catalog and nothing else', () => {
    const resolved = resolveExamAids({ profileAllowed: [...EXAM_AIDS] })
    expect(resolved.unknown).toEqual([])
    expect(resolved.available.length).toBe(EXAM_AIDS.length)
  })
})

describe('the results screen (ARE-124)', () => {
  it('leads with score and next step', () => {
    const view = examResultsView({ score: '٧٢٫٥', nextStep: 'Review section two' })
    expect(view.showScore).toBe(true)
    expect(view.showNextStep).toBe(true)
    expect(view.expanded).toBe(false)
  })

  it('keeps the breakdown one tap away, never gone', () => {
    expect(examResultsView({ score: '10', nextStep: 'Retry' }).breakdownAvailable).toBe(true)
    expect(
      examResultsView({ score: '10', nextStep: 'Retry', wantsFullBreakdown: true }).expanded,
    ).toBe(true)
  })

  it('does not offer a breakdown an exam does not have', () => {
    const view = examResultsView({
      score: '10',
      nextStep: 'Retry',
      hasBreakdown: false,
      wantsFullBreakdown: true,
    })
    expect(view.breakdownAvailable).toBe(false)
    expect(view.expanded).toBe(false)
  })

  it('hides an empty next step rather than showing a blank row', () => {
    expect(examResultsView({ score: '10', nextStep: '   ' }).showNextStep).toBe(false)
  })
})

describe('the self-test behind the statement page (ARE-126)', () => {
  it('covers every entry from ARE-120 to ARE-126', () => {
    const covered = new Set(EXAM_ACCESSIBILITY_SELF_TEST.flatMap((check) => check.areIds))
    for (const id of [
      'ARE-120',
      'ARE-121',
      'ARE-122',
      'ARE-123',
      'ARE-124',
      'ARE-125',
      'ARE-126',
    ]) {
      expect(covered.has(id)).toBe(true)
    }
  })

  it('keeps passed, failed and unrun checks apart', () => {
    const summary = selfTestSummary({ 'screen-reader-flow': true, 'keyboard-only': false })
    expect(summary.passed).toEqual(['screen-reader-flow'])
    expect(summary.failed).toEqual(['keyboard-only'])
    expect(summary.unknown.length).toBe(EXAM_ACCESSIBILITY_SELF_TEST.length - 2)
  })

  it('counts every check as unrun when nothing has been run', () => {
    expect(selfTestSummary().unknown.length).toBe(EXAM_ACCESSIBILITY_SELF_TEST.length)
  })
})

describe('what a screen reader says (ARE-120)', () => {
  it('labels a question group with its position, state and flag, then the prompt', () => {
    const group = questionGroupLabel({
      index: 2,
      total: 5,
      prompt: 'ما هو ناتج جمع ٣ و ٤؟',
      answered: false,
      flagged: true,
    })
    expect(group.role).toBe('group')
    expect(group.keys).toEqual([
      'exam.a11y.question.position',
      'exam.a11y.question.unanswered',
      'exam.a11y.question.flagged',
    ])
    expect(group.params).toEqual({ index: 2, total: 5 })
    expect(group.prompt).toBe('ما هو ناتج جمع ٣ و ٤؟')
  })

  it('announces the new question and its state on a move, not the old one', () => {
    const said = navigationAnnouncement({ index: 3, total: 5, answered: true, flagged: false })
    expect(said.keys).toEqual(['exam.a11y.question.position', 'exam.a11y.question.answered'])
    expect(said.params).toEqual({ index: 3, total: 5 })
    expect(said.politeness).toBe('polite')
    expect(said.deduped).toBe(false)
  })

  it('makes a time warning assertive and throttles autosave to one a minute', () => {
    expect(announceEvent('time_warning', null, 0).politeness).toBe('assertive')
    const first = announceEvent('autosave', null, 0)
    expect(first.deduped).toBe(false)
    expect(first.keys).toEqual(['exam.a11y.autosave.saved'])
    const soon = announceEvent('autosave', 0, 30_000)
    expect(soon.deduped).toBe(true)
    expect(soon.keys).toEqual([])
    expect(announceEvent('autosave', 0, 61_000).deduped).toBe(false)
    expect(announceEvent('submitted', 0, 61_000)).toMatchObject({
      keys: ['exam.a11y.submit.submitted'],
      politeness: 'assertive',
    })
  })

  it('states the map as counts, never colour alone', () => {
    const summary = mapStateSummary([
      { answered: true, flagged: false },
      { answered: false, flagged: true },
      { answered: true, flagged: false },
    ])
    expect(summary).toEqual({
      key: 'exam.a11y.map.summary',
      params: { answered: 2, unanswered: 1, flagged: 1 },
      answered: 2,
      unanswered: 1,
      flagged: 1,
    })
  })

  it('names every announcement in the catalog, in both languages', () => {
    const keys = new Set<string>([
      ...questionGroupLabel({ index: 1, total: 2, prompt: 'x', answered: true, flagged: true })
        .keys,
      ...navigationAnnouncement({ index: 1, total: 2, answered: false, flagged: false }).keys,
      ...announceEvent('time_warning', null, 0).keys,
      ...announceEvent('autosave', null, 0).keys,
      ...announceEvent('submitted', null, 0).keys,
      mapStateSummary([]).key,
      ...EXAM_SELF_CHECK_ITEMS.flatMap((item) => [item.labelKey, item.fixKey]),
      'exam.a11y.statement.limit.handwriting',
      'exam.a11y.statement.limit.illustrations',
    ])
    for (const key of keys) {
      expect(en[key], key).toBeTruthy()
      expect(ar[key], key).toBeTruthy()
      expect(ar[key], key).not.toBe(en[key])
    }
    expect(/[\u0600-\u06FF]/.test(ar['exam.a11y.selfcheck.screenReader']!)).toBe(true)
  })
})

describe('the whole exam on a keyboard (ARE-121)', () => {
  it('maps the documented keys and stays out of a typing field', () => {
    expect(examKeyAction('f', 'question')).toBe('flag')
    expect(examKeyAction('F', 'question')).toBe('flag')
    expect(examKeyAction('ArrowRight', 'question')).toBe('next')
    expect(examKeyAction('ArrowDown', 'question')).toBe('next')
    expect(examKeyAction('ArrowUp', 'question')).toBe('previous')
    expect(examKeyAction('m', 'question')).toBe('open_map')
    expect(examKeyAction('Enter', 'map')).toBe('jump')
    expect(examKeyAction('Enter', 'question')).toBe('none')
    expect(examKeyAction('f', 'text_answer')).toBe('none')
    expect(examKeyAction('Enter', 'text_answer')).toBe('none')
  })

  it('puts submit last and asks for confirmation', () => {
    expect(submitControl('Ctrl+Enter')).toEqual({
      tabOrder: 'last',
      shortcut: 'Ctrl+Enter',
      needsConfirm: true,
    })
  })

  it('calls a region without an exit a trap', () => {
    expect(trapFree({ name: 'map_sheet', exits: 0 })).toEqual({
      trapFree: false,
      reason: 'no_exit_in_map_sheet',
    })
    expect(trapFree({ name: 'map_sheet', exits: 2 }).trapFree).toBe(true)
  })

  it('keeps a visible focus ring and thickens it under increased contrast', () => {
    expect(focusRing(false)).toEqual({ widthPx: 2, visible: true })
    expect(focusRing(true).widthPx).toBe(3)
  })

  it('reverses focus order in an RTL exam', () => {
    const rtl = examFocusOrder(['prompt', 'option1', 'option2', 'next'], 'rtl')
    expect(rtl.reversed).toBe(true)
    expect(rtl.order[0]).toBe('next')
    expect(examFocusOrder(['a', 'b'], 'ltr')).toEqual({ order: ['a', 'b'], reversed: false })
  })
})

describe('paging and expiry (ARE-124)', () => {
  it('submits at zero even when the timer is hidden', () => {
    expect(autoSubmitAt(0)).toEqual({ submit: true, reason: 'time_expired' })
    expect(autoSubmitAt(-1).submit).toBe(true)
    expect(autoSubmitAt(1000)).toEqual({ submit: false, reason: 'time_remaining' })
  })

  it('restores the paged position', () => {
    expect(pagedPosition(1, [1, 2, 3])).toEqual({ current: 3, restored: true })
    expect(pagedPosition(2, [2])).toEqual({ current: 2, restored: false })
    expect(pagedPosition(4, [])).toEqual({ current: 4, restored: false })
  })
})

describe('the self-check a learner runs before the exam (ARE-126 rule 3)', () => {
  it('checks five things, in the order a learner meets them', () => {
    expect(EXAM_SELF_CHECK_ITEMS.map((item) => item.id)).toEqual([
      'screen_reader',
      'keyboard',
      'zoom',
      'tts',
      'reduced_motion',
    ])
  })

  it('reports pass, fail and not run, with a fix only for a failure', () => {
    const run = runExamSelfCheck({ screen_reader: false, keyboard: true })
    expect(run.storedOnDevice).toBe(true)
    expect(run.items.find((item) => item.id === 'screen_reader')).toEqual({
      id: 'screen_reader',
      pass: false,
      fixKey: 'exam.a11y.selfcheck.fix.screenReader',
    })
    expect(run.items.find((item) => item.id === 'keyboard')).toEqual({
      id: 'keyboard',
      pass: true,
      fixKey: null,
    })
    expect(run.items.find((item) => item.id === 'zoom')).toEqual({
      id: 'zoom',
      pass: null,
      fixKey: null,
    })
    expect(runExamSelfCheck().items.every((item) => item.pass === null)).toBe(true)
  })
})
