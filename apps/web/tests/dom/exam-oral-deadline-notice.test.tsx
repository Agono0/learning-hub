/**
 * What a learner is told when an oral save is refused because the sitting ran out of time.
 *
 * The route answers `sitting_expired`, distinct from `sitting_closed`, and the box used to swallow
 * every save failure in silence. Silence at that moment reads as a lost answer with no reason, so
 * the code maps to a sentence and the sentence is rendered, in both locales - this asserts the
 * words on the screen, not the code.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/are-sitting'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/are-sitting.ar'

vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))

import { OralAnswerBox, oralSaveNoticeKey } from '@/components/exam-profiles/ExamSittingStudio'

const box = (notice: string | null) =>
  renderToStaticMarkup(
    <OralAnswerBox
      question={{ cardId: 7, prompt: 'Say it' }}
      state="typed"
      transcript="hello"
      retention="keep"
      mediaAvailable={false}
      saved={false}
      notice={notice}
      onStart={() => {}}
      onStop={() => {}}
      onTranscript={() => {}}
      onRetention={() => {}}
      onSave={() => {}}
      onSpeak={() => {}}
    />,
  )

describe('the deadline notice on an oral save', () => {
  it('maps the expired code to a sentence and leaves every other code unmapped', () => {
    expect(oralSaveNoticeKey('sitting_expired')).toBe('exam.sitting.deadlinePassed')
    expect(oralSaveNoticeKey('sitting_closed')).toBeNull()
    expect(oralSaveNoticeKey(undefined)).toBeNull()
  })

  it('renders the sentence in English', () => {
    const html = box(en['exam.sitting.deadlinePassed']!)
    expect(html).toContain(en['exam.sitting.deadlinePassed']!)
    expect(html).toContain('exam-oral-notice')
  })

  it('renders the sentence in Arabic', () => {
    const html = box(ar['exam.sitting.deadlinePassed']!)
    expect(html).toContain(ar['exam.sitting.deadlinePassed']!)
  })

  it('renders no notice when the save had nothing to report', () => {
    expect(box(null)).not.toContain('exam-oral-notice')
  })
})
