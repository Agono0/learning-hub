'use client'

/**
 * What a template needs, in plain words (spec 49, VTB-420 rule 3). Shown in the publish dialog
 * before a release leaves the device and on the install sheet before a copy is made. It lists
 * the app version, how many kinds of widgets and data values the template uses, and what it is
 * allowed to do. Content references are asked about separately (NeedsMapping).
 */
import React from 'react'
import type { ReleaseNeeds } from '@learning-hub/core/template-package'
import './template-runtime-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

export function NeedsList({ needs, t }: { needs: ReleaseNeeds; t: T }) {
  const nothing =
    needs.dataSources.length === 0 &&
    needs.capabilities.length === 0 &&
    needs.content.length === 0
  return (
    <div className="space-y-1" data-testid="needs-list">
      <h4 className="text-sm font-semibold">{t('l11d.needs.title')}</h4>
      <ul className="list-disc space-y-0.5 ps-5 text-sm text-secondary">
        <li>
          <bdi dir="ltr">{t('l11d.needs.appVersion', { version: needs.appVersion })}</bdi>
        </li>
        <li>{t('l11d.needs.widgets', { count: needs.widgets.length })}</li>
        {needs.dataSources.length > 0 && (
          <li>{t('l11d.needs.sources', { count: needs.dataSources.length })}</li>
        )}
        {needs.capabilities.map((c) => (
          <li key={c}>{t(`l11d.cap.${c}`)}</li>
        ))}
      </ul>
      {nothing && <p className="text-xs text-tertiary">{t('l11d.needs.none')}</p>}
    </div>
  )
}
