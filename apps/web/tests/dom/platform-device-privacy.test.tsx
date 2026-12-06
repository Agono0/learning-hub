/**
 * The "This device" privacy switch, rendered as markup.
 *
 * It lives in `tests/dom/` because that is the only place this workspace collects `.tsx` tests.
 * The node config takes the `.test.ts` files directly under `tests/`, and the dom config
 * (`vitest.dom.config.ts`, run by `npm run test:dom`) takes the `.test.tsx` files under
 * `tests/dom/`. An earlier copy sat at `tests/` root and was silently not collected, which looks
 * exactly like a passing test - hence the placement.
 *
 * The assertion that matters is absence, not invisibility: when the switch is on, the sign-in and
 * vault rows are dropped before the view renders, so they are not in the DOM at all. A filter that
 * only hides them afterwards would still ship the row text to the page, which is the difference
 * between a privacy control and a display toggle.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { createTranslator } from '@learning-hub/core/i18n'
import {
  buildDeviceReport,
  defaultDeviceSnapshot,
  visibleReport,
} from '@learning-hub/core/platform-report'
import { DeviceReportView } from '@/components/DeviceReportView'

const { t } = createTranslator('en')
const sections = buildDeviceReport({ ...defaultDeviceSnapshot(), nowMs: 1_000 })
const securityRows = sections.find((section) => section.id === 'security')!.rows

function render(shown: typeof sections): string {
  return renderToStaticMarkup(<DeviceReportView sections={shown} locale="en" />)
}

describe('the device report privacy switch', () => {
  it('renders the sign-in and vault rows when nothing is hidden', () => {
    const markup = render(sections)
    expect(markup).toContain(t('platform.device.section.security.title'))
    for (const row of securityRows.slice(0, 3)) expect(markup).toContain(t(row.labelKey))
  })

  it('leaves no sign-in or vault row in the markup when the switch is on', () => {
    const hidden = visibleReport(sections, { canReadPage: (id) => id !== 'security' })
    const markup = render(hidden)
    expect(markup).not.toContain(t('platform.device.section.security.title'))
    for (const row of securityRows) expect(markup).not.toContain(`device-row-security.${row.id}`)
    // No row survives the filter: the markup holds exactly the rows the caller kept, so a row
    // cannot be present but hidden.
    const kept = hidden.reduce((count, section) => count + section.rows.length, 0)
    expect((markup.match(/<li /g) ?? []).length).toBe(kept)
  })

  it('still renders every other part of the device', () => {
    const hidden = visibleReport(sections, { canReadPage: (id) => id !== 'security' })
    const markup = render(hidden)
    expect(markup).toContain(t('platform.device.section.layout.title'))
    expect(markup).toContain(t('platform.device.section.storage.title'))
  })
})
