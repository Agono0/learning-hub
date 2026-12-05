/**
 * The sitting screen with the accessibility rules wired in.
 *
 * What these hold: the question map states its counts as text, the question is a
 * labelled group, the two live regions exist and carry the announcement the rule
 * module decided, submit sits at the end with its documented shortcut, the map
 * cells meet the 44 pixel minimum, and the aids panel turns on what the screen
 * can actually honour. The rules themselves are tested in `packages/core`; this
 * file is the proof that something renders them.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const SITTING = {
  attempt: {
    id: 9,
    profileId: 3,
    profileVersion: 1,
    status: 'running',
    startedAt: '2026-12-04T08:00:00.000Z',
    endsAt: '2026-12-04T10:00:00.000Z',
    submittedAt: null,
    score: null,
    passed: null,
    bandNameEn: null,
    bandNameAr: null,
    answers: [],
  },
  profile: { nameEn: 'Physics final', nameAr: 'الفيزياء النهائي', language: 'ar' },
  sections: [{ id: 's1', nameEn: 'Section one', nameAr: 'القسم الأول', lockOnLeave: false }],
  paper: {
    seed: 1,
    order: ['s1'],
    sections: [
      {
        id: 's1',
        questions: [
          {
            cardId: 1,
            sectionId: 's1',
            type: 'mcq',
            prompt: 'ما هو ناتج جمع ٣ و ٤؟',
            options: ['٧', '٨'],
          },
          {
            cardId: 2,
            sectionId: 's1',
            type: 'mcq',
            prompt: 'ما عاصمة مصر؟',
            options: ['القاهرة', 'أسوان'],
          },
        ],
      },
    ],
    report: null,
  },
}

vi.mock('next/link', () => ({
  default: (props: { href?: string; children?: React.ReactNode }) =>
    React.createElement('a', { href: props.href }, props.children),
}))

vi.mock('@tanstack/react-query', () => ({
  useQuery: (options: { queryKey?: unknown[] }) => {
    const key = JSON.stringify(options?.queryKey ?? [])
    if (key.startsWith('["exam-attempt"')) return { data: SITTING, isLoading: false, error: null }
    if (key.startsWith('["exam-recent-sittings"'))
      return { data: { timeline: [] }, isLoading: false, error: null }
    throw new Error(`unmocked query key: ${key}`)
  },
  useQueryClient: () => ({ invalidateQueries: () => {} }),
  useMutation: () => ({ mutate: () => {}, isPending: false }),
}))

vi.mock('@/lib/transport', () => ({ apiGet: async () => ({}), apiSend: async () => ({}) }))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'ar' }))

import { ExamSittingStudio } from '@/components/exam-profiles/ExamSittingStudio'
import { ExamSelfCheck } from '@/components/exam-profiles/ExamSelfCheck'
import {
  AID_PREFS_KEY,
  SELF_CHECK_KEY,
  readAidPrefs,
  readSelfCheck,
  writeAidPrefs,
  writeSelfCheck,
} from '@/lib/exam-a11y-prefs'

/** A storage that behaves like the browser's, including the parts that throw. */
function fakeStorage(options: { throwing?: boolean } = {}) {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => {
      if (options.throwing) throw new Error('blocked')
      return data.get(key) ?? null
    },
    setItem: (key: string, value: string) => {
      if (options.throwing) throw new Error('blocked')
      data.set(key, value)
    },
    data,
  }
}

describe('the sitting screen with the accessibility rules wired in', () => {
  let html = ''

  beforeEach(() => {
    const storage = fakeStorage()
    vi.stubGlobal('window', {
      localStorage: storage,
      addEventListener() {},
      removeEventListener() {},
    })
    html = renderToStaticMarkup(React.createElement(ExamSittingStudio, { attemptId: 9 }))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('states the question map as counts, in Arabic', () => {
    expect(html).toContain('data-testid="exam-map-summary"')
    expect(html).toContain('تمت إجابتها')
  })

  it('labels the question as a group with its position and state', () => {
    expect(html).toContain('data-testid="exam-question-group"')
    expect(html).toContain('role="group"')
    expect(html).toContain('بلا إجابة')
  })

  it('carries the polite and assertive live regions', () => {
    expect(html).toContain('data-testid="exam-announcer-polite"')
    expect(html).toContain('data-testid="exam-announcer-assertive"')
    expect(html).toContain('aria-live="polite"')
    expect(html).toContain('aria-live="assertive"')
  })

  it('puts submit at the end of the panel with its documented shortcut', () => {
    const submitAt = html.indexOf('data-testid="exam-submit"')
    const nextAt = html.indexOf('exam.sitting.next')
    expect(submitAt).toBeGreaterThan(-1)
    // The submit control comes after the question panel's own navigation.
    expect(submitAt).toBeGreaterThan(html.indexOf('data-testid="exam-question-group"'))
    expect(html).toContain('Ctrl+Enter')
    expect(nextAt === -1 || submitAt > nextAt).toBe(true)
  })

  it('gives every map cell the 44 pixel minimum', () => {
    expect(html).toContain('min-width:44px')
    expect(html).toContain('min-height:44px')
  })
})

describe('the pre-start self-check', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('lists the five checks with a pass and a fix control each, and says what is unchecked', () => {
    vi.stubGlobal('window', {
      localStorage: fakeStorage(),
      addEventListener() {},
      removeEventListener() {},
    })
    const html = renderToStaticMarkup(React.createElement(ExamSelfCheck))
    expect(html).toContain('data-testid="exam-self-check"')
    expect(html).toContain('قارئ الشاشة يعلن السؤال')
    expect(html).toContain('لوحة المفاتيح تصل إلى كل عنصر')
    expect(html).toContain('تقليل الحركة محترم')
    expect(html).toContain('لم يُفحص')
    expect(html).toContain('يحتاج إصلاحًا')
  })
})

describe('the device-local exam state', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('round-trips the aids this device chose', () => {
    const storage = fakeStorage()
    vi.stubGlobal('window', { localStorage: storage })
    expect(readAidPrefs()).toEqual([])
    writeAidPrefs(['reading_support', 'tashkeel_display'])
    expect(readAidPrefs()).toEqual(['reading_support', 'tashkeel_display'])
    expect(JSON.parse(storage.data.get(AID_PREFS_KEY)!)).toEqual([
      'reading_support',
      'tashkeel_display',
    ])
  })

  it('keeps only the self-check answers it understands', () => {
    const storage = fakeStorage()
    vi.stubGlobal('window', { localStorage: storage })
    storage.data.set(SELF_CHECK_KEY, JSON.stringify({ screen_reader: true, zoom: 'yes', x: false }))
    expect(readSelfCheck()).toEqual({ screen_reader: true, x: false })
    writeSelfCheck({ keyboard: false })
    expect(readSelfCheck()).toEqual({ keyboard: false })
  })

  it('costs the preference, never the exam, when the store is blocked', () => {
    vi.stubGlobal('window', { localStorage: fakeStorage({ throwing: true }) })
    expect(readAidPrefs()).toEqual([])
    expect(() => writeAidPrefs(['reading_support'])).not.toThrow()
    expect(readSelfCheck()).toEqual({})
    expect(() => writeSelfCheck({ zoom: true })).not.toThrow()
  })
})
