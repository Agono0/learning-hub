'use client'

/**
 * The file you share (MKT-306).
 *
 * A person about to send a design away should see what the file says about itself before it
 * leaves: the name, the author label, the licence, the version and the app that wrote it. The
 * panel also says what is not in the file, because "no device state" is only believable when the
 * number of fields that were checked is on the screen, and whether two exports came out identical,
 * because a file that changes between exports is not something to hand to another person.
 */
import React from 'react'
import { DEVICE_STATE_KEYS } from '@learning-hub/core/design-systems/export-meta'
import { Panel } from '@/ui'
import './marketplace-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

/** The shape POST /api/designs with action "export" returns. */
export interface ExportFacts {
  file: { filename: string; content: string }
  shareString: string | null
  metadata: {
    name: string
    author: string
    license: string
    version: number
    appVersion: string
  }
  /** Device state fields the export found and dropped. Empty for a validated design. */
  deviceState: string[]
  identical: boolean
}

export function ExportMetaPanel({ t, facts }: { t: T; facts: ExportFacts | null }) {
  if (!facts) return null
  const { metadata } = facts
  return (
    <Panel title={t('design.export.title')}>
      <p className="text-sm text-secondary">{t('design.export.intro')}</p>
      <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
        <div>
          <dt className="text-secondary">{t('design.export.file')}</dt>
          <dd className="font-mono" dir="ltr">
            {facts.file.filename}
          </dd>
        </div>
        <div>
          <dt className="text-secondary">{t('design.field.name')}</dt>
          <dd dir="auto">{metadata.name}</dd>
        </div>
        <div>
          <dt className="text-secondary">{t('design.field.author')}</dt>
          <dd dir="auto">{metadata.author}</dd>
        </div>
        <div>
          <dt className="text-secondary">{t('design.field.license')}</dt>
          <dd>{t(`marketplace.license.${metadata.license}`)}</dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-secondary">
        {t('design.export.version', { v: metadata.version })}
        {' · '}
        {t('design.export.appVersion', { v: metadata.appVersion })}
      </p>
      <p className="text-xs text-secondary">
        {facts.deviceState.length === 0
          ? t('design.export.clean', { n: DEVICE_STATE_KEYS.length })
          : t('design.export.removed', { keys: facts.deviceState.join(', ') })}
      </p>
      <p className="text-xs text-secondary">
        {facts.identical ? t('design.export.identical') : t('design.export.notIdentical')}
      </p>
    </Panel>
  )
}
