/**
 * The print-set panel (MKT-600 rule 5).
 *
 * What a person reads here decides whether they trust an export. When their design carries
 * no print set the panel has to say the neutral set is used, in words, and it must not show
 * a version for a set nobody computed. When it does carry one, the values shown are the
 * stored ones and the sentence names the design and the version they came from.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { NEUTRAL_PRINT_SET, PRINT_INHERIT_NOTE } from '@learning-hub/core/design-tokens/print'
import { PrintSetPanel, type PrintSetFacts } from '../../src/components/marketplace/PrintSetPanel'

afterEach(cleanup)

const en = createTranslator('en').t
const ar = createTranslator('ar').t

const inherited: PrintSetFacts = {
  designId: null,
  designName: null,
  print: { ...NEUTRAL_PRINT_SET },
  inherited: true,
  note: PRINT_INHERIT_NOTE,
  printVersion: 0,
}

const stored: PrintSetFacts = {
  designId: 'sand',
  designName: 'Sand',
  print: { ...NEUTRAL_PRINT_SET, 'print.text': '#221c06' },
  inherited: false,
  note: null,
  printVersion: 3,
}

describe('PrintSetPanel', () => {
  it('says the neutral set is used when the design has none, and shows its values', () => {
    render(<PrintSetPanel t={en} facts={inherited} />)
    expect(screen.getByText(PRINT_INHERIT_NOTE)).toBeTruthy()
    expect(screen.getByText('#1a1a1a')).toBeTruthy()
    expect(screen.getByText('Print set for exports')).toBeTruthy()
    // No version for a set nobody computed.
    expect(screen.queryByText(/version/)).toBeNull()
  })

  it('shows the stored values, the design and the version when the design carries a set', () => {
    render(<PrintSetPanel t={en} facts={stored} />)
    expect(screen.getByText('#221c06')).toBeTruthy()
    expect(screen.getByText(/Sand/)).toBeTruthy()
    expect(screen.getByText(/version 3/)).toBeTruthy()
    expect(screen.queryByText(PRINT_INHERIT_NOTE)).toBeNull()
  })

  it('renders the labels in Arabic for an Arabic reader', () => {
    render(<PrintSetPanel t={ar} facts={stored} />)
    expect(screen.getByText('مجموعة الطباعة للتصدير')).toBeTruthy()
    expect(screen.queryByText('Print set for exports')).toBeNull()
  })
})
