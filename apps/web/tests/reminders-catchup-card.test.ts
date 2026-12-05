/**
 * The catch-up card's markup, both languages (RMD-005).
 *
 * Rendered with renderToStaticMarkup in the node environment, the way the rest of apps/web tests
 * its components, so the assertions are about real markup rather than a browser: the badge text,
 * one row per time-critical reminder, one grouped block for the rest, an English task title inside
 * the Arabic card staying its own direction block, and nothing at all when there is nothing due.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator, formatDate, formatTime } from '@learning-hub/core/i18n'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import {
  buildCatchup,
  reminderKey,
  type ReminderCatchupPlan,
} from '@learning-hub/core/reminders/catchup'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import { MissedRemindersList } from '../src/components/reminders/MissedRemindersCard'

const h = React.createElement
const NOW = Date.parse('2026-12-03T09:00:00Z')
const ago = (hours: number) => NOW - hours * 3_600_000

const plan = (): ReminderCatchupPlan =>
  buildCatchup(
    [
      {
        id: reminderKey('task', 1),
        kind: 'task',
        title: 'Renew the library card',
        dueAt: ago(5),
        sourceId: 1,
      },
      {
        id: reminderKey('task', 2),
        kind: 'task',
        title: 'Send the rent receipt to the landlord before the office closes',
        dueAt: ago(3),
        sourceId: 2,
      },
      { id: 'exam:9', kind: 'exam', title: 'Mock exam 3', dueAt: ago(4), sourceId: 9 },
    ],
    NOW,
  )

function render(locale: string, target: ReminderCatchupPlan = plan()) {
  const { t } = createTranslator(locale)
  return stripIsolates(
    renderToStaticMarkup(
      h(MissedRemindersList, {
        plan: target,
        t,
        countText: formatNumber(target.total, locale, undefined, 'latn'),
        formatDue: (iso: string) =>
          formatDate(
            new Date(iso),
            locale,
            { day: 'numeric', month: 'short', year: undefined },
            'latn',
          ) +
          ', ' +
          formatTime(new Date(iso), locale, undefined, 'latn'),
        onDismiss: () => {},
      }),
    ),
  )
}

describe('catch-up card markup', () => {
  it('renders the Arabic badge with the count in front of the noun', () => {
    expect(render('ar')).toContain('3 تذكيرات فائتة')
  })

  it('renders the English badge', () => {
    expect(render('en')).toContain('3 reminders came due')
  })

  it('shows the time-critical reminder on its own row with its dismiss action', () => {
    const ar = render('ar')
    expect(ar).toContain('Mock exam 3')
    expect(ar).toContain('حساس للتوقيت')
    expect(ar).toContain('إخفاء')
  })

  it('groups the ordinary reminders behind one acknowledge button', () => {
    const en = render('en')
    expect(en).toContain('Renew the library card')
    expect(en).toContain('Send the rent receipt to the landlord before the office closes')
    expect(en).toContain('Got it')
  })

  it('keeps an English task title its own direction block inside the Arabic card', () => {
    const ar = render('ar')
    expect(ar).toMatch(/<p[^>]*dir="auto"[^>]*>Renew the library card<\/p>/)
    expect(ar).toMatch(/<p[^>]*dir="auto"[^>]*>Send the rent receipt/)
  })

  it('leaves no unexpanded placeholder in either language', () => {
    for (const locale of ['ar', 'en']) {
      const html = render(locale)
      expect(html).not.toContain('{count')
      expect(html).not.toContain('{when')
      expect(html).not.toContain('l13b.')
      expect(html).not.toContain('NaN')
    }
  })

  it('renders nothing when nothing came due', () => {
    expect(render('ar', buildCatchup([], NOW))).toBe('')
  })

  it('marks the failure line only when a dismiss failed', () => {
    const { t } = createTranslator('ar')
    const quiet = render('ar')
    const failed = renderToStaticMarkup(
      h(MissedRemindersList, {
        plan: plan(),
        t,
        countText: '3',
        formatDue: () => 'x',
        onDismiss: () => {},
        failed: true,
      }),
    )
    expect(quiet).not.toContain('تعذّر حفظ الإخفاء')
    expect(failed).toContain('تعذّر حفظ الإخفاء')
  })
})
