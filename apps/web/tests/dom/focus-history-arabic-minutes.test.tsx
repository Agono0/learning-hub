/**
 * The focus history in Arabic. Its minutes line is a plural message, and a plural argument has to be a
 * number: the formatter throws on a pre-formatted string ("25"), which took the whole screen down in
 * Arabic while English, whose message is a plain interpolation, stayed green.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

const session = (id: string, localDate: string, focusedSeconds: number) => ({
  id,
  startedAt: `${localDate}T09:00:00.000Z`,
  endedAt: `${localDate}T09:25:00.000Z`,
  localDate,
  plannedMinutes: 25,
  focusedSeconds,
  breaks: 0,
})

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: vi.fn(async () => ({
      sessions: [session('a', '2026-06-10', 25 * 60), session('b', '2026-06-09', 21 * 60)],
    })),
    apiSend: vi.fn(async () => ({})),
  }
})

import { SessionHistory } from '../../src/components/focus/SessionHistory'

afterEach(cleanup)

describe('focus history, Arabic', () => {
  it('renders the minutes of each session instead of throwing', async () => {
    render(<SessionHistory locale="ar" />)
    await waitFor(() => expect(screen.getAllByText(/2026-06-10/).length).toBeGreaterThan(0))
    expect(screen.getByText(/2026-06-10 · .*دقيقة/)).toBeDefined()
  })
})
