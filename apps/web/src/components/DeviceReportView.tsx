'use client'

/**
 * The "This device" rows, as markup (spec 25).
 *
 * Presentational only: the caller hands over the sections it already filtered, so the privacy
 * switch drops a row before this component exists rather than hiding it afterwards. A row that is
 * not in `sections` is not in the DOM — that is the property the render test pins.
 */

import React from 'react'
import type { DeviceSection } from '@learning-hub/core/platform-report'
import { Badge, Panel } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l8d-platform'

export function DeviceReportView({
  sections,
  locale,
}: {
  sections: readonly DeviceSection[]
  locale: string
}) {
  const { t } = useAppTranslator(locale)
  return (
    <>
      {sections.map((section) => (
        <Panel
          key={section.id}
          title={t(section.titleKey)}
          actions={
            <Badge tone="neutral">
              {t('platform.device.section.rows', { count: section.rows.length })}
            </Badge>
          }
        >
          <p className="text-sm text-tertiary">{t(section.subtitleKey)}</p>
          <ul className="mt-2 divide-y divide-(--ac-soft)">
            {section.rows.map((row) => (
              <li
                key={row.id}
                id={`device-row-${section.id}.${row.id}`}
                className="flex flex-wrap items-baseline justify-between gap-2 py-2"
              >
                <span className="text-sm">{t(row.labelKey)}</span>
                <code className="max-w-full break-words text-xs text-tertiary">{row.value}</code>
              </li>
            ))}
          </ul>
        </Panel>
      ))}
    </>
  )
}
