/**
 * The contributor-docs panel as markup, in both interface languages.
 *
 * Same house way of proving a screen as the registry panel: `renderToStaticMarkup`, no jsdom, no
 * browser. What it holds down is what a screenshot can only show once: the sentence comes from the
 * catalog in the reader's language, the commands and paths stay literal Latin in both, and no
 * placeholder survives.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core'

import {
  ContributorDocsView,
  type ContributorDocsData,
  type ContributorDocsLabels,
} from '@/components/diagnostics/contributor-docs-view'

const data: ContributorDocsData = {
  measuredAt: '2026-12-02T22:12:04.418Z',
  commit: 'abc1234',
  listsAvailable: false,
  gate: {
    allowed: ['npm run typecheck', 'npm run lint', 'npm run format:check'],
    forbidden: ['npm test', 'npm run check', 'npm run test:e2e', 'npm run build'],
    stated: true,
  },
  counts: { gateStated: 1, forbiddenTaught: 1, allowedMissing: 1, topLevelDocs: 77, unreachableDocs: 1 },
  problems: [
    {
      kind: 'forbidden-command-taught',
      severity: 'block',
      path: 'CONTRIBUTING.md',
      line: 24,
      detail: 'teaches {command}, which AGENTS.md rule 17 forbids locally',
      params: { command: 'npm test' },
    },
    {
      kind: 'doc-unreachable',
      severity: 'warn',
      path: 'docs/architecture/events.md',
      line: 1,
      detail: 'no link from the docs index reaches this file',
      params: {},
    },
  ],
}

function labelsFor(locale: string): { labels: ContributorDocsLabels; dir: 'ltr' | 'rtl' } {
  const { t, dir } = createTranslator(locale)
  return {
    dir: dir === 'rtl' ? 'rtl' : 'ltr',
    labels: {
      counts: t('diagnostics.contrib.counts', {
        docs: data.counts.topLevelDocs,
        forbidden: data.counts.forbiddenTaught,
        unreachable: data.counts.unreachableDocs,
      }),
      measured: t('diagnostics.common.measured', { at: `\u2066${data.measuredAt}\u2069` }),
      commit: t('diagnostics.contrib.commit', { commit: `\u2066${data.commit}\u2069` }),
      gate: t('diagnostics.contrib.gate'),
      gateAllowed: t('diagnostics.contrib.gate.allowed'),
      gateForbidden: t('diagnostics.contrib.gate.forbidden'),
      gateUnstated: t('diagnostics.contrib.gate.unstated'),
      problems: t('diagnostics.contrib.problems'),
      listsFromCheck: t('diagnostics.contrib.listsFromCheck'),
      emptyTitle: t('diagnostics.contrib.emptyTitle'),
      emptyBody: t('diagnostics.contrib.emptyBody'),
      detailFor: (problem) => t(`diagnostics.contrib.detail.${problem.kind}`, { ...problem.params }),
    },
  }
}

const render = (locale: string): string => {
  const { labels, dir } = labelsFor(locale)
  return renderToStaticMarkup(React.createElement(ContributorDocsView, { data, labels, dir }))
}

const ARABIC = /[\u0600-\u06FF]/

describe('contributor docs panel', () => {
  it('lists the gate the manual states, as commands', () => {
    const html = render('en')
    expect(html).toContain('npm run format:check')
    expect(html).toContain('npm test')
    expect(html).toContain('CI only')
  })

  it('says each finding in English for an English reader', () => {
    const html = render('en')
    expect(html).toContain('CONTRIBUTING.md:24')
    expect(html).toContain('forbids locally')
    expect(ARABIC.test(html)).toBe(false)
  })

  it('says each finding in Arabic for an Arabic reader, and keeps commands and paths Latin', () => {
    const html = render('ar')
    expect(html).toContain('dir="rtl"')
    expect(html).toContain('npm test')
    expect(html).toContain('CONTRIBUTING.md:24')
    expect(html).toContain('ممنوعة محليًا')
    expect(html).not.toContain('forbids locally')
  })

  it('leaves no placeholder unexpanded in either language', () => {
    for (const locale of ['en', 'ar']) {
      expect(render(locale), locale).not.toMatch(/\{[a-z][\w-]*\}/i)
    }
  })

  it('keeps a finding on its own line instead of one flowing run', () => {
    const html = render('en')
    expect(html).toContain('flex-col')
    expect(html).toContain('<bdi dir="ltr">')
  })
})
