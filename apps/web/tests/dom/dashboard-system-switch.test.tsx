/**
 * The "Ways to see today" switch names the system in use and changes it (Dashboard customization,
 * part 2).
 *
 * The switch opens a list of the four systems, marks the one in use, and reports the choice to the
 * page through `onChoose`. Picking a system closes the list; the close control dismisses it without
 * changing anything. The page owns the stored choice, so these tests only pin what the switch shows
 * and reports.
 *
 * Verified against the current-main component and settings store.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { SystemSwitch } from '@/components/dashboard/systems/SystemSwitch'

afterEach(cleanup)

describe('SystemSwitch', () => {
  it('names the system in use on its button', () => {
    render(<SystemSwitch activeId="rail" onChoose={() => undefined} />)
    const button = screen.getByRole('button', { name: /Today in order/ })
    expect(button.getAttribute('aria-haspopup')).toBe('listbox')
    expect(button.getAttribute('aria-expanded')).toBe('false')
  })

  it('opens a list of the four systems and marks only the one in use', () => {
    render(<SystemSwitch activeId="rail" onChoose={() => undefined} />)
    fireEvent.click(screen.getByRole('button', { name: /Today in order/ }))

    expect(screen.getByRole('listbox')).toBeTruthy()
    const options = screen.getAllByRole('option')
    expect(options).toHaveLength(4)
    const selected = options.map((o) => o.getAttribute('aria-selected'))
    expect(selected).toEqual(['false', 'true', 'false', 'false'])
  })

  it('reports the chosen system id and closes the list', () => {
    // The switch closes only when the page says the choice was kept, so the stub answers true.
    const onChoose = vi.fn(() => true)
    render(<SystemSwitch activeId="choose" onChoose={onChoose} />)
    fireEvent.click(screen.getByRole('button', { name: /Choose what is next/ }))
    fireEvent.click(screen.getByRole('option', { name: /One thing at a time/ }))

    expect(onChoose).toHaveBeenCalledTimes(1)
    expect(onChoose).toHaveBeenCalledWith('deck')
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('closes without choosing when the close control is pressed', () => {
    const onChoose = vi.fn()
    render(<SystemSwitch activeId="grid" onChoose={onChoose} />)
    fireEvent.click(screen.getByRole('button', { name: /Everything at once/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(onChoose).not.toHaveBeenCalled()
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('falls back to the first system when the active id is unknown', () => {
    render(<SystemSwitch activeId="not-a-system" onChoose={() => undefined} />)
    expect(screen.getByRole('button', { name: /Choose what is next/ })).toBeTruthy()
  })
})
