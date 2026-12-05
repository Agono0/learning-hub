/**
 * The page's way of seeing today follows the stored `dashboard.system` choice (Dashboard
 * customization, part 2).
 *
 * `useDashboardSystem` is the one read the page makes. It returns the stored system when the stored
 * value is a registered id, the default system otherwise, and `choose` writes the new id through the
 * settings store, which tells every mounted reader at once. These tests pin that path with the real
 * settings store and device storage: the value a device stored is the value the page shows.
 *
 * Not run locally: the dispatched CI DOM job is the first execution of this file.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'
import { useDashboardSystem } from '@/components/dashboard/systems/use-system'
import { readStoredSetting, writeStoredSetting } from '@/lib/settings-store'

const KEY = 'dashboard.system'

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('useDashboardSystem', () => {
  it('shows the default system when nothing is stored', () => {
    const { result } = renderHook(() => useDashboardSystem())
    expect(result.current.system.id).toBe('choose')
  })

  it('shows the stored system when the stored id is registered', () => {
    window.localStorage.setItem(KEY, JSON.stringify('deck'))
    const { result } = renderHook(() => useDashboardSystem())
    expect(result.current.system.id).toBe('deck')
  })

  it('falls back to the default system for a stored id that is not registered', () => {
    window.localStorage.setItem(KEY, JSON.stringify('list'))
    const { result } = renderHook(() => useDashboardSystem())
    expect(result.current.system.id).toBe('choose')
  })

  it('falls back to the default system when the stored value is not valid JSON', () => {
    window.localStorage.setItem(KEY, 'rail')
    const { result } = renderHook(() => useDashboardSystem())
    expect(result.current.system.id).toBe('choose')
  })

  it('stores a chosen system and shows it without a reload', () => {
    const { result } = renderHook(() => useDashboardSystem())
    act(() => result.current.choose('grid'))

    expect(result.current.system.id).toBe('grid')
    expect(readStoredSetting<string>(KEY)).toBe('grid')
  })

  it('ignores a choice that is not a registered system', () => {
    const { result } = renderHook(() => useDashboardSystem())
    act(() => result.current.choose('rail'))
    act(() => result.current.choose('list'))

    expect(result.current.system.id).toBe('rail')
    expect(readStoredSetting<string>(KEY)).toBe('rail')
  })

  it('updates a mounted reader when the stored choice changes elsewhere', () => {
    const { result } = renderHook(() => useDashboardSystem())
    act(() => {
      writeStoredSetting(KEY, 'rail')
    })
    expect(result.current.system.id).toBe('rail')
  })
})
