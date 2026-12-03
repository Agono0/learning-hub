/**
 * The certificate's print controls at mount, and the sheet they print (spec MKT-604,
 * LMS-231). The page had no check before this file: `window.print()` ran whatever the
 * print tokens were.
 *
 * What this proves: with a print set that fails contrast the button is disabled, the
 * failing token is named, and only the per-copy acknowledgement enables the print; with
 * the neutral set the button prints, under the certificate's file name; and the sheet
 * itself still renders the title, the date and the code. What it cannot prove: happy-dom
 * has no layout and no print engine, so nothing here measures the printed page, its ink
 * coverage, or where the browser breaks it. `window.print` is a stub.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { NEUTRAL_PRINT_SET, type PrintSet } from '@learning-hub/core/design-tokens/print'
import type { SheetFacts } from '@learning-hub/core/courses'
import { CertificatePrintControls } from '@/components/CertificatePrintControls'
import { CertificateSheet } from '@/components/CertificateSheet'
import { planCertificateExport } from '@/lib/certificate-export'

const t = createTranslator('en')

const LOW_CONTRAST: PrintSet = { ...NEUTRAL_PRINT_SET, 'print.text': '#cccccc' }

const FACTS: SheetFacts = {
  title: 'Advanced Type Systems',
  issuedAt: '2026-03-04T10:00:00.000Z',
  code: 'LH-7F3A-2210',
  lessons: 24,
  hours: 6,
  scorePercent: null,
  projects: [],
  state: 'issued',
}

/** happy-dom has no print engine, so the call is stubbed where it does not exist. */
function stubPrint(onPrint: () => void = () => {}) {
  const spy = vi.fn(onPrint)
  Object.defineProperty(window, 'print', { value: spy, writable: true, configurable: true })
  return spy
}

function plan(print?: PrintSet, acknowledged = false) {
  return planCertificateExport({
    title: FACTS.title,
    issuedAt: FACTS.issuedAt,
    print,
    acknowledged,
  })
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('says the neutral set is standing in when the design carries no print set', () => {
  const plan = planCertificateExport({
    title: FACTS.title,
    issuedAt: FACTS.issuedAt,
    printInherited: true,
  })
  render(
    <CertificatePrintControls
      plan={plan}
      acknowledged={false}
      onAcknowledge={() => {}}
      label="Print certificate"
    />,
  )
  // The sentence, not only a colour: a learner reads why the sheet is not judged
  // against their theme before they print it.
  expect(screen.getByText(/neutral print set/)).toBeTruthy()
  expect(screen.getByRole('button', { name: /print certificate/i })).toBeTruthy()
})

describe('CertificatePrintControls', () => {
  it('prints with the neutral set, under the certificate file name', () => {
    const printed: string[] = []
    stubPrint(() => {
      printed.push(document.title)
    })
    const p = plan()

    render(
      <CertificatePrintControls
        plan={p}
        acknowledged={false}
        onAcknowledge={() => {}}
        label="Print"
      />,
    )

    expect(screen.getByTestId('certificate-file-name').textContent).toBe(
      'Advanced-Type-Systems--2026-03-04.pdf',
    )
    const button = screen.getByRole('button', { name: 'Print' })
    expect(button.hasAttribute('disabled')).toBe(false)
    fireEvent.click(button)
    expect(printed).toEqual(['Advanced-Type-Systems--2026-03-04'])
  })

  it('refuses to print a set that fails contrast, and names the token', () => {
    const p = plan(LOW_CONTRAST)

    render(
      <CertificatePrintControls
        plan={p}
        acknowledged={false}
        onAcknowledge={() => {}}
        label="Print"
      />,
    )

    expect(screen.getByRole('button', { name: 'Print' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('alert').textContent).toContain('print.text')
  })

  it('asks for the per-copy acknowledgement before letting a blocked sheet print', () => {
    const onAcknowledge = vi.fn()
    const p = plan(LOW_CONTRAST)

    render(
      <CertificatePrintControls
        plan={p}
        acknowledged={false}
        onAcknowledge={onAcknowledge}
        label="Print"
      />,
    )

    fireEvent.click(screen.getByRole('checkbox'))
    expect(onAcknowledge).toHaveBeenCalledWith(true)
  })

  it('prints a blocked sheet once the copy is acknowledged', () => {
    const printSpy = stubPrint()
    const p = plan(LOW_CONTRAST, true)

    render(
      <CertificatePrintControls plan={p} acknowledged onAcknowledge={() => {}} label="Print" />,
    )

    const button = screen.getByRole('button', { name: 'Print' })
    expect(button.hasAttribute('disabled')).toBe(false)
    expect(screen.queryByRole('checkbox')).toBeNull()
    fireEvent.click(button)
    expect(printSpy).toHaveBeenCalledTimes(1)
  })

  it('shows the certificate text floor when the sheet prints under it', () => {
    render(
      <CertificatePrintControls
        plan={plan()}
        acknowledged={false}
        onAcknowledge={() => {}}
        label="Print"
      />,
    )
    expect(screen.getByTestId('certificate-print-floor').textContent).toContain('11pt')
  })
})

describe('the sheet and the file name agree on the day', () => {
  it('prints the UTC day the file is named for, on an offset timestamp near midnight', () => {
    // 00:30 on the 5th at +02:00 is 22:30 on the 4th UTC. The sheet prints in UTC, and
    // the plan names the file for the same instant, so a certificate saved at 00:30 local
    // is not named for a day it does not show.
    const offset: SheetFacts = { ...FACTS, issuedAt: '2026-03-05T00:30:00+02:00' }
    render(<CertificateSheet facts={offset} t={t} locale="en" />)
    expect(screen.getByTestId('sheet-date').textContent).toBe('March 4, 2026')
    const p = planCertificateExport({ title: offset.title, issuedAt: offset.issuedAt })
    expect(p.fileName).toBe('Advanced-Type-Systems--2026-03-04.pdf')
  })
})

describe('the sheet the controls print', () => {
  it('renders the title, the date and the code from the stored snapshot', () => {
    render(<CertificateSheet facts={FACTS} t={t} locale="en" />)
    const sheet = screen.getByTestId('certificate-sheet')
    expect(sheet.textContent).toContain('Advanced Type Systems')
    expect(screen.getByTestId('sheet-date').textContent).toBe('March 4, 2026')
    expect(screen.getByTestId('sheet-code').textContent).toBe('LH-7F3A-2210')
  })
})
