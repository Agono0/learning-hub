/**
 * The calendar feed export screen: ARE-164 rule 2 asks the screen to say that
 * calendar reminders follow the calendar app's own settings, so a learner who
 * gets no alert from this app is not left guessing why.
 *
 * The transport is a stub, so this proves what the screen says, not that the
 * route answers (calendar-feed-api.test.ts does).
 */
import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})

import { CalendarFeedPanel } from '@/components/calendar-feed/CalendarFeedPanel'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/l11b-calendar-feed'

describe('the calendar feed export screen', () => {
  it('says reminders follow the calendar app and not this app', async () => {
    stub.get.mockResolvedValue({ ok: true, feeds: [] })
    render(<CalendarFeedPanel locale="en" />)
    const note = await screen.findByTestId('feed-reminder-note')
    expect(note.textContent).toBe(en['l11b.feed.reminderNote'])
    // The sentence names the calendar app as the one that decides, and this app
    // as the one that does not.
    expect(note.textContent).toContain('calendar app')
    expect(note.textContent).toContain('not this app')
  })
})
