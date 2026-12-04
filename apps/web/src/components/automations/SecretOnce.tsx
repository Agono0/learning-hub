'use client'
/**
 * Shows a secret exactly once (a webhook signing secret or a new API key). The value is held
 * only in this component's props for as long as the sheet is open; closing the sheet drops
 * it, and no read route can bring it back. The value is Latin and always left to right, even
 * inside an Arabic page (the layout mirrors, the key does not).
 */
import React, { useState } from 'react'
import type { Translator } from '@learning-hub/core/i18n/index'
import { Button, Callout, Sheet } from '@/ui'
import './automations-lane-catalogs'

export function SecretOnce({
  open,
  title,
  body,
  value,
  onClose,
  t,
}: {
  open: boolean
  title: string
  body: string
  value: string
  onClose: () => void
  t: Translator['t']
}) {
  const [copied, setCopied] = useState(false)
  return (
    <Sheet
      open={open}
      onClose={() => {
        setCopied(false)
        onClose()
      }}
      title={title}
      closeLabel={t('l7.common.close')}
      footer={
        <Button
          onClick={() => {
            void navigator.clipboard?.writeText(value).then(() => setCopied(true))
          }}
        >
          {copied ? t('l7.common.copied') : t('l7.common.copy')}
        </Button>
      }
    >
      <Callout tone="warning">{body}</Callout>
      <code
        dir="ltr"
        data-testid="l7-secret"
        className="mt-3 block break-all rounded-xl bg-neutral-100 p-3 text-start text-sm dark:bg-(--hub-panel-2)"
      >
        {value}
      </code>
    </Sheet>
  )
}
