import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ChipPicker } from '@/components/ui/chip-picker'

const items = [
  { value: 'a', label: 'zq-one' },
  { value: 'b', label: 'zq-two', hint: 'zq-hint' },
  { value: 'c', label: 'zq-three', disabled: true },
] as const

afterEach(cleanup)

describe('ChipPicker', () => {
  it('is a radiogroup of radios with the active chip checked', () => {
    render(<ChipPicker items={items} value="b" onChange={() => {}} label="zq-group" />)
    expect(screen.getByRole('radiogroup', { name: 'zq-group' })).toBeTruthy()
    const radios = screen.getAllByRole('radio')
    expect(radios.map((r) => r.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false'])
  })

  it('uses group and checkbox roles in multiple mode', () => {
    render(<ChipPicker multiple items={items} value="a" onChange={() => {}} label="zq-group" />)
    expect(screen.getByRole('group', { name: 'zq-group' })).toBeTruthy()
    expect(screen.getAllByRole('checkbox')).toHaveLength(3)
    expect(screen.queryAllByRole('radio')).toHaveLength(0)
  })

  it('reports the clicked value, and again on re-click of the active chip', () => {
    const onChange = vi.fn()
    render(<ChipPicker multiple items={items} value="a" onChange={onChange} label="g" />)
    fireEvent.click(screen.getByText('zq-one'))
    fireEvent.click(screen.getByText('zq-two'))
    expect(onChange.mock.calls).toEqual([['a'], ['b']])
  })

  it('does not report a disabled chip', () => {
    const onChange = vi.fn()
    render(<ChipPicker items={items} value={null} onChange={onChange} label="g" />)
    const disabled = screen.getByText('zq-three').closest('button')!
    expect(disabled.disabled).toBe(true)
    fireEvent.click(disabled)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('checks nothing when value is null and renders the hint', () => {
    render(<ChipPicker items={items} value={null} onChange={() => {}} label="g" />)
    expect(screen.getAllByRole('radio').every((r) => r.getAttribute('aria-checked') === 'false')).toBe(true)
    expect(screen.getByText('zq-hint')).toBeTruthy()
  })
})
