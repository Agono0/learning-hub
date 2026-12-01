'use client'

/**
 * Publish, close and reopen a form, from the owner's forms page (FRS-001
 * rule 1, SOP-001 rule 5).
 *
 * The bar exists because the forms page had no publish control at all: the
 * route was there and the only way to use it was to call the API. It offers
 * the one action the current state allows and never a button the server would
 * refuse, so a published form shows "Close", a closed one shows "Reopen" (the
 * same link comes back, FRS-001 rule 5), and a broken one says to fix its
 * fields first.
 *
 * The ask before publishing an open-ended form is the point of the rule: a
 * form without an opening moment accepts responses from anyone with the link
 * the second it goes live. The owner's yes is recorded in the form's settings,
 * so the question is asked once per form, not on every publish.
 */
import React, { useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { needsOpeningAsk, ownerActionFor } from '@learning-hub/core/forms'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useConfirm } from '@/components/ui/use-confirm'
import { MotionSurface } from '@/motion'
import { Button, Callout } from '@/ui'

export function FormPublishBar({
  formId,
  state,
  opensAt,
  ownerId,
  settings,
  changed,
}: {
  formId: string
  state: string
  /** The scheduled opening moment when this build has one; null otherwise. */
  opensAt: string | null
  ownerId: string
  settings: Record<string, unknown>
  changed: () => void
}) {
  const { t, dir } = createTranslator(useStoredSetting<string>('language.locale'))
  const { ask, confirmDialog } = useConfirm()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const action = ownerActionFor(state)

  async function publish() {
    // SOP-001 rule 5: ask once, record the answer, then publish.
    if (needsOpeningAsk(settings, opensAt)) {
      const go = await ask({
        title: t('l7.forms.publish.ask.title'),
        description: t('l7.forms.publish.ask.body'),
        confirmLabel: t('l7.forms.publish.ask.confirm'),
        cancelLabel: t('l7.common.cancel'),
      })
      if (!go) return
      await apiSend(`/api/forms/${formId}`, 'PATCH', {
        settings: { openingConfirmed: true },
      })
    }
    await apiSend(`/api/forms/${formId}/publish`, 'POST', { actorId: ownerId })
    setMessage(t('l7.forms.publish.done'))
  }

  async function run() {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (action === 'publish') await publish()
      else if (action === 'close') {
        const go = await ask({
          title: t('l7.forms.publish.close.title'),
          description: t('l7.forms.publish.close.body'),
          confirmLabel: t('l7.forms.publish.close.confirm'),
          cancelLabel: t('l7.common.cancel'),
          destructive: true,
        })
        if (!go) return
        await apiSend(`/api/forms/${formId}`, 'PATCH', { state: 'closed' })
        setMessage(t('l7.forms.publish.closed'))
      } else if (action === 'reopen') {
        await apiSend(`/api/forms/${formId}`, 'PATCH', { state: 'published' })
        setMessage(t('l7.forms.publish.reopened'))
      }
      changed()
    } catch (e) {
      setError(e instanceof Error ? e.message : t('l7.forms.publish.error'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <MotionSurface id="forms.publish-bar" as="div" className="space-y-2">
      <div dir={dir} className="flex flex-wrap items-center gap-2">
        {action === 'fix' ? (
          <p className="text-sm">{t('l7.forms.publish.fix')}</p>
        ) : (
          <Button
            onClick={() => void run()}
            loading={busy}
            variant={action === 'close' ? 'secondary' : 'primary'}
          >
            {action === 'publish'
              ? t('l7.forms.publish.action')
              : action === 'close'
                ? t('l7.forms.publish.close.action')
                : t('l7.forms.publish.reopen.action')}
          </Button>
        )}
        {error ? <Callout tone="danger">{error}</Callout> : null}
        {message ? <Callout tone="success">{message}</Callout> : null}
      </div>
      {confirmDialog}
    </MotionSurface>
  )
}
