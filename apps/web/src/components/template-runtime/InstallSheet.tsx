'use client'

/**
 * The install sheet a recipient sees before a template becomes an installed copy (spec 49,
 * VTB-440 rules 1 to 3 and 7). It shows what the recipient may do (VTB-435), the licence line as
 * the creator stated it, and what installing creates. It never installs on its own: the parent
 * runs the save when the recipient presses Install.
 *
 * States: idle (ready), saving (busy, the button is disabled), error (the save failed or was
 * refused), duplicate (already installed here, with a link to the copy), view-only (nothing can
 * be installed, so the only action is to close).
 */
import React, { useEffect, useId, useRef } from 'react'
import { Button, Callout } from '@/ui'
import type { Licence, RecipientLevel } from '@learning-hub/core/template-package'
import './template-runtime-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

export type InstallSheetStatus = 'idle' | 'saving' | 'error' | 'duplicate'

export interface InstallSheetProps {
  /** Title of the template, shown as text (direction chosen by the browser). */
  title: string
  /** The recipient's level from the link or invite. */
  level: RecipientLevel
  /** The licence the creator stated, or null when none was stated. */
  licence: Licence | null
  status?: InstallSheetStatus
  /** Id of the copy already installed on this device, when status is `duplicate`. */
  existingId?: string | null
  onConfirm: () => void
  onCancel: () => void
  onOpenExisting?: (id: string) => void
  t: T
}

export function InstallSheet({
  title,
  level,
  licence,
  status = 'idle',
  existingId = null,
  onConfirm,
  onCancel,
  onOpenExisting,
  t,
}: InstallSheetProps) {
  const headingId = useId()
  const sheetRef = useRef<HTMLElement>(null)
  const busy = status === 'saving'
  useEffect(() => {
    sheetRef.current?.focus()
  }, [])
  const canInstall = level !== 'view' && status !== 'duplicate'

  // A panel in the studio's own page flow, not an overlay: it covers nothing, so it is a labelled
  // section and does not claim the page behind it is gone. It does take focus itself once on mount
  // (the `tabIndex={-1}` below and the effect above), which is a convenience for the person who just
  // asked for it - not a trap, and not a modality claim.
  return (
    <section
      ref={sheetRef}
      tabIndex={-1}
      aria-labelledby={headingId}
      aria-busy={busy}
      data-testid="install-sheet"
      data-level={level}
      data-status={status}
      className="space-y-4 rounded-[20px] border border-neutral-200 bg-white p-4 dark:border-(--hub-border) dark:bg-(--hub-panel)"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !busy) onCancel()
      }}
    >
      <h2 id={headingId} dir="auto" className="text-base font-semibold">
        {t('template.install.sheetTitle')}
      </h2>
      <p dir="auto" className="font-medium">
        {title}
      </p>

      <p dir="auto" className="text-sm text-secondary" data-testid="install-level">
        {t(`template.recipient.${level}`)}
      </p>

      <div className="space-y-1">
        <h3 className="text-sm font-semibold">{t('template.install.licence')}</h3>
        {licence ? (
          <>
            <p dir="auto" className="text-sm" data-testid="install-licence">
              {t(`template.licence.${licence.kind}`)}
            </p>
            {licence.text && (
              <div className="text-sm text-secondary">
                <span className="font-medium">{t('template.licence.note')}: </span>
                <span dir="auto">{licence.text}</span>
              </div>
            )}
          </>
        ) : (
          <p className="text-sm text-tertiary" data-testid="install-licence">
            {t('template.install.noLicence')}
          </p>
        )}
      </div>

      <p className="text-xs text-tertiary">{t('template.install.creates')}</p>

      {level === 'view' && <Callout tone="neutral">{t('template.install.viewOnly')}</Callout>}

      {status === 'duplicate' && (
        <Callout tone="neutral">
          <p>{t('template.install.duplicate')}</p>
          {existingId && onOpenExisting && (
            <Button onClick={() => onOpenExisting(existingId)}>
              {t('template.install.openExisting')}
            </Button>
          )}
        </Callout>
      )}

      {status === 'error' && <Callout tone="danger">{t('template.install.saveFailed')}</Callout>}

      <div className="flex flex-wrap gap-2">
        {canInstall && (
          <Button onClick={onConfirm} disabled={busy} aria-disabled={busy}>
            {busy ? t('template.install.saving') : t('template.install.confirm')}
          </Button>
        )}
        <Button onClick={onCancel} disabled={busy}>
          {t('template.install.close')}
        </Button>
      </div>
    </section>
  )
}
