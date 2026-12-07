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
import React, { useEffect, useId, useRef, type ReactNode } from 'react'
import { Button, Callout } from '@/ui'
import { FocusTrap } from '@/ui/FocusTrap'
import { useModalOverlay } from '@/lib/modal-overlay'
import {
  checkInstallable,
  currentAppOffer,
  TEMPLATE_APP_VERSION,
  type ContentMapping,
  type Licence,
  type RecipientLevel,
  type ReleaseNeeds,
} from '@learning-hub/core/template-package'
import { NeedsList } from './NeedsList'
import { NeedsMapping, type DeckOption } from './NeedsMapping'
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
  /** What the release needs (VTB-420). Shown before install; absent for callers that do not know. */
  needs?: ReleaseNeeds
  /** The learner's own decks, offered when mapping the content the template names. */
  decks?: readonly DeckOption[]
  /** The deck read failed. The mapping field says so instead of offering an empty list. */
  decksError?: unknown
  onRetryDecks?: () => void
  mapping?: ContentMapping
  onMappingChange?: (next: ContentMapping) => void
  onConfirm: () => void
  onCancel: () => void
  onOpenExisting?: (id: string) => void
  /**
   * What the reader is about to apply, drawn before the Install button. A template decides the look of
   * every page in the workspace and this sheet is the last screen before that happens, so the caller
   * renders the template here rather than describing it (#2584). The node carries its own heading and
   * words, so this sheet adds no copy of its own.
   */
  preview?: ReactNode
  t: T
}

export function InstallSheet({
  title,
  level,
  licence,
  status = 'idle',
  existingId = null,
  needs,
  decks = [],
  decksError,
  onRetryDecks,
  mapping = {},
  onMappingChange,
  onConfirm,
  onCancel,
  onOpenExisting,
  preview,
  t,
}: InstallSheetProps) {
  const headingId = useId()
  const sheetRef = useRef<HTMLElement>(null)
  const busy = status === 'saving'
  // The sheet says it is modal, so it has to be: the trap keeps Tab inside it and the
  // overlay effects mark the page behind it inert and stop it scrolling.
  useModalOverlay(sheetRef, true)
  useEffect(() => {
    sheetRef.current?.focus()
  }, [])
  // VTB-420 rule 6: an app that lacks a needed widget or version does not install a broken copy.
  const fit = needs ? checkInstallable(needs, currentAppOffer(TEMPLATE_APP_VERSION)) : null
  const updateApp = fit && !fit.ok ? fit.missing : null
  const missingNames = updateApp
    ? [
        ...(updateApp.appVersion ? [updateApp.appVersion] : []),
        ...updateApp.widgets,
        ...updateApp.dataSources,
        ...updateApp.capabilities,
      ].join(', ')
    : ''
  const canInstall = level !== 'view' && status !== 'duplicate' && !updateApp

  // The sheet renders where the template was chosen, but it takes focus, keeps Tab inside, and
  // marks the page behind it inert (`useModalOverlay` above), so it is a modal dialog and says so.
  // Without `aria-modal` the page really is inert and a screen reader user is never told: their
  // virtual cursor is free to walk into content they cannot reach. The trap is the dialog's root,
  // so the attribute lands on the section (the same shape `FirstRunScreen` and `TagPane` use).
  return (
    <FocusTrap
      as="section"
      nodeRef={sheetRef}
      active
      onEscape={() => {
        if (!busy) onCancel()
      }}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      aria-busy={busy}
      data-testid="install-sheet"
      data-level={level}
      data-status={status}
      className="space-y-4 rounded-[20px] border border-neutral-200 bg-white p-4 dark:border-(--hub-border) dark:bg-(--hub-panel)"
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

      {needs && <NeedsList needs={needs} t={t} />}
      {needs && !updateApp && onMappingChange && (
        <NeedsMapping
          content={needs.content}
          decks={decks}
          decksError={decksError}
          onRetryDecks={onRetryDecks}
          mapping={mapping}
          onChange={onMappingChange}
          t={t}
        />
      )}

      {preview}

      {updateApp && (
        <div data-testid="install-update-app">
          <Callout tone="warning">
            <p>{t('l11d.install.updateApp')}</p>
            <p dir="auto" className="text-xs">
              {t('l11d.install.updateAppMissing', { missing: missingNames })}
            </p>
          </Callout>
        </div>
      )}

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
    </FocusTrap>
  )
}
