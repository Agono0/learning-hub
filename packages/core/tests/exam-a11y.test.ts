import { describe, expect, it } from 'vitest'
import {
  announceEvent,
  dictationAlternative,
  mapStateText,
  navigationAnnouncement,
  questionGroupLabel,
} from '../src/exam-a11y/announce'
import {
  examFocusOrder,
  examKeyAction,
  focusRing,
  submitControl,
  trapFree,
} from '../src/exam-a11y/keyboard'
import { aidAvailability, applyAids, tashkeelAllowed } from '../src/exam-a11y/reading-aids'
import {
  MAX_TIME_FACTOR,
  MIN_TARGET_PX,
  extendedTimeFactor,
  hoverReveal,
  orderingWithoutDrag,
  targetSize,
} from '../src/exam-a11y/motor'
import {
  autoSubmitAt,
  hiddenTimer,
  pagedPosition,
  resultsVariant,
} from '../src/exam-a11y/cognitive'
import { audioHealthCheck, cue, dictationVariant } from '../src/exam-a11y/hearing'
import {
  runSelfCheck,
  selfCheckItems,
  statementEntryPoints,
  statementSections,
} from '../src/exam-a11y/statement'

const ARABIC_PROMPT = 'ما هو ناتج جمع ٣ و ٤؟'

describe('ARE-120 screen reader flow', () => {
  it('labels a question group with number, state and prompt in Arabic', () => {
    const group = questionGroupLabel({
      index: 2,
      total: 5,
      prompt: ARABIC_PROMPT,
      answered: false,
      flagged: true,
      language: 'ar',
    })
    expect(group.role).toBe('group')
    expect(group.label).toContain('السؤال ٢ من ٥')
    expect(group.label).toContain('بلا إجابة')
    expect(group.label).toContain('معلّم')
    expect(group.label).toContain(ARABIC_PROMPT)
  })

  it('announces the new question and its state on a move', () => {
    const said = navigationAnnouncement({ index: 3, total: 5, answered: true, flagged: false })
    expect(said.text).toBe('Question 3 of 5, answered')
    expect(said.politeness).toBe('polite')
  })

  it('makes time warnings assertive and throttles autosave to once a minute', () => {
    expect(announceEvent('time_warning', null, 0).politeness).toBe('assertive')
    const first = announceEvent('autosave', null, 0)
    expect(first.deduped).toBe(false)
    const soon = announceEvent('autosave', 0, 30_000)
    expect(soon.deduped).toBe(true)
    expect(announceEvent('autosave', 0, 61_000).deduped).toBe(false)
  })

  it('states map state as text, not colour', () => {
    const text = mapStateText([
      { index: 1, answered: true, flagged: false },
      { index: 2, answered: false, flagged: true },
      { index: 3, answered: true, flagged: false },
    ])
    expect(text).toEqual({
      text: '2 answered, 1 unanswered, 1 flagged',
      answered: 2,
      unanswered: 1,
      flagged: 1,
    })
  })

  it('offers the dictation transcript and marks it a different skill', () => {
    const alt = dictationAlternative('ar')
    expect(alt.transcriptOffered).toBe(true)
    expect(alt.markedAsDifferentSkill).toBe(true)
    expect(/[\u0600-\u06FF]/.test(alt.label)).toBe(true)
  })
})

describe('ARE-121 keyboard only', () => {
  it('maps the documented keys and stays out of a typing field', () => {
    expect(examKeyAction('f', 'question')).toBe('flag')
    expect(examKeyAction('ArrowRight', 'question')).toBe('next')
    expect(examKeyAction('ArrowUp', 'question')).toBe('previous')
    expect(examKeyAction('Enter', 'map')).toBe('jump')
    expect(examKeyAction('f', 'text_answer')).toBe('none')
  })

  it('puts submit last and asks for confirmation', () => {
    expect(submitControl('Ctrl+Enter')).toEqual({
      tabOrder: 'last',
      shortcut: 'Ctrl+Enter',
      needsConfirm: true,
    })
  })

  it('calls a region without an exit a trap', () => {
    expect(trapFree({ name: 'map_sheet', exits: 0 }).trapFree).toBe(false)
    expect(trapFree({ name: 'map_sheet', exits: 2 }).trapFree).toBe(true)
  })

  it('keeps a visible focus ring and thickens it under increased contrast', () => {
    expect(focusRing(false).widthPx).toBeGreaterThan(0)
    expect(focusRing(true).widthPx).toBe(3)
  })

  it('reverses focus order in an RTL exam', () => {
    const rtl = examFocusOrder(['prompt', 'option1', 'option2', 'next'], 'rtl')
    expect(rtl.reversed).toBe(true)
    expect(rtl.order[0]).toBe('next')
    expect(examFocusOrder(['a', 'b'], 'ltr').reversed).toBe(false)
  })
})

describe('ARE-122 reading aids', () => {
  const profile = {
    allowedAids: ['spacing', 'larger_text', 'tashkeel'] as const,
    readingWithoutDiacritics: false,
  }

  it('offers only what the profile allows and notes the lock before the start', () => {
    const availability = aidAvailability({ ...profile, allowedAids: [...profile.allowedAids] }, [
      'spacing',
      'line_focus',
    ])
    expect(availability.available).toEqual(['spacing'])
    expect(availability.locked).toContain('line_focus')
    expect(availability.preStartNote).toBe(true)
  })

  it('withdraws tashkeel only for a reading-without-diacritics exam', () => {
    expect(tashkeelAllowed({ ...profile, allowedAids: [...profile.allowedAids] }).allowed).toBe(
      true,
    )
    expect(tashkeelAllowed({ allowedAids: ['tashkeel'], readingWithoutDiacritics: true })).toEqual({
      allowed: false,
      reason: 'reading_without_diacritics_assessment',
    })
  })

  it('changes no stored answer when aids are on', () => {
    const answer = 'الإجابة: ٧'
    const aided = applyAids(answer, ['larger_text', 'spacing'])
    expect(aided).toEqual({
      rendered: answer,
      storedAnswer: answer,
      presentationOnly: true,
      applied: ['larger_text', 'spacing'],
    })
    expect(applyAids(answer, []).applied).toEqual([])
    expect(aided.storedAnswer).toBe(applyAids(answer, []).storedAnswer)
  })
})

describe('ARE-123 motor accommodations', () => {
  it('holds every target to the 44 pixel minimum', () => {
    expect(MIN_TARGET_PX).toBe(44)
    expect(targetSize(44, 44).passes).toBe(true)
    expect(targetSize(43, 44).passes).toBe(false)
  })

  it('offers a tap and keyboard path for ordering, never a drag', () => {
    const ordering = orderingWithoutDrag(['أ', 'ب', 'ج'])
    expect(ordering.dragRequired).toBe(false)
    expect(ordering.tapToPlace).toBe(true)
    expect(ordering.keyboardMove).toBe(true)
    expect(ordering.steps[0]).toBe('1.أ')
  })

  it('multiplies time factors and caps the product at three', () => {
    expect(extendedTimeFactor([1.5, 1.5])).toEqual({ factor: 2.25, capped: false })
    expect(extendedTimeFactor([1.5, 1.5, 1.5])).toEqual({ factor: MAX_TIME_FACTOR, capped: true })
  })

  it('gives a hover reveal a focus and tap twin', () => {
    expect(hoverReveal('Show source').equivalent).toBe(true)
  })
})

describe('ARE-124 cognitive load', () => {
  it('keeps a hidden timer running and warns only at the end', () => {
    const timer = hiddenTimer(600_000, true)
    expect(timer.visible).toBe(false)
    expect(timer.runs).toBe(true)
    expect(timer.warnsOnlyAtEnd).toBe(true)
    expect(timer.preStartNote).toContain('hidden')
  })

  it('auto-submits at zero even when the timer is hidden', () => {
    expect(autoSubmitAt(0)).toEqual({ submit: true, reason: 'time_expired' })
    expect(autoSubmitAt(1000).submit).toBe(false)
  })

  it('restores the paged position', () => {
    expect(pagedPosition(1, [1, 2, 3])).toEqual({ current: 3, restored: true })
  })

  it('keeps the breakdown one step from the simplified results', () => {
    expect(resultsVariant(true).breakdownStepsAway).toBe(1)
    expect(resultsVariant(false).breakdownStepsAway).toBe(0)
  })
})

describe('ARE-125 hearing accommodations', () => {
  it('makes a dictation question usable through its transcript', () => {
    expect(dictationVariant({ id: 'q1', hasTranscript: true })).toEqual({
      usable: true,
      skill: 'reading',
      reason: 'transcript_available',
    })
    expect(dictationVariant({ id: 'q2', hasTranscript: false }).usable).toBe(false)
  })

  it('never relies on sound for a cue', () => {
    expect(cue('time_warning').sound).toBe(false)
    expect(cue('submitted').visualBanner).toBe(true)
    expect(cue('time_warning').kind).toBe('time_warning')
    expect(cue('submitted').kind).toBe('submitted')
  })

  it('fails the health check on audio without a transcript', () => {
    const check = audioHealthCheck([
      { id: 'ok', hasAudio: true, hasTranscript: true },
      { id: 'bad', hasAudio: true, hasTranscript: false },
    ])
    expect(check.passes).toBe(false)
    expect(check.failures).toEqual(['bad'])
  })
})

describe('ARE-126 statement and self check', () => {
  it('runs five checks in the exam language', () => {
    const items = selfCheckItems('ar')
    expect(items).toHaveLength(5)
    expect(/[\u0600-\u06FF]/.test(items[0].label)).toBe(true)
    expect(/[\u0600-\u06FF]/.test(items[0].fixHint)).toBe(true)
  })

  it('reports pass or fail with a fix hint and keeps results on the device', () => {
    const run = runSelfCheck({ screen_reader: false, keyboard: true }, 'en')
    expect(run.storedOnDevice).toBe(true)
    expect(run.items.find((item) => item.id === 'screen_reader')).toMatchObject({ pass: false })
    expect(run.items.find((item) => item.id === 'screen_reader')?.hint.length).toBeGreaterThan(0)
    expect(run.items.find((item) => item.id === 'zoom')?.pass).toBeNull()
  })

  it('names limits as well as behaviours, in the exam language', () => {
    expect(statementSections('ar').limits.length).toBeGreaterThan(0)
    expect(/[\u0600-\u06FF]/.test(statementSections('ar').behaviours[0])).toBe(true)
  })

  it('is reachable from settings and from the pre-start screen', () => {
    expect(statementEntryPoints()).toEqual({ settings: true, preStart: true })
  })
})
