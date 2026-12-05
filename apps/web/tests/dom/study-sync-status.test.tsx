/**
 * The status line tells a learner what has actually been reached: in flight is not saved, offline
 * says what is only on this device, and Retry appears only where trying again can help. Every
 * status has a key in both languages.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { SyncStatusLine, syncStatusKey } from '../../src/components/study-sync/SyncStatusLine'
import type { SyncStatus } from '../../src/lib/surface-sync'

afterEach(() => cleanup())

const STATUSES: SyncStatus[] = [
  { kind: 'loading' },
  { kind: 'checking' },
  { kind: 'synced', adopted: [] },
  { kind: 'synced', adopted: ['highlights'] },
  { kind: 'pending' },
  { kind: 'saving' },
  { kind: 'offline', unsaved: false, neverRead: false },
  { kind: 'offline', unsaved: true, neverRead: false },
  { kind: 'offline', unsaved: false, neverRead: true },
  { kind: 'signed-out', unsaved: false },
  { kind: 'signed-out', unsaved: true },
  { kind: 'refused', reason: 'not-allowed' },
  { kind: 'refused', reason: 'invalid' },
  { kind: 'refused', reason: 'too-large' },
  { kind: 'refused', reason: 'conflict-loop' },
]

describe('SyncStatusLine', () => {
  it('has real text in English and Arabic for every status', () => {
    for (const lang of ['en', 'ar'] as const) {
      const { t } = createTranslator(lang)
      for (const status of STATUSES) {
        const key = syncStatusKey(status)
        const text = t(key)
        expect(text, `${lang} ${key}`).not.toBe(key)
        expect(text.length).toBeGreaterThan(3)
      }
    }
  })

  it('never says saved while a write is in flight or waiting', () => {
    const { t } = createTranslator('en')
    expect(t(syncStatusKey({ kind: 'saving' }))).not.toBe(
      t(syncStatusKey({ kind: 'synced', adopted: [] })),
    )
    expect(t(syncStatusKey({ kind: 'pending' }))).not.toBe(
      t(syncStatusKey({ kind: 'synced', adopted: [] })),
    )
  })

  it('is one polite live region carrying the status kind', () => {
    const { t } = createTranslator('en')
    render(<SyncStatusLine status={{ kind: 'saving' }} t={t} />)
    const region = screen.getByRole('status')
    expect(region.getAttribute('aria-live')).toBe('polite')
    expect(region.getAttribute('data-sync-status')).toBe('saving')
  })

  it('offers Retry when offline or stuck on conflicts, and not otherwise', () => {
    const { t } = createTranslator('en')
    const retry = vi.fn()
    const { rerender } = render(
      <SyncStatusLine
        status={{ kind: 'offline', unsaved: true, neverRead: false }}
        t={t}
        onRetry={retry}
      />,
    )
    fireEvent.click(screen.getByRole('button'))
    expect(retry).toHaveBeenCalledTimes(1)
    rerender(
      <SyncStatusLine
        status={{ kind: 'refused', reason: 'conflict-loop' }}
        t={t}
        onRetry={retry}
      />,
    )
    expect(screen.getByRole('button')).toBeTruthy()
    rerender(
      <SyncStatusLine status={{ kind: 'refused', reason: 'not-allowed' }} t={t} onRetry={retry} />,
    )
    expect(screen.queryByRole('button')).toBeNull()
    rerender(<SyncStatusLine status={{ kind: 'synced', adopted: [] }} t={t} onRetry={retry} />)
    expect(screen.queryByRole('button')).toBeNull()
  })
})
