/** The empty state retains the day frame without inventing an unbuilt queue count. */
import React from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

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

beforeEach(() => {
  window.localStorage.setItem('language.locale', 'en')
  sync.update.mockReset()
})
afterEach(cleanup)

describe('/resurface empty queue frame', () => {
  it('keeps the frame and a true zero count for a built, finished queue', () => {
    const now = new Date()
    const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    sync.state = { rows: [], queue: { day, items: [] } }
    const { container } = render(<ResurfacePage />)
    const empty = screen.getByText('Nothing to revisit today')
    const frame = empty.closest('section.panel')
    expect(frame).not.toBeNull()
    expect(frame?.textContent).toContain('0 left today')
    expect(container.textContent).not.toContain('strength 0')
  })
  it('keeps the frame without claiming zero remaining for a never-built queue', () => {
    sync.state = { rows: [], queue: null }
    render(<ResurfacePage />)
    const frame = screen.getByText('Nothing to revisit today').closest('section.panel')
    expect(frame).not.toBeNull()
    expect(frame?.textContent).not.toContain('0 left today')
  })
})
