/**
 * The harness report panel (MKT-1800): counts, every finding with its token, and the two statements a
 * publisher needs before publishing — nothing uploaded, and the diff skipped when it could not run.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { HarnessReportPanel, type HarnessReportView } from '../src/components/themes/HarnessReport'

const t = createTranslator('en')
const noop = () => {}

const report: HarnessReportView = {
  findings: [
    {
      check: 'contrast_pairs',
      fixture: null,
      mode: 'dark',
      status: 'fail',
      token: '--text-muted',
      detail: 'body-on-surface: 3.1:1, below 4.5:1',
    },
    {
      check: 'fixtures',
      fixture: 'arabic',
      mode: null,
      status: 'pass',
      token: null,
      detail: 'renders with the fallback font',
    },
  ],
  counts: { pass: 5, warn: 1, fail: 1, skipped: 1 },
  uploaded: false,
  diffSkipped: true,
  notes: ['offline: the published version was not read'],
}

const render = (props: Partial<React.ComponentProps<typeof HarnessReportPanel>> = {}) =>
  renderToStaticMarkup(
    React.createElement(HarnessReportPanel, { report, running: false, onRun: noop, t, ...props }),
  )

describe('harness report panel', () => {
  it('counts the results', () => {
    expect(render()).toContain('5 pass, 1 warn, 1 fail, 1 skipped')
  })

  it('names the token that failed rather than only counting the failure', () => {
    const html = render()
    expect(html).toContain('--text-muted')
    expect(html).toContain('body-on-surface: 3.1:1, below 4.5:1')
  })

  it('names the fixture that passed', () => {
    expect(render()).toContain('arabic')
  })

  it('says nothing was uploaded', () => {
    expect(render()).toContain('Nothing was uploaded and the published theme was not touched.')
  })

  it('says the diff was skipped when it could not run', () => {
    expect(render()).toContain('The token diff was skipped')
    expect(render({ report: { ...report, diffSkipped: false } })).not.toContain(
      'The token diff was skipped',
    )
  })

  it('shows nothing but the run button before a run', () => {
    const html = render({ report: null })
    expect(html).toContain('Run the checks')
    expect(html).not.toContain('pass,')
  })
})
