/**
 * The spec-registry panel as markup, in both interface languages.
 *
 * This is the house way of proving a screen on this repo: `renderToStaticMarkup`, no jsdom, no browser.
 * What it holds down is the thing the screenshots can only show: the sentence a reader gets comes from
 * the catalog in their language, the ids and paths stay literal in both, and no placeholder is left
 * unexpanded.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core'

import {
  SpecRegistryView,
  type SpecRegistryData,
  type SpecRegistryLabels,
} from '@/components/diagnostics/spec-registry-view'

const data: SpecRegistryData = {
  measuredAt: '2026-12-02T22:12:04.418Z',
  commit: 'abc1234',
  listsAvailable: false,
  counts: {
    entries: 1698,
    specFiles: 6137,
    templateEntries: 182,
    bulletEntries: 1514,
    unknownShapeEntries: 2,
    ticked: 2,
    partial: 10,
    open: 1686,
    dependencies: 209,
    danglingDependencies: 2,
    dependencyCycles: 1,
    unknownPrefix: 18,
    wrongFolder: 0,
    missingParent: 0,
    parentChildContradictions: 0,
    missingFields: 33,
    adrs: 5,
    adrProblems: 0,
    docsIndexLinks: 31,
    docsIndexBroken: 0,
  },
  problems: [
    {
      kind: 'dangling-dependency',
      severity: 'block',
      path: 'docs/product-spec/05-linking/35-link-round-trip.md',
      line: 40,
      id: 'LRN-007',
      detail: 'depends on {dependency}, which is not defined',
      params: { dependency: 'COL-040' },
    },
    {
      kind: 'unknown-prefix',
      severity: 'warn',
      path: 'docs/product-spec/26-local-sync/121-db-driver-shims.md',
      line: 12,
      id: 'TSK-004',
      detail: 'area {area} is not in the id-scheme table',
      params: { area: 'TSK' },
    },
  ],
}

function labelsFor(locale: string): { labels: SpecRegistryLabels; dir: 'ltr' | 'rtl' } {
  const { t, dir } = createTranslator(locale)
  return {
    dir: dir === 'rtl' ? 'rtl' : 'ltr',
    labels: {
      counts: t('diagnostics.registry.counts', {
        entries: data.counts.entries,
        files: data.counts.specFiles,
        adrs: data.counts.adrs,
      }),
      measured: t('diagnostics.common.measured', { at: `\u2066${data.measuredAt}\u2069` }),
      at: t('diagnostics.common.at', { commit: `\u2066${data.commit}\u2069` }),
      shapes: t('diagnostics.registry.shapes'),
      shapeTemplate: t('diagnostics.registry.shape.template'),
      shapeBullet: t('diagnostics.registry.shape.bullet'),
      shapeUnknown: t('diagnostics.registry.shape.unknown'),
      statuses: t('diagnostics.registry.statuses'),
      statusTicked: t('diagnostics.registry.status.ticked'),
      statusPartial: t('diagnostics.registry.status.partial'),
      statusOpen: t('diagnostics.registry.status.open'),
      rules: t('diagnostics.registry.rules'),
      severityBlock: t('diagnostics.registry.severity.block'),
      severityWarn: t('diagnostics.registry.severity.warn'),
      problems: t('diagnostics.registry.problems.title'),
      problemsHint: t('diagnostics.registry.problems.hint'),
      listsFromCheck: t('diagnostics.registry.listsFromCheck'),
      emptyTitle: t('diagnostics.registry.emptyTitle'),
      emptyBody: t('diagnostics.registry.emptyBody'),
      openOnly: t('diagnostics.common.showingFirst'),
      detailFor: (problem) => t(`diagnostics.registry.detail.${problem.kind}`, { ...problem.params }),
    },
  }
}

const render = (locale: string): string => {
  const { labels, dir } = labelsFor(locale)
  return renderToStaticMarkup(
    React.createElement(SpecRegistryView, { data, labels, dir }),
  )
}

const ARABIC = /[\u0600-\u06FF]/

describe('spec registry panel', () => {
  it('renders the measured counts', () => {
    expect(render('en')).toMatch(/1,?698/)
  })

  it('says each finding in English for an English reader', () => {
    const html = render('en')
    expect(html).toContain('COL-040')
    expect(html).toContain('docs/product-spec/05-linking/35-link-round-trip.md:40')
    expect(html).toContain('which is not defined')
    expect(ARABIC.test(html)).toBe(false)
  })

  it('says each finding in Arabic for an Arabic reader, and keeps the ids Latin', () => {
    const html = render('ar')
    expect(html).toContain('dir="rtl"')
    expect(html).toContain('COL-040')
    expect(html).toContain('LRN-007')
    expect(html).toContain('docs/product-spec/05-linking/35-link-round-trip.md:40')
    expect(html).toContain('وهو غير معرَّف')
    // The English sentence must not survive into the Arabic screen.
    expect(html).not.toContain('which is not defined')
  })

  it('leaves no placeholder unexpanded in either language', () => {
    for (const locale of ['en', 'ar']) {
      const html = render(locale)
      expect(html, locale).not.toMatch(/\{[a-z][\w-]*\}/i)
    }
  })

  it('keeps a finding on its own line instead of one flowing run', () => {
    // The row is a column: the id, the path and the sentence are separate elements, so a wide screen
    // cannot fold them into one line.
    const html = render('en')
    expect(html).toContain('flex-col')
    expect(html).toContain('<bdi dir="ltr">')
    expect(html).toContain('35-link-round-trip.md:40')
  })
})
