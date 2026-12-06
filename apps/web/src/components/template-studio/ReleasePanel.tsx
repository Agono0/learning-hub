'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  buildRelease,
  checkClaim,
  diffReleases,
  formatVersion,
  parseVersion,
  planRelease,
  bumpVersion,
  signStoredRelease,
  verifyStoredRelease,
  type ReleaseLevel,
} from '@learning-hub/core/template-package'
import type { StoredRelease } from '@learning-hub/core/template-editor'
import type { TemplateDocument } from '@learning-hub/core/template-doc'
import { Badge, Button, Callout, Panel, TextField } from '@/ui'
import { getTemplateChannelKey } from '@/lib/template-channel-key'
import { publishTemplateRelease, readAuthorHandle } from '@/lib/template-publish'
import './template-studio-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

type T = (key: string, params?: Record<string, string | number>) => string
const SHOWN = 12

/** Version strings read left to right even inside Arabic text. */
const Ver = ({ v }: { v: string }) => (
  <bdi dir="ltr" className="font-mono">
    {v}
  </bdi>
)

export function ReleasePanel({
  doc,
  releases,
  onRelease,
  blockedReason,
  onClose,
  onInstall,
  t,
  locale,
  now = Date.now,
}: {
  doc: TemplateDocument
  releases: StoredRelease[]
  onRelease: (r: StoredRelease) => void
  /** Set when the document has publish errors: creating a release is blocked (VTB-280). */
  blockedReason?: string | null
  onClose: () => void
  onInstall?: (r: StoredRelease) => void
  t: T
  locale?: string
  now?: () => number
}) {
  const last = releases[0] ?? null
  const plan = useMemo(
    () => planRelease(doc, last ? { version: last.version, doc: last.doc } : null),
    [doc, last],
  )
  const [version, setVersion] = useState(plan.suggested)
  const [touched, setTouched] = useState(false)
  useEffect(() => {
    if (!touched) setVersion(plan.suggested)
  }, [plan.suggested, touched])

  const prev = last ? parseVersion(last.version) : null
  const claim = checkClaim(prev, version, last ? diffReleases(last.doc, doc) : null)
  const minimum = (level: ReleaseLevel) =>
    prev && level !== 'none' ? formatVersion(bumpVersion(prev, level)) : (last?.version ?? '')
  const error = claim.ok
    ? null
    : t(`template.release.error.${claim.code}`, {
        version: claim.code === 'level-too-low' ? minimum(plan.level) : (last?.version ?? ''),
      })
  const label = (id: string) => doc.nodes[id]?.label ?? id.slice(0, 6)
  const fmt = (ms: number) =>
    new Intl.DateTimeFormat(locale || 'en', { dateStyle: 'medium', timeStyle: 'short' }).format(ms)

  const create = () => {
    if (!claim.ok) return
    const built = buildRelease(doc, version, now())
    if (!built.ok) return
    const release: StoredRelease = {
      version: built.pkg.manifest.version,
      createdAt: built.pkg.manifest.publishedAt,
      hash: built.pkg.manifest.files[0].hash,
      doc,
    }
    const key = getTemplateChannelKey()
    if (key) {
      const signature = signStoredRelease(release, key)
      if (signature) release.signature = signature
    }
    onRelease(release)
    setTouched(false)
  }

  /** Signed and verified against this device's channel key: true, false, or null when unsigned. */
  const signatureState = (r: StoredRelease): boolean | null => {
    if (!r.signature) return null
    const key = getTemplateChannelKey()
    if (!key) return null
    return verifyStoredRelease(r, key)
  }

  const [publishFor, setPublishFor] = useState<string | null>(null)
  const [handle, setHandle] = useState(() => readAuthorHandle())
  const [note, setNote] = useState('')
  const [publishing, setPublishing] = useState(false)
  const [publishNotice, setPublishNotice] = useState<{
    tone: 'success' | 'danger'
    text: string
  } | null>(null)

  const publish = async (r: StoredRelease) => {
    if (!handle.trim()) {
      setPublishNotice({ tone: 'danger', text: t('template.publish.handleRequired') })
      return
    }
    setPublishing(true)
    try {
      const res = await publishTemplateRelease(r, { authorHandle: handle.trim(), changelog: note })
      if (res.ok) {
        setPublishNotice({
          tone: 'success',
          text: t('template.publish.done', { channel: res.channelId, version: res.version }),
        })
        setPublishFor(null)
        setNote('')
      } else {
        setPublishNotice({
          tone: 'danger',
          text: t('template.publish.failed', {
            reason:
              res.message === 'handle-required'
                ? t('template.publish.handleRequired')
                : res.message,
          }),
        })
      }
    } catch (err) {
      setPublishNotice({
        tone: 'danger',
        text: t('template.publish.failed', {
          reason: writeFailureText(err, 'failure.what.change'),
        }),
      })
    } finally {
      setPublishing(false)
    }
  }

  return (
    <Panel
      title={t('template.release.title')}
      actions={
        <Button variant="ghost" onClick={onClose}>
          {t('template.release.close')}
        </Button>
      }
      data-testid="release-panel"
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <TextField
            label={t('template.release.version')}
            dir="ltr"
            value={version}
            error={error}
            hint={t('template.release.suggested', { version: plan.suggested })}
            onChange={(e) => {
              setTouched(true)
              setVersion(e.target.value)
            }}
          />
          {plan.first ? (
            <p className="text-sm text-tertiary">{t('template.release.first')}</p>
          ) : plan.noChanges ? (
            <Callout tone="neutral">
              {t('template.release.noChanges', { version: last?.version ?? '' })}
            </Callout>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <Badge tone={plan.level === 'major' ? 'warning' : 'neutral'}>
                  {t(`template.level.${plan.level}`)}
                </Badge>
                <span>{t('template.release.changes', { count: plan.diff?.total ?? 0 })}</span>
              </div>
              {plan.reasons.length > 0 && (
                <div className="space-y-1 text-sm">
                  <p>{t('template.release.needs', { level: t(`template.level.${plan.level}`) })}</p>
                  <ul className="list-disc space-y-0.5 ps-5 text-tertiary">
                    {plan.reasons.slice(0, 6).map((r, i) => (
                      <li key={i} dir="auto">
                        {t(`template.change.${r.change.kind}`)}: {label(r.change.id)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <ul className="space-y-0.5 text-xs text-tertiary" data-testid="release-changes">
                {plan.diff?.changes.slice(0, SHOWN).map((c, i) => (
                  <li key={i} dir="auto">
                    {t(`template.change.${c.kind}`)} · {label(c.id)}
                    {c.detail ? ` · ${c.detail}` : ''}
                  </li>
                ))}
                {(plan.diff?.total ?? 0) > SHOWN && (
                  <li>{t('template.release.more', { count: (plan.diff?.total ?? 0) - SHOWN })}</li>
                )}
              </ul>
            </div>
          )}
          <Button disabled={!claim.ok || plan.noChanges || Boolean(blockedReason)} onClick={create}>
            {t('template.release.create')}
          </Button>
          {blockedReason && <p className="text-xs text-danger-text">{blockedReason}</p>}
        </div>
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
            {t('template.release.history')}
          </h3>
          <div aria-live="polite" role="status">
            {publishNotice && <Callout tone={publishNotice.tone}>{publishNotice.text}</Callout>}
          </div>
          {releases.length === 0 ? (
            <p className="text-sm text-tertiary">{t('template.release.none')}</p>
          ) : (
            <ul className="space-y-1.5" data-testid="release-history">
              {releases.map((r) => {
                const sig = signatureState(r)
                const key = r.version + r.createdAt
                return (
                  <li
                    key={key}
                    className="panel-inset flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm"
                  >
                    <Ver v={r.version} />
                    {sig !== null && (
                      <Badge tone={sig ? 'success' : 'danger'}>
                        {t(sig ? 'template.release.signed' : 'template.release.signatureFailed')}
                      </Badge>
                    )}
                    <span className="text-xs text-tertiary">{fmt(r.createdAt)}</span>
                    {onInstall && (
                      <Button
                        variant="ghost"
                        className="!px-2 !py-1 !text-xs"
                        onClick={() => onInstall(r)}
                      >
                        {t('template.install.action')}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      className="!px-2 !py-1 !text-xs"
                      aria-expanded={publishFor === key}
                      onClick={() => {
                        setPublishNotice(null)
                        setPublishFor(publishFor === key ? null : key)
                      }}
                    >
                      {t('template.publish.action')}
                    </Button>
                    {publishFor === key && (
                      <div
                        className="w-full space-y-2 border-t border-neutral-200 dark:border-(--hub-border) pt-2"
                        data-testid="publish-form"
                      >
                        <TextField
                          label={t('template.publish.handle')}
                          value={handle}
                          onChange={(e) => setHandle(e.target.value)}
                        />
                        <TextField
                          label={t('template.publish.note')}
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                        />
                        <div className="flex gap-2">
                          <Button disabled={publishing} onClick={() => void publish(r)}>
                            {t('template.publish.submit')}
                          </Button>
                          <Button variant="ghost" onClick={() => setPublishFor(null)}>
                            {t('template.publish.cancel')}
                          </Button>
                        </div>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </Panel>
  )
}
