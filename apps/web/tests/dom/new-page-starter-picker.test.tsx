/**
 * The new page starter picker (spec 04 PGS-124 rule 5): what a new page offers before it creates
 * anything, and what choosing a card reports back to the workspace.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { NewPageStarterPicker } from '../../src/components/pages/NewPageStarterPicker'
import { BUILT_IN_TEMPLATES } from '@learning-hub/core/templates/builtins/index'

const t = (key: string, params?: Record<string, unknown>) =>
  params ? `${key} ${JSON.stringify(params)}` : key

afterEach(cleanup)

const mount = (over: Partial<Parameters<typeof NewPageStarterPicker>[0]> = {}) => {
  const onPick = vi.fn()
  const onClose = vi.fn()
  render(
    <NewPageStarterPicker open onPick={onPick} onClose={onClose} locale="en" t={t} {...over} />,
  )
  return { onPick, onClose }
}

describe('new page starter picker', () => {
  it('renders nothing while it is closed', () => {
    const { container } = render(
      <NewPageStarterPicker open={false} onPick={() => {}} onClose={() => {}} locale="en" t={t} />,
    )
    expect(container.querySelector('[data-testid="new-page-starters"]')).toBeNull()
  })

  it('offers a blank page and every starter the app ships', () => {
    mount()
    expect(screen.getByTestId('new-page-starters')).toBeTruthy()
    expect(screen.getByTestId('new-page-starter-blank')).toBeTruthy()
    for (const template of BUILT_IN_TEMPLATES) {
      expect(screen.getByTestId(`new-page-starter-${template.id}`)).toBeTruthy()
      expect(screen.getByText(template.en.title)).toBeTruthy()
    }
  })

  it('asks for a blank page with null, and for a starter by its id', () => {
    const { onPick } = mount()
    fireEvent.click(screen.getByTestId('new-page-starter-blank'))
    expect(onPick).toHaveBeenLastCalledWith(null)
    fireEvent.click(screen.getByTestId('new-page-starter-builtin:cornell-note'))
    expect(onPick).toHaveBeenLastCalledWith('builtin:cornell-note')
  })

  it('offers the Arabic starters to an Arabic interface', () => {
    mount({ locale: 'ar-EG' })
    expect(screen.getByText('ملاحظة كورنيل')).toBeTruthy()
  })

  it('closes on the close action', () => {
    const { onClose } = mount()
    fireEvent.click(screen.getByText('pages.new.start.close'))
    expect(onClose).toHaveBeenCalled()
  })
})
