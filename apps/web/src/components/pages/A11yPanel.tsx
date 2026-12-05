'use client'
import React, { useMemo } from 'react'
import { checkPageA11y, type A11yReport } from '@learning-hub/core/a11y/page-rules'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

const FALLBACK: Record<string, string> = {
  'a11y.panel.title': 'Accessibility checks',
  'a11y.panel.hint': 'Advisory only. Nothing here blocks saving.',
  'a11y.panel.clean': 'No accessibility problems found on this page.',
  'a11y.panel.total': '{count} findings',
  'a11y.panel.truncated': 'Showing the first {shown} of {total}.',
  'a11y.panel.jump-block': 'Go to the block {block}',
  'a11y.rule.image-alt': 'Image without alt text',
  'a11y.rule.heading-jump': 'Heading level jumps',
  'a11y.rule.contrast': 'Text contrast too low',
  'a11y.rule.link-text': 'Link text says nothing',
  'a11y.rule.table-header': 'Table without a header row',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

export interface A11yViewProps {
  report?: A11yReport | null
  /** Jump to a block by its id. A finding with no block id has no jump. */
  onJump?: (blockId: string) => void
  t?: Translate
}

/** Findings grouped by rule with a jump for each (spec 04 PGS-012). */
export function A11yView({ report = null, onJump, t = t0 }: A11yViewProps) {
  if (!report) return null
  return (
    <section className="mt-6 space-y-2" data-testid="a11y-panel">
      <h2 className="font-medium">{t('a11y.panel.title')}</h2>
      <p className="text-xs opacity-70">{t('a11y.panel.hint')}</p>
      {report.total === 0 ? (
        <p role="status" className="text-sm">
          {t('a11y.panel.clean')}
        </p>
      ) : (
        <>
          <p role="status" className="text-sm" data-testid="a11y-total">
            {t('a11y.panel.total', { count: report.total })}
          </p>
          {report.truncated ? (
            <p className="text-xs opacity-70">
              {t('a11y.panel.truncated', { shown: report.shown, total: report.total })}
            </p>
          ) : null}
          <ul className="space-y-2">
            {report.groups.map((group) => (
              <li key={group.rule} data-testid={`a11y-group-${group.rule}`}>
                <p className="text-sm font-medium">
                  {t(`a11y.rule.${group.rule}`)} ({group.count})
                </p>
                <ul className="ms-4 list-disc text-xs">
                  {group.findings.map((finding) => (
                    <li key={`${finding.rule}-${finding.line}`}>
                      {finding.blockId && onJump ? (
                        <button
                          type="button"
                          className="underline"
                          onClick={() => onJump(finding.blockId as string)}
                        >
                          {t('a11y.panel.jump-block', { block: finding.blockId })}
                        </button>
                      ) : null}
                      {finding.text ? ` ${finding.text}` : ''}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

/** The panel as the app mounts it: the check runs on the loaded body, in the browser. */
export function A11yPanel({
  markdown = '',
  onJump,
  t,
}: {
  markdown?: string
  onJump?: (blockId: string) => void
  t?: Translate
}) {
  const report = useMemo(() => checkPageA11y({ markdown }), [markdown])
  return <A11yView report={report} onJump={onJump} t={t} />
}
