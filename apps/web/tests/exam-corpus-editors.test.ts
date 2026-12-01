/**
 * The A17 exam authoring surfaces (spec 24/09 and 24/22), rendered on the server
 * so the components are exercised for real: props, translator, direction and
 * the strings an author reads. No browser and no routes.
 *
 * The assertion that matters most is the split the spec draws: a health-check
 * error reads as something to fix before publishing, and a hint reads as
 * something that never blocks.
 */
import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import React from 'react'
import { blankPassageDraft, blankQuestionDraft } from '@learning-hub/core/exam-corpus'
import { QuestionEditor } from '../src/components/exam-corpus/QuestionEditor'
import { PassageEditor } from '../src/components/exam-corpus/PassageEditor'
import { CorpusHealthPanel } from '../src/components/exam-corpus/CorpusHealthPanel'
import { BlueprintValidationPanel } from '../src/components/exam-corpus/BlueprintValidationPanel'
import { ExamCorpusList } from '../src/components/exam-corpus/ExamCorpusList'

describe('question editor', () => {
  it('renders the English surface with its direction', () => {
    const html = renderToString(
      React.createElement(QuestionEditor, {
        draft: blankQuestionDraft('q-1'),
        onChange: () => {},
        locale: 'en',
      }),
    )
    expect(html).toContain('dir="ltr"')
    expect(html).toContain('Question')
    expect(html).toContain('Options')
    expect(html).toContain('Images and audio')
    expect(html).toContain('Where this came from')
  })

  it('renders the Arabic surface right to left from the same props', () => {
    const html = renderToString(
      React.createElement(QuestionEditor, {
        draft: blankQuestionDraft('q-1'),
        onChange: () => {},
        locale: 'ar',
      }),
    )
    expect(html).toContain('dir="rtl"')
    expect(html).toContain('نص السؤال')
    expect(html).toContain('الخيارات')
    expect(html).toContain('الصور والصوت')
  })

  it('shows the passage picker with the profile passages', () => {
    const html = renderToString(
      React.createElement(QuestionEditor, {
        draft: blankQuestionDraft('q-1'),
        onChange: () => {},
        passages: [{ stableId: 'p-1', title: 'نص القراءة' }],
        locale: 'en',
      }),
    )
    expect(html).toContain('نص القراءة')
    expect(html).toContain('No passage')
  })
})

describe('passage editor', () => {
  it('shows the live word count and the locked notice', () => {
    const draft = { ...blankPassageDraft('p-1'), body: 'قرأ الطالب النص.', wordsPerMinute: 60 }
    const html = renderToString(
      React.createElement(PassageEditor, { draft, onChange: () => {}, locked: true, locale: 'en' }),
    )
    expect(html).toContain('3 words')
    expect(html).toContain('About 1 min to read')
    expect(html).toContain('stays frozen until that attempt closes')
  })
})

describe('review panels', () => {
  it('separates health-check errors from hints', () => {
    const html = renderToString(
      React.createElement(CorpusHealthPanel, {
        issues: [
          {
            code: 'media_alt_missing',
            severity: 'error',
            path: 'questions.q-1.payload.media.0.alt',
            messageKey: 'exam.corpus.health.media_alt_missing',
          },
          {
            code: 'explanation_missing',
            severity: 'hint',
            path: 'questions.q-1.explanation',
            messageKey: 'exam.corpus.health.explanation_missing',
          },
        ],
        locale: 'en',
      }),
    )
    expect(html).toContain('Fix these to publish')
    expect(html).toContain('Worth a look, never blocking')
    expect(html).toContain('An image has no alt text.')
    expect(html).toContain('No explanation after grading.')
  })

  it('names the section on a blueprint error and says whether it can publish', () => {
    const html = renderToString(
      React.createElement(BlueprintValidationPanel, {
        issues: [
          {
            code: 'section_questions_short',
            severity: 'error',
            path: 'config.sections[0].count',
            sectionId: 'reading',
            messageKey: 'exam.blueprint.section_questions_short',
            params: { needed: 10, available: 4 },
          },
          {
            code: 'section_share_outlier',
            severity: 'warning',
            path: 'config.sections[0].count',
            sectionId: 'reading',
            messageKey: 'exam.blueprint.section_share_outlier',
            params: { count: 40, median: 5 },
          },
        ],
        locale: 'en',
      }),
    )
    expect(html).toContain('reading')
    expect(html).toContain('asks for 10 questions and the corpus has 4')
    expect(html).toContain('cannot be published yet')
  })
})

describe('corpus list', () => {
  it('shows an empty corpus with the way to start one', () => {
    const html = renderToString(
      React.createElement(ExamCorpusList, {
        questions: [],
        onCreate: () => {},
        locale: 'en',
      }),
    )
    expect(html).toContain('No questions yet')
    expect(html).toContain('New question')
  })

  it('lists a question with its level, provenance and passage, in Arabic when asked', () => {
    const question = {
      id: 1,
      profileId: 1,
      stableId: 'q-1',
      type: 'choice' as const,
      level: 'apply' as const,
      prompt: 'ماذا فعل الطالب؟',
      promptDirection: 'auto' as const,
      payload: { kind: 'choice' as const, options: [] },
      explanation: '',
      revision: 1,
      retiredAt: null,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
      provenance: { source: 'file_import' as const, ref: 'past-paper.pdf', licenseNote: '' },
      passageStableId: 'p-1',
    }
    const html = renderToString(
      React.createElement(ExamCorpusList, {
        questions: [question],
        passageTitles: { 'p-1': 'نص القراءة' },
        onEdit: () => {},
        locale: 'ar',
      }),
    )
    expect(html).toContain('dir="rtl"')
    expect(html).toContain('ماذا فعل الطالب؟')
    expect(html).toContain('تطبيق')
    expect(html).toContain('استيراد ملف')
    expect(html).toContain('نص القراءة')
  })
})
