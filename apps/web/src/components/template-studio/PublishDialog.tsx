'use client'

/**
 * Publish dialog (spec 49, VTB-430). The last review before a release leaves this device. It runs
 * the readiness checks on every change, shows exactly what will be published in words, asks for a
 * second confirmation before link access, asks the creator to confirm rights and no personal data,
 * and can dry-run the package the way a learner device would. Nothing here publishes on its own:
 * the parent's `onPublish` runs only when the creator presses the button, and the button stays
 * disabled while any error stands.
 *
 * States: review (checks shown, ready or blocked), publishing (busy), published, failed (with a
 * retry that keeps every choice).
 */
import React, { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  CHANGE_NOTE_MAX,
  TEMPLATE_APP_VERSION,
  dryRunRelease,
  evaluatePublish,
  type ChecklistItem,
  type DryRunResult,
  type PublishVisibility,
} from '@learning-hub/core/template-package'
import type { StoredRelease } from '@learning-hub/core/template-editor'
import { widgetKinds } from '@learning-hub/core/template-runtime'
import { Button, Callout, TextField, Toggle } from '@/ui'
import { FocusTrap } from '@/ui/FocusTrap'
import { useModalOverlay } from '@/lib/modal-overlay'
import { NeedsList } from '@/components/template-runtime/NeedsList'
import './template-studio-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

export type PublishOutcome =
  { ok: true; channelId: string; version: number } | { ok: false; reason: string }

export interface PublishChoices {
  handle: string
  note: string
  visibility: PublishVisibility
  /** Set when the creator confirmed rights and no personal data. */
  rightsConfirmedAt: number
  /** True when the creator gave the second confirmation for link access. */
  linkConfirmed: boolean
}

export interface PublishDialogProps {
  release: StoredRelease
  /** True when an earlier release exists, so a change note is expected. */
  hasPreviousRelease: boolean
  /** Visibility the template's channel already has, or null when it was never published. */
  currentVisibility: PublishVisibility | null
  initialHandle: string
  onPublish: (choices: PublishChoices) => Promise<PublishOutcome>
  onClose: () => void
  t: T
  now?: () => number
}

const kb = (bytes: number): string => (Math.max(1, Math.round(bytes / 102.4)) / 10).toFixed(1)

function itemText(t: T, i: ChecklistItem): string {
  return t(`l11d.check.${i.code}`, i.params)
}

export function PublishDialog({
  release,
  hasPreviousRelease,
  currentVisibility,
  initialHandle,
  onPublish,
  onClose,
  t,
  now = Date.now,
}: PublishDialogProps) {
  const headingId = useId()
  const ref = useRef<HTMLElement>(null)
  useModalOverlay(ref, true)
  useEffect(() => {
    ref.current?.focus()
  }, [])

  const [handle, setHandle] = useState(initialHandle)
  const [note, setNote] = useState('')
  const [visibility, setVisibility] = useState<PublishVisibility>(currentVisibility ?? 'invite')
  const [rights, setRights] = useState(false)
  const [linkOk, setLinkOk] = useState(false)
  const [phase, setPhase] = useState<'review' | 'publishing' | 'published' | 'failed'>('review')
  const [result, setResult] = useState<PublishOutcome | null>(null)
  const [dry, setDry] = useState<DryRunResult | null>(null)

  const evaluation = useMemo(
    () =>
      evaluatePublish({
        doc: release.doc,
        version: release.version,
        visibility,
        currentVisibility,
        rightsConfirmed: rights,
        linkConfirmed: linkOk,
        changeNote: note,
        hasPreviousRelease,
        kinds: widgetKinds,
        appVersion: TEMPLATE_APP_VERSION,
      }),
    [release, visibility, currentVisibility, rights, linkOk, note, hasPreviousRelease],
  )

  const busy = phase === 'publishing'
  const handleMissing = handle.trim() === ''
  const canPress = evaluation.canPublish && !handleMissing && !busy && phase !== 'published'

  const chooseVisibility = (next: PublishVisibility) => {
    setVisibility(next)
    // Changing the choice always asks again: the second confirmation never carries over.
    setLinkOk(false)
  }

  const runDry = () => {
    setDry(dryRunRelease(release.doc, release.version, TEMPLATE_APP_VERSION, now()))
  }

  const publish = async () => {
    if (!canPress) return
    setPhase('publishing')
    try {
      const outcome = await onPublish({
        handle: handle.trim(),
        note: note.trim(),
        visibility,
        rightsConfirmedAt: now(),
        linkConfirmed: linkOk,
      })
      setResult(outcome)
      setPhase(outcome.ok ? 'published' : 'failed')
    } catch {
      // A throw here is a call that never answered, not a typed refusal, so the person reads the
      // catalog's own sentence for it. The error's message can be a fragment of a server page.
      setResult({ ok: false, reason: t('l11d.publish.retry') })
      setPhase('failed')
    }
  }

  const summary = evaluation.summary

  return (
    <FocusTrap>
      <section
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        aria-busy={busy}
        data-testid="publish-dialog"
        data-phase={phase}
        data-ready={evaluation.canPublish ? 'yes' : 'no'}
        className="w-full space-y-4 rounded-[20px] border border-neutral-200 bg-white p-4 dark:border-(--hub-border) dark:bg-(--hub-panel)"
        onKeyDown={(e) => {
          if (e.key === 'Escape' && !busy) onClose()
        }}
      >
        <h3 id={headingId} className="text-base font-semibold">
          {t('l11d.publish.title')}
        </h3>
        <p className="text-sm text-secondary">{t('l11d.publish.intro')}</p>

        <div aria-live="polite" role="status" data-testid="publish-status">
          {phase === 'published' && result?.ok && (
            <Callout tone="success">
              {t('l11d.publish.published', {
                version: release.version,
                channel: result.channelId,
              })}
            </Callout>
          )}
          {phase === 'failed' && result && !result.ok && (
            <Callout tone="danger">{t('l11d.publish.failed', { reason: result.reason })}</Callout>
          )}
          {phase === 'review' && (
            <p
              className={`text-sm ${evaluation.errors.length > 0 ? 'text-danger-text' : 'text-secondary'}`}
              role="status"
              data-testid="publish-verdict"
            >
              {evaluation.errors.length > 0
                ? t('l11d.publish.blocked', { count: evaluation.errors.length })
                : t('l11d.publish.ready')}
            </p>
          )}
        </div>

        {summary && (
          <dl
            className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm"
            data-testid="publish-summary"
          >
            <dt className="text-tertiary">{t('l11d.publish.version')}</dt>
            <dd>
              <bdi dir="ltr" className="font-mono">
                {summary.version}
              </bdi>
            </dd>
            <dt className="text-tertiary">{t('l11d.publish.size')}</dt>
            <dd>
              {t('l11d.publish.sizeValue', { kb: kb(summary.size), files: summary.fileCount })}
            </dd>
            <dt className="text-tertiary">{t('l11d.publish.languages')}</dt>
            <dd>
              <bdi dir="ltr">{summary.languages.join(', ')}</bdi>
            </dd>
          </dl>
        )}

        {summary && <NeedsList needs={summary.needs} t={t} />}

        {evaluation.items.length > 0 && (
          <ul className="space-y-1 text-sm" data-testid="publish-checks">
            {evaluation.items.map((i, n) => (
              <li
                key={`${i.code}-${n}`}
                dir="auto"
                data-severity={i.severity}
                className={i.severity === 'error' ? 'text-danger-text' : 'text-secondary'}
              >
                {itemText(t, i)}
              </li>
            ))}
          </ul>
        )}

        <fieldset className="space-y-2" disabled={busy}>
          <legend className="text-sm font-semibold">{t('l11d.publish.visibility')}</legend>
          {(['invite', 'link'] as const).map((v) => (
            <label
              key={v}
              className="flex min-h-11 items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11"
            >
              <input
                type="radio"
                name="publish-visibility"
                value={v}
                checked={visibility === v}
                onChange={() => chooseVisibility(v)}
              />
              <span>{t(`l11d.publish.visibility.${v}`)}</span>
            </label>
          ))}
          {evaluation.needsLinkConfirmation && (
            <div className="space-y-2" data-testid="publish-link-confirm">
              <Callout tone="warning">{t('l11d.publish.linkWarning')}</Callout>
              <Toggle checked={linkOk} onChange={setLinkOk} label={t('l11d.publish.linkConfirm')} />
            </div>
          )}
        </fieldset>

        <TextField
          label={t('l11d.publish.handle')}
          value={handle}
          dir="ltr"
          disabled={busy}
          onChange={(e) => setHandle(e.target.value)}
        />
        <TextField
          label={t('l11d.publish.noteLabel')}
          hint={t('l11d.publish.noteHint', { count: note.length ?? 0, limit: CHANGE_NOTE_MAX })}
          value={note}
          disabled={busy}
          onChange={(e) => setNote(e.target.value)}
        />

        <Toggle
          checked={rights}
          onChange={setRights}
          label={t('l11d.publish.rights')}
          disabled={busy}
        />

        <div aria-live="polite" role="status" data-testid="publish-dry-run">
          {dry?.ok && dry.installable.ok && (
            <Callout tone="success">
              {t('l11d.publish.dryRunOk', { kb: kb(dry.size), hash: dry.hash.slice(0, 12) })}
            </Callout>
          )}
          {dry?.ok && !dry.installable.ok && (
            <Callout tone="warning">{t('l11d.publish.dryRunUpdate')}</Callout>
          )}
          {dry && !dry.ok && (
            <Callout tone="danger">
              {t('l11d.publish.dryRunFailed', { stage: dry.failed, message: dry.message })}
            </Callout>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void publish()} disabled={!canPress} aria-disabled={!canPress}>
            {busy
              ? t('l11d.publish.publishing')
              : phase === 'failed'
                ? t('l11d.publish.retry')
                : t('l11d.publish.confirm')}
          </Button>
          <Button variant="ghost" onClick={runDry} disabled={busy}>
            {t('l11d.publish.dryRun')}
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {t('l11d.publish.cancel')}
          </Button>
        </div>
      </section>
    </FocusTrap>
  )
}
