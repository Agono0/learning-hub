'use client'

/**
 * Recovery key dialog (spec 27, ENC-060 rules 4 and 5). The key is shown once as a grouped string with a
 * copy action, a print action and an "I saved this key" checkbox. Closing without the checkbox is allowed
 * and reports `confirmed: false`, so the vault settings can show the warning. The component holds no key
 * of its own: the caller passes the display string and forgets it once the dialog closes. The key and the
 * file-like parts stay left to right inside a mirrored layout.
 */
import React, { useState } from 'react'
import { Button, Callout, Modal } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { writeClipboardText } from '@/lib/clipboard'
import '@/ui/lane-catalogs/subsets/src-components--a8-vault-keys'

export interface RecoveryKeyDialogProps {
  open: boolean
  /** The grouped display string from `generateRecoveryKey`. */
  recoveryKey: string
  locale?: string
  /** Called when the dialog closes. `confirmed` is the state of the checkbox. */
  onClose: (result: { confirmed: boolean }) => void
  /** Print action. Defaults to the browser print dialog. */
  onPrint?: () => void
  /** Copy action. Defaults to the clipboard. Rejects when copying fails. */
  onCopy?: (text: string) => Promise<void>
  /**
   * What this key does not protect, in the caller's words. The caller knows where the vault is
   * kept; this dialog does not. Rendered right under the key, because that is where a person
   * decides what the key is worth.
   */
  limit?: string
}

export function RecoveryKeyDialog({
  open,
  recoveryKey,
  locale,
  onClose,
  onPrint,
  onCopy,
  limit,
}: RecoveryKeyDialogProps) {
  const { t, dir } = useAppTranslator(locale)
  const [saved, setSaved] = useState(false)
  const [copy, setCopy] = useState<'idle' | 'done' | 'failed'>('idle')

  const close = () => {
    const confirmed = saved
    setSaved(false)
    setCopy('idle')
    onClose({ confirmed })
  }

  const doCopy = async () => {
    try {
      const write =
        onCopy ??
        ((text: string) =>
          writeClipboardText(text).then((ok) => {
            if (!ok) throw new Error()
          }))
      await write(recoveryKey)
      setCopy('done')
    } catch {
      setCopy('failed')
    }
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title={t('vaultkeys.recovery.title')}
      description={t('vaultkeys.recovery.description')}
      dir={dir}
      role="alertdialog"
      dismissOnBackdrop={false}
      footer={
        <>
          {!saved && (
            <Button variant="ghost" onClick={close}>
              {t('vaultkeys.recovery.closeAnyway')}
            </Button>
          )}
          <Button onClick={close} disabled={!saved}>
            {t('vaultkeys.recovery.done')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div
          className="rounded-2xl border border-neutral-200 bg-neutral-900/5 dark:border-white/10 dark:bg-white/5 p-4"
          data-recovery-card
          aria-label={t('vaultkeys.recovery.cardTitle')}
        >
          <p className="text-xs text-tertiary">{t('vaultkeys.recovery.keyLabel')}</p>
          <code
            dir="ltr"
            className="mt-2 block select-all break-all font-mono text-lg tracking-wider text-strong"
          >
            {recoveryKey}
          </code>
        </div>
        {limit ? (
          <p className="text-sm text-secondary" data-recovery-limit>
            {limit}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={doCopy}>
            {copy === 'done' ? t('vaultkeys.recovery.copied') : t('vaultkeys.recovery.copy')}
          </Button>
          <Button variant="secondary" onClick={onPrint ?? (() => window.print())}>
            {t('vaultkeys.recovery.print')}
          </Button>
        </div>
        {copy === 'failed' && (
          <p role="status" className="text-sm text-secondary">
            {t('vaultkeys.recovery.copyFailed')}
          </p>
        )}
        <label className="flex min-h-11 items-center gap-3 text-sm text-strong py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="checkbox"
            checked={saved}
            onChange={(e) => setSaved(e.target.checked)}
            className="h-5 w-5"
          />
          {t('vaultkeys.recovery.saved')}
        </label>
      </div>
    </Modal>
  )
}

/** The settings warning shown while `recovery_confirmed` is false (ENC-060 rule 5). */
export function RecoveryKeyWarning({ locale }: { locale?: string }) {
  const { t } = useAppTranslator(locale)
  return (
    <Callout tone="warning" title={t('vaultkeys.recovery.warning.title')}>
      {t('vaultkeys.recovery.warning.body')}
    </Callout>
  )
}
