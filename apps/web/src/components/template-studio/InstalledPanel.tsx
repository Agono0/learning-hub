'use client'

import Link from 'next/link'
import React, { useState } from 'react'
import { Trash2 } from 'lucide-react'
import {
  compareVersions,
  diffReleases,
  mergeUpdate,
  parseVersion,
  withUpdate,
  type StoredInstall,
} from '@learning-hub/core/template-package'
import type { StoredDraft, StoredRelease } from '@learning-hub/core/template-editor'
import { Badge, Callout, IconButton, Panel, Button } from '@/ui'
import './template-studio-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string
const SHOWN = 8

const Ver = ({ v }: { v: string }) => (
  <bdi dir="ltr" className="font-mono">
    {v}
  </bdi>
)

/** The newest release of the draft this copy came from, when it is newer than the installed one. */
export function pendingRelease(s: StoredInstall, drafts: readonly StoredDraft[]) {
  const draft = drafts.find((d) => d.id === s.install.templateId)
  const latest = draft?.releases?.[0]
  const have = parseVersion(s.install.version)
  const next = latest ? parseVersion(latest.version) : null
  return latest && have && next && compareVersions(next, have) > 0 ? latest : null
}

export function InstalledPanel({
  installs,
  drafts,
  onChange,
  onApply,
  t,
  now = Date.now,
}: {
  installs: StoredInstall[]
  drafts: StoredDraft[]
  onChange: (next: StoredInstall[]) => void
  /** When the device store is reachable, applies the update there and returns the new copy. */
  onApply?: (s: StoredInstall, release: StoredRelease) => Promise<StoredInstall | null>
  t: T
  now?: () => number
}) {
  const [reviewing, setReviewing] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const apply = async (s: StoredInstall) => {
    const release = pendingRelease(s, drafts)
    if (!release) return
    if (onApply) {
      const updated = await onApply(s, release)
      if (!updated) {
        setNotice(t('template.install.failed', { reason: t('template.install.serverError') }))
        return
      }
      onChange(installs.map((x) => (x.id === s.id ? updated : x)))
      setReviewing(null)
      setNotice(t('template.install.applied', { version: release.version }))
      return
    }
    const r = mergeUpdate(s.install, { version: release.version, doc: release.doc })
    if (!r.ok) {
      setNotice(t('template.install.failed', { reason: r.message }))
      return
    }
    const updated = withUpdate(s, r.install, {
      from: s.install.version,
      to: release.version,
      at: now(),
      conflicts: r.conflicts,
    })
    onChange(installs.map((x) => (x.id === s.id ? updated : x)))
    setReviewing(null)
    setNotice(t('template.install.applied', { version: release.version }))
  }

  return (
    <Panel title={t('template.install.title')} data-testid="installed-panel">
      <div aria-live="polite" role="status">
        {notice && <Callout tone="success">{notice}</Callout>}
      </div>
      {installs.length === 0 ? (
        <p className="text-sm text-tertiary">{t('template.install.none')}</p>
      ) : (
        <ul className="space-y-2">
          {installs.map((s) => {
            const release = pendingRelease(s, drafts)
            const preview =
              release && reviewing === s.id
                ? mergeUpdate(s.install, { version: release.version, doc: release.doc })
                : null
            return (
              <li key={s.id} className="panel-inset space-y-2 p-3">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div dir="auto" className="truncate font-medium">
                      {s.install.doc.title}
                    </div>
                    <div className="text-xs text-tertiary">
                      {t('template.install.version', { version: s.install.version })}
                    </div>
                  </div>
                  {release ? (
                    <Button
                      variant="secondary"
                      aria-expanded={reviewing === s.id}
                      onClick={() => setReviewing(reviewing === s.id ? null : s.id)}
                    >
                      {t('template.install.review')}
                    </Button>
                  ) : (
                    <Badge tone="success">{t('template.install.upToDate')}</Badge>
                  )}
                  <Link
                    href={`/templates/learn?id=${encodeURIComponent(s.id)}`}
                    className="rounded-xl px-2 py-1 text-xs text-secondary hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)"
                  >
                    {t('template.learn.open')}
                  </Link>
                  <IconButton
                    label={t('template.install.remove')}
                    onClick={() => onChange(installs.filter((x) => x.id !== s.id))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                </div>
                {release && (
                  <p className="text-xs text-tertiary">
                    {t('template.install.available', { version: release.version })}
                  </p>
                )}
                {preview && preview.ok && release && (
                  <div
                    className="space-y-2 border-t border-neutral-200 dark:border-(--hub-border) pt-2 text-sm"
                    data-testid="update-preview"
                  >
                    <div className="flex items-center gap-2">
                      <Badge tone={preview.level === 'major' ? 'warning' : 'neutral'}>
                        {t(`template.level.${preview.level}`)}
                      </Badge>
                      <span>
                        <Ver v={s.install.version} /> → <Ver v={release.version} />
                      </span>
                    </div>
                    {preview.level === 'major' && <p>{t('template.install.major')}</p>}
                    <p>
                      {preview.conflicts.length > 0
                        ? t('template.install.conflicts', { count: preview.conflicts.length })
                        : t('template.install.noConflicts')}
                    </p>
                    {preview.install.movedByUpdate.length > s.install.movedByUpdate.length && (
                      <p>
                        {t('template.install.moved', {
                          count:
                            preview.install.movedByUpdate.length - s.install.movedByUpdate.length,
                        })}
                      </p>
                    )}
                    <ul className="space-y-0.5 text-xs text-tertiary">
                      {diffReleases(s.install.base, release.doc)
                        .changes.slice(0, SHOWN)
                        .map((c, i) => (
                          <li key={i} dir="auto">
                            {t(`template.change.${c.kind}`)} ·{' '}
                            {release.doc.nodes[c.id]?.label ?? c.id.slice(0, 6)}
                          </li>
                        ))}
                    </ul>
                    <Button onClick={() => void apply(s)}>{t('template.install.apply')}</Button>
                  </div>
                )}
                {preview && !preview.ok && (
                  <Callout tone="danger">
                    {t('template.install.failed', { reason: preview.message })}
                  </Callout>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}
