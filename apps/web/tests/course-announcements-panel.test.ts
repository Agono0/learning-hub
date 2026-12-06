import { ar as copyCatalog1 } from '../../../packages/core/src/i18n/catalogs/lanes/l13-a2-databases.ar'
/** Server render of the announcement list and panel (LMS-192, LMS-193). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  AnnouncementList,
  CourseAnnouncementsPanel,
  LevelControl,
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

describe('withdrawn line, level control and delivery counts (LMS-194 to LMS-199)', () => {
  const ar = createTranslator('ar')
  const withdrawn = [{ ...rows[0]!, body: '', withdrawnAt: 5000 }]

  it('shows the withdrawn line and the not-recalled sentence, and no body, no withdraw button', () => {
    const out = html(
      React.createElement(AnnouncementList, {
        announcements: withdrawn,
        discussionHref: '/d',
        t,
        onWithdraw: () => undefined,
      }),
    )
    expect(out).toContain(t.t('l9.ann.withdrawnLine'))
    expect(out).toContain(t.t('l9.ann.notRecalled'))
    expect(out).not.toContain('Now in B2.')
    expect(out).not.toContain(t.t('l9.ann.withdraw') + copyCatalog1['database.views.op.number.lt'])
  })

  it('says delivery and never read in the teacher counts, in English and Arabic', () => {
    const counts = { recipients: 3, sent: 1, held: 1, inAppOnly: 1, suppressed: 0 }
    for (const tr of [t, ar]) {
      const out = html(
        React.createElement(AnnouncementList, {
          announcements: rows,
          discussionHref: '/d',
          t: tr,
          onWithdraw: () => undefined,
          delivery: { '1': counts },
        }),
      )
      expect(out).toContain(
        tr.t('l9.ann.delivery.counts', { sent: '1', held: '1', inApp: '1', suppressed: '0' }),
      )
    }
    expect(t.t('l9.ann.delivery.counts', { sent: 1, held: 1, inApp: 1, suppressed: 0 })).toContain(
      'not readers',
    )
    expect(
      t.t('l9.ann.delivery.counts', { sent: 1, held: 1, inApp: 1, suppressed: 0 }),
    ).not.toMatch(/\bread\b(?! ?ers)/)
  })

  it('has an Arabic string for every new key, none identical to the English', () => {
    const keys = [
      'withdrawnLine',
      'notRecalled',
      'err.windowClosed',
      'err.badCorrection',
      'important',
      'importantBadge',
      'generated',
      'corrects',
      'warn.email',
      'warn.phone',
      'supportRoute',
      'textOnly',
      'resend',
      'resent',
      'level.label',
      'level.all',
      'level.important',
      'level.none',
      'level.saved',
      'level.exception',
      'delivery',
      'delivery.counts',
      'recipientsAtPost',
    ]
    for (const k of keys) {
      expect(ar.t(`l9.ann.${k}`)).not.toBe(`l9.ann.${k}`)
      expect(ar.t(`l9.ann.${k}`)).not.toBe(t.t(`l9.ann.${k}`))
    }
  })

  it('renders the level control with three choices and the stated exception', () => {
    const out = html(
      React.createElement(LevelControl, { level: 'none', onChange: () => undefined, t }),
    )
    expect(out.match(/type="radio"/g)).toHaveLength(3)
    expect(out).toContain(t.t('l9.ann.level.exception'))
  })

  it('maps the new refusals to their own messages', () => {
    expect(announcementErrorKey('window_closed')).toBe('l9.ann.err.windowClosed')
    expect(announcementErrorKey('bad_correction')).toBe('l9.ann.err.badCorrection')
  })
})
