/** The in-app notice controls (SET-006 follow-up): separate channel, separate words. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n'
import { InAppNoticesView } from '../src/components/settings/InAppNotices'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const noop = () => {}
const { t } = createTranslator('en')
const { t: tAr } = createTranslator('ar')

function view(props: Partial<React.ComponentProps<typeof InAppNoticesView>> = {}) {
  return React.createElement(InAppNoticesView, {
    enabled: false,
    startMin: 1320,
    endMin: 420,
    breakReminder: true,
    sessionEnd: true,
    t,
    onEnabled: noop,
    onStart: noop,
    onEnd: noop,
    onBreakReminder: noop,
    onSessionEnd: noop,
    ...props,
  })
}

describe('the in-app notice block', () => {
  it('names its own channel in the heading', () => {
    const out = html(view())
    expect(out).toContain(t('settings.inAppNotices.heading'))
    expect(out).toContain('settings-in-app-notices')
  })

  it('hides the time fields until quiet hours are on', () => {
    expect(html(view())).not.toContain('type="time"')
    const on = html(view({ enabled: true }))
    expect(on.match(/type="time"/g)?.length).toBe(2)
    expect(on).toContain('22:00')
    expect(on).toContain('07:00')
  })

  it('never reuses the reminder strings, in either language', () => {
    const reminderKeys = [
      'settings.reminders.enabled',
      'settings.reminders.quietStart',
      'settings.reminders.quietEnd',
    ]
    const inAppKeys = [
      'settings.inAppNotices.heading',
      'settings.inAppNotices.quiet.label',
      'settings.inAppNotices.quiet.start',
      'settings.inAppNotices.quiet.end',
      'settings.inAppNotices.breakReminder.label',
    ]
    for (const tr of [t, tAr]) {
      const reminderWords = new Set(reminderKeys.map((k) => tr(k)))
      for (const k of inAppKeys) expect(reminderWords.has(tr(k))).toBe(false)
    }
  })

  it('says what the window does, not just that it exists', () => {
    const out = html(view())
    expect(out).toContain(t('settings.inAppNotices.quiet.hint'))
    expect(out).toContain(t('settings.inAppNotices.breakReminder.hint'))
  })

  it('renders the break reminder switch with its stored value', () => {
    expect(html(view({ breakReminder: true }))).toContain('aria-checked="true"')
    expect(html(view({ breakReminder: false }))).toContain('aria-checked="false"')
  })
})
