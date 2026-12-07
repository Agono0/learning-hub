'use client'

/**
 * The workspace creation dialog with the region picker (spec 11.18, PRM-221).
 *
 * The picker appears when more than one region is available, shows every region with its status
 * rather than hiding the ones that cannot be picked, states in one sentence that the choice is
 * permanent for the life of the workspace, and sends the choice with the name so the route records
 * it. The rules come from `@learning-hub/core/regions`, not from a copy here.
 */
import React, { useRef, useState } from 'react'
import {
  choosableRegions,
  DEFAULT_REGION,
  pickerVisible,
  REGIONS,
} from '@learning-hub/core/regions/index'
import { Button, Callout } from '@/ui'
import { FocusTrap } from '@/ui/FocusTrap'
import { useModalOverlay } from '@/lib/modal-overlay'
import { apiSend, HubApiError } from '@/lib/transport'
import { MAX_WORKSPACES } from '@learning-hub/core/workspaces'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l5-security-vault'

/**
 * What the dialog says when the create is refused. A cap is not a transient failure: it is a fact
 * about the account with a remedy, so it gets its own sentence with the number in it, taken from
 * `MAX_WORKSPACES` rather than written into the copy. Every other refusal keeps the retry sentence.
 */
export function createFailureCopy(
  error: unknown,
  t: (key: string, vars?: Record<string, string | number>) => string,
): string {
  const code = error instanceof HubApiError ? error.code : undefined
  return code === 'workspace_limit'
    ? t('residency.create.limit', { limit: String(MAX_WORKSPACES) })
    : t('residency.create.failed')
}

interface Props {
  locale?: string
  onCreated: (workspace: { id: string; region: string }) => void
  onClose: () => void
}

export function WorkspaceRegionDialog({ locale, onCreated, onClose }: Props) {
  const { t } = useAppTranslator(locale)
  const [name, setName] = useState('')
  const [region, setRegion] = useState<string>(DEFAULT_REGION)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const rows = choosableRegions(null)
  const showPicker = pickerVisible()
  const rootRef = useRef<HTMLDivElement | null>(null)
  useModalOverlay(rootRef, true)

  const submit = async () => {
    if (!name.trim()) {
      setError(t('residency.create.nameRequired'))
      return
    }
    setBusy(true)
    setError(null)
    try {
      const res = await apiSend<{ workspace: { id: string; region?: string } }>(
        '/api/workspaces',
        'POST',
        { action: 'create', name: name.trim(), region: showPicker ? region : undefined },
      )
      onCreated({ id: res.workspace.id, region: res.workspace.region ?? region })
    } catch (error) {
      setError(createFailureCopy(error, t))
    } finally {
      setBusy(false)
    }
  }

  return (
    <FocusTrap
      nodeRef={rootRef}
      // Escape keeps the dialog open while a create is in flight: the Cancel button is disabled
      // then too, and closing mid-request would leave the person without the answer.
      onEscape={busy ? undefined : onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="region-dialog-title"
        className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/90 p-5 shadow-xl backdrop-blur dark:bg-slate-900/90"
      >
        <h2
          id="region-dialog-title"
          className="text-base font-medium text-slate-900 dark:text-white"
        >
          {t('residency.create.title')}
        </h2>
        <label className="mt-4 block text-sm text-slate-700 dark:text-white/70">
          {t('residency.create.name')}
          <input
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-white/10 dark:bg-white/5 dark:text-white"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </label>

        {showPicker ? (
          <fieldset className="mt-4">
            <legend className="text-sm text-slate-700 dark:text-white/70">
              {t('residency.create.region')}
            </legend>
            <div className="mt-2 flex flex-col gap-2">
              {REGIONS.map((r) => {
                const allowed = rows.find((c) => c.code === r.code)?.allowed ?? false
                return (
                  <label
                    key={r.code}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2 text-sm ${
                      allowed
                        ? 'border-slate-300 text-slate-900 dark:border-white/10 dark:text-white'
                        : 'border-slate-200 text-slate-400 dark:border-white/5 dark:text-white/30'
                    }`}
                  >
                    <input
                      type="radio"
                      name="region"
                      value={r.code}
                      checked={region === r.code}
                      disabled={!allowed}
                      onChange={() => setRegion(r.code)}
                    />
                    <span>
                      {t(r.labelKey)} <span className="font-mono text-xs">({r.code})</span>
                    </span>
                    {!allowed ? (
                      <span className="ms-auto text-xs">{t('residency.status.unavailable')}</span>
                    ) : null}
                  </label>
                )
              })}
            </div>
          </fieldset>
        ) : null}

        {showPicker ? (
          <Callout tone="warning" title={t('residency.fixed.title')}>
            {t('residency.create.permanent')}
          </Callout>
        ) : null}

        {error ? (
          <p role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {t('residency.create.cancel')}
          </Button>
          <Button onClick={() => void submit()} disabled={busy}>
            {t('residency.create.submit')}
          </Button>
        </div>
      </div>
    </FocusTrap>
  )
}
