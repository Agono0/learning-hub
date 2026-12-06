/**
 * /resurface prints a strength only when the row records a review (#2370).
 *
 * The count line used to print `(currentRow?.strength ?? 0).toFixed(2)`, so an excerpt that had
 * never been reviewed showed the default `addExcerpt` wrote (0.3) as "strength 0.30", and an empty
 * row showed "strength 0.00": a number nothing measured, next to a real count. The same page also
 * invented its own strength delta on Keep (+0.2) instead of the domain rule in `triageUpdate`, so
 * the number it printed afterwards was the page's guess.
 *
 * These tests render the real page against a stubbed sync engine: one row that has never been
 * reviewed, one that has, and one Keep.
 */
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { triageUpdate } from '@learning-hub/core/reading'
import type { HighlightRow } from '@learning-hub/core/reading'

vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/motion')>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <section>{children}</section>,
  }
})

const sync = vi.hoisted(() => ({
  state: { rows: [] as unknown[], queue: null as unknown },
  update: vi.fn(),
  retry: vi.fn(),
}))

vi.mock('@/lib/use-surface-sync', () => ({
  useSurfaceSync: () => ({
    state: sync.state,
    status: { kind: 'synced', adopted: [] },
    hydrated: true,
    update: sync.update,
    retry: sync.retry,
  }),
}))

import ResurfacePage from '../../app/resurface/page'

/** The day key the page itself computes, so the stored queue is treated as today's. */
function todayKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`
}

function row(over: Partial<HighlightRow> = {}): HighlightRow {
  return {
    id: 1,
    sourceId: 0,
    text: 'Attention is a budget. It runs out before the day does.',
    strength: 0.3,
    triaged: 0,
    lastReviewedAt: null,
    ...over,
  }
}

function mountWith(rows: HighlightRow[]) {
  sync.state = {
    rows,
    queue: {
      day: todayKey(),
      items: [{ id: rows[0]!.id, text: rows[0]!.text, sourceId: 0, weight: 1 }],
    },
  }
  return render(<ResurfacePage />)
}

beforeEach(() => {
  window.localStorage.setItem('language.locale', 'en')
  sync.update.mockReset()
})

afterEach(cleanup)

describe('/resurface strength line', () => {
  it('prints no strength for an excerpt that has never been reviewed', () => {
    const { container } = mountWith([row()])
    const text = container.textContent ?? ''

    expect(text).toContain('counts as seen after 3s on screen')
    expect(text).not.toMatch(/strength/i)
    // No two-decimal figure anywhere on the line, fabricated or defaulted.
    expect(text).not.toMatch(/\b\d\.\d\d\b/)
  })

  it('prints the stored strength once the row records a review', () => {
    const { container } = mountWith([
      row({ strength: 0.44, triaged: 1, lastReviewedAt: '2026-11-30T10:00:00.000Z' }),
    ])
    const text = container.textContent ?? ''

    expect(text).toContain('strength 0.44')
  })

  it('keeps with the domain rule instead of inventing a delta', () => {
    mountWith([row()])

    fireEvent.click(screen.getByRole('button', { name: 'Keep' }))

    expect(sync.update).toHaveBeenCalledTimes(1)
    const next = sync.update.mock.calls[0]![0] as { rows: HighlightRow[] }
    // The page used to write 0.5 here (0.3 + its own 0.2); the rule in `triageUpdate` gives 0.45.
    expect(next.rows[0]!.strength).toBe(triageUpdate(row(), 'keep', new Date()).strength)
    expect(next.rows[0]!.strength).toBeCloseTo(0.45, 5)
  })
})
