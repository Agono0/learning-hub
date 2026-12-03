'use client'

/**
 * Deleting a page asks once (DSG-9001). The question names the page, the answer is a pair of
 * buttons rather than a typed word, and Escape keeps the page: no delete happens without it.
 */
import React, { useEffect, useMemo, useRef } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { FocusTrap } from '@/ui/FocusTrap'
import { useModalOverlay } from '@/lib/modal-overlay'
import { useStoredSetting } from '@/lib/settings-store'

export function DeletePageDialog({
  pageName,
  onConfirm,
  onCancel,
}: {
  pageName: string
  onConfirm: () => void
  onCancel: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const keep = useRef<HTMLButtonElement | null>(null)
  useEffect(() => {
    keep.current?.focus()
  }, [])
  const rootRef = useRef<HTMLDivElement | null>(null)
  useModalOverlay(rootRef, true)
  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 grid place-items-center bg-neutral-900/30 p-4 backdrop-blur-sm"
    >
      <FocusTrap
        className="panel w-full max-w-sm rounded-2xl p-5"
        onEscape={onCancel}
        initialFocusRef={keep}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="designer-delete-title"
          aria-describedby="designer-delete-body"
          dir={dir}
          className="outline-none"
        >
          <h2 id="designer-delete-title" className="text-base font-semibold text-strong">
            {t('designer.delete.title', { name: pageName })}
          </h2>
          <p id="designer-delete-body" className="mt-2 text-sm text-secondary">
            {t('designer.delete.body')}
          </p>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button
              ref={keep}
              type="button"
              onClick={onCancel}
              className="rounded-xl px-3 py-2 text-sm font-medium text-body transition-colors duration-200 hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
            >
              {t('designer.delete.cancel')}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="rounded-xl bg-danger-strong px-3 py-2 text-sm font-semibold text-white transition-colors duration-200 hover:opacity-90 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none"
            >
              {t('designer.delete.confirm')}
            </button>
          </div>
        </div>
      </FocusTrap>
    </div>
  )
}
