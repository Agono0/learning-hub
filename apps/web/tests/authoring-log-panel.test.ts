/** Server render for the change log panel (LMS-167). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { AuthoringLogPanel, type AuthoringLogGroupView } from '../src/components/AuthoringLogPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const ar = createTranslator('ar')

const groups: AuthoringLogGroupView[] = [
  {
    version: '2.0',
    rows: [
      {
        id: 3,
        courseId: 7,
        version: '2.0',
        actorId: 'sam',
        action: 'updated',
        targetKind: 'lesson',
        targetId: 'lesson-1',
        at: '2026-12-02T09:00:00.000Z',
        line: {
          key: 'l9.log.action.updated',
          params: {
            actor: 'sam',
            at: '2026-12-02T09:00:00.000Z',
            target: 'lesson:lesson-1',
            version: '2.0',
          },
        },
      },
    ],
  },
  {
    version: null,
    rows: [
      {
        id: 1,
        courseId: 7,
        version: null,
        actorId: 'ann',
        action: 'created',
        targetKind: null,
        targetId: null,
        at: '2026-12-01T10:00:00.000Z',
        line: {
          key: 'l9.log.action.created',
          params: { actor: 'ann', at: '2026-12-01T10:00:00.000Z', target: '', version: '' },
        },
      },
    ],
  },
]

describe('AuthoringLogPanel', () => {
  it('groups by version and names who changed what', () => {
    const out = html(React.createElement(AuthoringLogPanel, { courseId: 7, groups, t }))
    expect(out).toContain('Version 2.0')
    expect(out).toContain('Outside a version')
    expect(out).toContain('sam changed lesson:lesson-1')
    expect(out).toContain('ann created the course')
  })

  it('offers the CSV export for this course', () => {
    const out = html(React.createElement(AuthoringLogPanel, { courseId: 7, groups, t }))
    expect(out).toContain('/api/curriculum/courses/7/log?format=csv')
  })

  it('says plainly when nothing is recorded', () => {
    const out = html(React.createElement(AuthoringLogPanel, { courseId: 7, groups: [], t }))
    expect(out).toContain('No changes recorded yet.')
  })

  it('mirrors in Arabic and keeps the actor line left to right', () => {
    const out = html(React.createElement(AuthoringLogPanel, { courseId: 7, groups, t: ar }))
    expect(out).toContain('dir="rtl"')
    expect(out).toContain('dir="ltr"')
  })
})
