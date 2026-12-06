import React from 'react'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useKeepScreenOn } from '../../src/components/reading/use-keep-screen-on'
import { writeStoredSetting } from '../../src/lib/settings-store'

function Reader({ active = true }: { active?: boolean }) {
  useKeepScreenOn(active)
  return null
}
const release = vi.fn(async () => {})
const request = vi.fn(async () => ({ release }))
beforeEach(() => {
  localStorage.clear()
  request.mockClear()
  release.mockClear()
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } })
})
afterEach(cleanup)

it('acquires and releases when the live setting changes with the reader open', async () => {
  render(<Reader />)
  expect(request).not.toHaveBeenCalled()
  act(() => void writeStoredSetting('appearance.keep-screen-on-while-reading', true))
  await waitFor(() => expect(request).toHaveBeenCalledOnce())
  act(() => void writeStoredSetting('appearance.keep-screen-on-while-reading', false))
  await waitFor(() => expect(release).toHaveBeenCalledOnce())
})
it('releases when the reading surface closes', async () => {
  act(() => void writeStoredSetting('appearance.keep-screen-on-while-reading', true))
  const view = render(<Reader />)
  await waitFor(() => expect(request).toHaveBeenCalledOnce())
  view.rerender(<Reader active={false} />)
  await waitFor(() => expect(release).toHaveBeenCalledOnce())
})
