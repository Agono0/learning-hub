/**
 * The export panel (MKT-306).
 *
 * What a person reads here is the reason they can hand the file over: the values that came from
 * their design, the number of device fields that were checked and found absent, and whether two
 * exports matched. A panel that showed the metadata but not the device check would be the easy
 * half of the sentence.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { DEVICE_STATE_KEYS } from '@learning-hub/core/design-systems/export-meta'
import { ExportMetaPanel, type ExportFacts } from '../../src/components/marketplace/ExportMetaPanel'

afterEach(cleanup)

const en = createTranslator('en').t
const ar = createTranslator('ar').t

const clean: ExportFacts = {
  file: { filename: 'sand.lhdesign', content: '{}' },
  shareString: 'lhd1.payload',
  metadata: {
    name: 'Sand',
    author: 'A person',
    license: 'cc-by',
    version: 1,
    appVersion: '0.1.0',
  },
  deviceState: [],
  identical: true,
}

describe('ExportMetaPanel', () => {
  it('shows what the file says about itself', () => {
    render(<ExportMetaPanel t={en} facts={clean} />)
    expect(screen.getByText('The file you share')).toBeTruthy()
    expect(screen.getByText('sand.lhdesign')).toBeTruthy()
    expect(screen.getByText('Sand')).toBeTruthy()
    expect(screen.getByText('A person')).toBeTruthy()
    expect(screen.getByText(/Version 1/)).toBeTruthy()
    expect(screen.getByText(/Made by app 0\.1\.0/)).toBeTruthy()
  })

  it('states how many device fields were checked and found absent', () => {
    render(<ExportMetaPanel t={en} facts={clean} />)
    expect(
      screen.getByText(
        `No device state: ${DEVICE_STATE_KEYS.length} fields checked, none present.`,
      ),
    ).toBeTruthy()
    expect(screen.getByText('Two exports of this design are byte identical.')).toBeTruthy()
  })

  it('names the fields it dropped, and says so when the exports did not match', () => {
    render(
      <ExportMetaPanel
        t={en}
        facts={{ ...clean, deviceState: ['deviceId', 'lastOpenedAt'], identical: false }}
      />,
    )
    expect(
      screen.getByText('Device fields removed before writing: deviceId, lastOpenedAt'),
    ).toBeTruthy()
    expect(
      screen.getByText('Two exports came out different, so the file is not reproducible.'),
    ).toBeTruthy()
  })

  it('says the same things in Arabic', () => {
    render(<ExportMetaPanel t={ar} facts={clean} />)
    expect(screen.getByText('الملف الذي تشاركه')).toBeTruthy()
    expect(screen.getByText('تصديران لهذا التصميم متطابقان بايتاً ببايت.')).toBeTruthy()
  })

  it('renders nothing until an export has been prepared', () => {
    const { container } = render(<ExportMetaPanel t={en} facts={null} />)
    expect(container.firstChild).toBeNull()
  })
})
