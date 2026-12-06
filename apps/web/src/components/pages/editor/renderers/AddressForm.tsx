'use client'

/**
 * The address field an empty bookmark or media block shows (a slash item writes the block before
 * there is anything to show). It hands the typed text to `onSubmit`, which returns the new source
 * or null when the address cannot be used; a refusal is announced, never swallowed.
 */
import React, { useState } from 'react'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../pages-lane-catalogs'

export function AddressForm({
  dir,
  onSubmit,
}: {
  dir: 'ltr' | 'rtl'
  onSubmit: (raw: string) => boolean
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [draft, setDraft] = useState('')
  const [refused, setRefused] = useState(false)
  return (
    <form
      dir={dir}
      className="flex flex-wrap items-center gap-2"
      onMouseDown={(e) => e.stopPropagation()}
      onSubmit={(e) => {
        e.preventDefault()
        setRefused(!onSubmit(draft))
      }}
    >
      <input
        dir="ltr"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        aria-label={t('editor.render.card.field')}
        aria-invalid={refused}
        placeholder="https://"
        className="min-w-0 flex-1 rounded-lg border border-neutral-300 px-2 py-1 text-sm dark:border-(--hub-border)"
      />
      <button type="submit" className="rounded-lg border border-neutral-300 px-3 py-1 text-sm">
        {t('editor.render.card.submit')}
      </button>
      {refused && (
        <span role="alert" className="w-full text-xs text-danger-text">
          {t('editor.render.card.invalid')}
        </span>
      )}
    </form>
  )
}
