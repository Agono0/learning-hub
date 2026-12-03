/**
 * The sheet-range control on the deck print route: a range the document does not have keeps Print
 * disabled and says why, a usable range prints, and an export past the pass limit says how many
 * passes it takes.
 */
import React, { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { planSheetExport } from '@learning-hub/core/cards/print-export'
import { SheetExportRange } from '../../src/components/decks/SheetExportRange'

afterEach(cleanup)

const t = (key: string, values?: Record<string, unknown>) =>
  values ? `${key} ${JSON.stringify(values)}` : key

/** The control with the state the page keeps around it, so typing behaves as it does in the route. */
function Harness({ total, onPrint }: { total: number; onPrint: () => void }) {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const plan = planSheetExport(total, from, to)
  return (
    <SheetExportRange
      total={total}
      from={from}
      to={to}
      plan={plan}
      onFrom={setFrom}
      onTo={setTo}
      onPrint={onPrint}
      t={t}
    />
  )
}

const fromField = () => screen.getByLabelText('l11b.print.range.from') as HTMLInputElement
const toField = () => screen.getByLabelText('l11b.print.range.to') as HTMLInputElement
const printButton = () =>
  screen.getByRole('button', { name: 'l11b.print.print' }) as HTMLButtonElement

describe('the sheet range a deck prints', () => {
  it('prints the whole document when nothing is typed', () => {
    const onPrint = vi.fn()
    render(<Harness total={40} onPrint={onPrint} />)
    expect(printButton().disabled).toBe(false)
    fireEvent.click(printButton())
    expect(onPrint).toHaveBeenCalledTimes(1)
  })

  it('prints the range that was typed', () => {
    const onPrint = vi.fn()
    render(<Harness total={40} onPrint={onPrint} />)
    fireEvent.change(fromField(), { target: { value: '3' } })
    fireEvent.change(toField(), { target: { value: '12' } })
    expect(printButton().disabled).toBe(false)
    expect(screen.queryByRole('status')).toBeNull()
    fireEvent.click(printButton())
    expect(onPrint).toHaveBeenCalledTimes(1)
  })

  it('refuses a range that ends before it starts, and says the sheet has 40', () => {
    const onPrint = vi.fn()
    render(<Harness total={40} onPrint={onPrint} />)
    fireEvent.change(fromField(), { target: { value: '30' } })
    fireEvent.change(toField(), { target: { value: '2' } })
    expect(printButton().disabled).toBe(true)
    expect(screen.getByRole('status').textContent).toContain('l11b.print.range.invalid')
    expect(screen.getByRole('status').textContent).toContain('"pages":40')
    fireEvent.click(printButton())
    expect(onPrint).not.toHaveBeenCalled()
  })

  it('refuses a sheet past the end of the document', () => {
    render(<Harness total={40} onPrint={vi.fn()} />)
    fireEvent.change(toField(), { target: { value: '41' } })
    expect(printButton().disabled).toBe(true)
    expect(screen.getByRole('status').textContent).toContain('l11b.print.range.invalid')
  })

  it('refuses something that is not a whole number', () => {
    // A number field drops letters on its own, so the values it can hold and still be wrong are the
    // fractional and negative ones.
    render(<Harness total={40} onPrint={vi.fn()} />)
    fireEvent.change(fromField(), { target: { value: '1.5' } })
    expect(printButton().disabled).toBe(true)
    expect(screen.getByRole('status').textContent).toContain('l11b.print.range.number')
    fireEvent.change(fromField(), { target: { value: '-3' } })
    expect(printButton().disabled).toBe(true)
    expect(screen.getByRole('status').textContent).toContain('l11b.print.range.number')
  })

  it('says how many passes a large export takes', () => {
    render(<Harness total={120} onPrint={vi.fn()} />)
    fireEvent.change(toField(), { target: { value: '120' } })
    expect(printButton().disabled).toBe(false)
    const status = screen.getByRole('status').textContent ?? ''
    expect(status).toContain('l11b.print.range.passes')
    expect(status).toContain('"sheets":120')
    expect(status).toContain('"passes":3')
    expect(status).toContain('"perPass":50')
  })

  it('keeps a range inside one pass quiet', () => {
    render(<Harness total={120} onPrint={vi.fn()} />)
    fireEvent.change(fromField(), { target: { value: '1' } })
    fireEvent.change(toField(), { target: { value: '20' } })
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('offers nothing to print when the document has no sheets', () => {
    render(<Harness total={0} onPrint={vi.fn()} />)
    expect(printButton().disabled).toBe(true)
    expect(screen.getByRole('status').textContent).toContain('l11b.print.range.empty-document')
  })
})
