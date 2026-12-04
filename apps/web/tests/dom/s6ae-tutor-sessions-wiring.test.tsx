/**
 * Tutoring sessions screen (S6-AE, owner decision at 20:50 on 4 Dec to wire the finished panels):
 * every session row carries its notes and follow-ups (SOC-404), and the sessions panel shows the
 * aggregate ratings once a side has enough of them (SOC-403 rule 5), nothing below that.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { en as wiringEn } from '@learning-hub/core/i18n/catalogs/lanes/wiring-S6-AE'
import { ar as wiringAr } from '@learning-hub/core/i18n/catalogs/lanes/wiring-S6-AE.ar'

const session = {
  id: 's1',
  role: 'tutor',
  other: 'ann',
  course: 'Math',
  topic: 'Fractions',
  startsAt: Date.UTC(2026, 11, 1, 16, 0),
  endsAt: Date.UTC(2026, 11, 1, 16, 30),
  state: 'held',
  reportFiled: false,
}
let ratings: { tutor: unknown; learner: unknown } = { tutor: null, learner: null }
const asked: string[] = []

vi.mock('@/lib/use-app-translator', async () => {
  const { createAppTranslator } = await import('@/lib/app-translator')
  return {
    useAppTranslator: (locale?: string) => {
      const lang = locale ?? 'en'
      const base = createAppTranslator(lang, 'latn')
      const own: Record<string, string> = lang === 'ar' ? wiringAr : wiringEn
      return {
        ...base,
        t: (key: string, params?: Record<string, string | number>) =>
          own[key] ?? base.t(key, params),
      }
    },
  }
})
vi.mock('@/lib/transport', () => ({
  apiGet: async (path: string) => {
    asked.push(path)
    if (path.includes('ratings=')) return { ok: true, ...ratings }
    if (path.includes('notes='))
      return { ok: true, notes: [{ id: 'n1', author: 'ann', body: 'Great start', createdAt: 1 }] }
    if (path.includes('followups=')) return { ok: true, followups: [] }
    return { sessions: [session] }
  },
  apiSend: async () => ({ ok: true }),
}))

import { TutorSessionsPanel } from '@/components/TutorSessionsPanel'

afterEach(() => {
  cleanup()
  asked.length = 0
  ratings = { tutor: null, learner: null }
})

describe('the sessions panel mounts the notes panel and the rating summary', () => {
  it('draws the notes of each session under its row', async () => {
    render(<TutorSessionsPanel alias="me" locale="en" />)
    expect(await screen.findByText('Great start')).toBeTruthy()
    expect(asked.some((p) => p.includes('notes=s1'))).toBe(true)
    expect(asked.some((p) => p.includes('followups=s1'))).toBe(true)
  })

  it('shows no rating at all while both sides are below the minimum', async () => {
    render(<TutorSessionsPanel alias="me" locale="en" />)
    await screen.findByText('Great start')
    await waitFor(() => expect(asked.some((p) => p.includes('ratings='))).toBe(true))
    expect(screen.queryByTestId('rating-aggregate')).toBeNull()
    expect(screen.queryByTestId('session-ratings')).toBeNull()
  })

  it('shows the tutor aggregate with its label once the server returns one', async () => {
    ratings = { tutor: { average: 4.5, count: 6 }, learner: null }
    render(<TutorSessionsPanel alias="me" locale="en" />)
    const agg = await screen.findByTestId('rating-aggregate')
    expect(agg.textContent).toContain('4.5')
    expect(agg.textContent).toContain('6')
    expect(screen.getByText('As a tutor')).toBeTruthy()
    expect(screen.queryByText('As a learner')).toBeNull()
  })

  it('mirrors in Arabic', async () => {
    ratings = { tutor: null, learner: { average: 3.8, count: 5 } }
    const { container } = render(<TutorSessionsPanel alias="me" locale="ar" />)
    expect(await screen.findByText(wiringAr['l9.ratings.asLearner']!)).toBeTruthy()
    expect(container.querySelector('[dir="rtl"]')).toBeTruthy()
  })
})
