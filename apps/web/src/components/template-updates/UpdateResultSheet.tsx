'use client'

/**
 * What an update did, and the conflicts it left for the learner (VTB-511). The sheet opens after an
 * apply: counts of changed pages, added items, moved items and hidden old values, then each
 * conflict with both versions. "Keep mine" is the default and is already true of the copy; "take
 * the new one" applies at once and can be undone for 30 days (the pre-update snapshot in VTB-530).
 */
import React, { useState } from 'react'
import { Badge, Button, Callout, Panel } from '@/ui'
import type { TemplateDocument } from '@learning-hub/core/template-doc'
import type { InstalledTemplate, MergeConflict } from '@learning-hub/core/template-package/merge'
import type { UpdateResultSummary } from '@learning-hub/core/template-package/conflicts'
import { SNAPSHOT_RETENTION_DAYS } from '@learning-hub/core/template-package/snapshot'
import './template-updates-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

const shown = (value: unknown): string => {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return JSON.stringify(value).slice(0, 80)
}

export function UpdateResultSheet({
  install,
  version,
  creatorDoc,
  conflicts,
  summary,
  resolved,
  onTakeNew,
  onUndo,
  onClose,
  t,
}: {
  install: InstalledTemplate
  /** The version the update took the copy to; the sheet describes that update, not the current copy. */
  version: string
  creatorDoc: TemplateDocument
  conflicts: MergeConflict[]
  summary: UpdateResultSummary
  /** nodeId\0field to the learner's choice; anything absent is "keep mine". */
  resolved: Record<string, 'mine' | 'theirs'>
  onTakeNew: (conflict: MergeConflict) => void
  onUndo: (conflict: MergeConflict) => void
  onClose: () => void
  t: T
}) {
  const [openKey, setOpenKey] = useState<string | null>(null)
  const key = (c: MergeConflict) => `${c.nodeId}\u0000${c.field}`
  return (
    <Panel
      title={t('template.updates.result.title', { version })}
      actions={
        <Button variant="ghost" onClick={onClose}>
          {t('template.updates.close')}
        </Button>
      }
      data-testid="update-result"
    >
      <ul className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4" data-testid="result-counts">
        <li>
          <span className="block text-xs text-tertiary">{t('template.updates.result.pages')}</span>
          <bdi dir="ltr">{summary.pagesChanged}</bdi>
        </li>
        <li>
          <span className="block text-xs text-tertiary">{t('template.updates.result.added')}</span>
          <bdi dir="ltr">{summary.itemsAdded}</bdi>
        </li>
        <li>
          <span className="block text-xs text-tertiary">{t('template.updates.result.moved')}</span>
          <bdi dir="ltr">{summary.moved}</bdi>
        </li>
        <li>
          <span className="block text-xs text-tertiary">{t('template.updates.result.hidden')}</span>
          <bdi dir="ltr">{summary.hiddenOldValues}</bdi>
        </li>
      </ul>
      {conflicts.length === 0 ? (
        <Callout tone="success">{t('template.updates.result.none')}</Callout>
      ) : (
        <div className="space-y-2">
          <p className="text-sm">
            {t('template.updates.result.conflicts', { count: conflicts.length })}
          </p>
          <ul className="space-y-2" data-testid="conflict-list">
            {conflicts.map((c) => {
              const k = key(c)
              const choice = resolved[k] ?? 'mine'
              const label = creatorDoc.nodes[c.nodeId]?.label ?? c.nodeId.slice(0, 8)
              return (
                <li key={k} className="panel-inset space-y-2 p-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={choice === 'theirs' ? 'accent' : 'neutral'}>
                      {t(
                        choice === 'theirs'
                          ? 'template.updates.conflict.tookNew'
                          : 'template.updates.conflict.keepMine',
                      )}
                    </Badge>
                    <span dir="auto">{label}</span>
                    <span className="text-xs text-tertiary" dir="ltr">
                      {c.field}
                    </span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <span className="block text-xs text-tertiary">
                        {t('template.updates.conflict.mine')}
                      </span>
                      <bdi dir="auto">{shown(c.learner)}</bdi>
                    </div>
                    <div>
                      <span className="block text-xs text-tertiary">
                        {t('template.updates.conflict.new')}
                      </span>
                      <bdi dir="auto">{shown(c.creator)}</bdi>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {choice === 'mine' ? (
                      <Button
                        variant="secondary"
                        onClick={() => onTakeNew(c)}
                        data-testid="take-new"
                      >
                        {t('template.updates.conflict.takeNew')}
                      </Button>
                    ) : (
                      <Button variant="ghost" onClick={() => onUndo(c)} data-testid="undo-take">
                        {t('template.updates.conflict.undo')}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      aria-expanded={openKey === k}
                      onClick={() => setOpenKey(openKey === k ? null : k)}
                    >
                      {t('template.updates.conflict.details')}
                    </Button>
                  </div>
                  {openKey === k && (
                    <p className="text-xs text-tertiary">
                      {t('template.updates.conflict.undoHint', { days: SNAPSHOT_RETENTION_DAYS })}
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </Panel>
  )
}
