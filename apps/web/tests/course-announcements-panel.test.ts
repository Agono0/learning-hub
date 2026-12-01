/** Server render of the announcement list and panel (LMS-192, LMS-193). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  AnnouncementList,
  CourseAnnouncementsPanel,
  announcementErrorKey,
} from '../src/components/CourseAnnouncementsPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const rows = [{ id: 1, title: 'Room change', body: 'Now in B2.', postedAt: 0, recipients: 3 }]

describe('AnnouncementList', () => {
  it('shows a real empty state', () => {
    const out = html(
      React.createElement(AnnouncementList, { announcements: [], discussionHref: '/d', t }),
    )
    expect(out).toContain(t.t('l9.ann.empty'))
  })

  it('renders no reply control and one link to the discussion per announcement', () => {
    const out = html(
      React.createElement(AnnouncementList, {
        announcements: rows,
        discussionHref: '/courses/course?id=4#discussion',
        t,
      }),
    )
    expect(out).toContain('Room change')
    expect(out).not.toMatch(/<textarea|<input|<form|Reply|Like/)
    expect(out.match(/href="\/courses\/course\?id=4#discussion"/g)).toHaveLength(1)
  })

  it('offers withdraw only when the caller can withdraw', () => {
    const base = { announcements: rows, discussionHref: '/d', t }
    expect(html(React.createElement(AnnouncementList, base))).not.toContain(t.t('l9.ann.withdraw'))
    expect(
      html(React.createElement(AnnouncementList, { ...base, onWithdraw: () => undefined })),
    ).toContain(t.t('l9.ann.withdraw'))
  })
})

describe('announcementErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(announcementErrorKey('no_recipients')).toBe('l9.ann.err.noRecipients')
    expect(announcementErrorKey('title_too_long')).toBe('l9.ann.err.titleLong')
    expect(announcementErrorKey(undefined)).toBe('l9.ann.err.generic')
  })

  it('every key exists in English and Arabic', () => {
    const ar = createTranslator('ar')
    for (const code of [
      'title_required',
      'body_too_long',
      'not_allowed',
      'no_recipients',
      'staff_only',
      'x',
    ]) {
      const key = announcementErrorKey(code)
      expect(t.t(key)).not.toBe(key)
      expect(ar.t(key)).not.toBe(key)
    }
  })
})

describe('CourseAnnouncementsPanel', () => {
  it('renders its title and a loading line before the first read, in both directions', () => {
    const en = html(React.createElement(CourseAnnouncementsPanel, { courseId: 1 }))
    expect(en).toContain(t.t('l9.ann.title'))
    expect(en).toContain(t.t('l9.ann.loading'))
    const ar = html(React.createElement(CourseAnnouncementsPanel, { courseId: 1, locale: 'ar' }))
    expect(ar).toContain('dir="rtl"')
  })
})
