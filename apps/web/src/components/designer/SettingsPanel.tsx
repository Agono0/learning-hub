'use client'

/**
 * The settings panel itself (DSG-606): a labelled region named after its widget, sections as
 * fieldsets with legends, controls labelled by id, errors announced and described by the control
 * that caused them, and focus that goes back to the widget when the panel closes. It traps focus
 * only while it is modal, which it is on a narrow screen; on a wide screen Tab carries on into the
 * layout. The panel scrolls on its own and keeps the focused control in view.
 */
import React, { useEffect, useMemo, useRef } from 'react'
import { X } from 'lucide-react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { panelIsModal, panelLabelKey } from '@learning-hub/core/designer/panel-focus'
import { useStoredSetting } from '@/lib/settings-store'
import { cx } from '@/ui/cx'
import { useModalOverlay } from '@/lib/modal-overlay'

export function SettingsPanel({
  widgetTitle,
  onClose,
  returnFocusTo,
  children,
}: {
  widgetTitle: string
  onClose: () => void
  /** The widget that opened the panel, so focus can go back to it. */
  returnFocusTo?: () => HTMLElement | null
  children: React.ReactNode
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const ref = useRef<HTMLDivElement>(null)
  const modal = typeof window === 'undefined' ? false : panelIsModal(window.innerWidth)
  // On a narrow screen the panel is modal: it takes body scroll and the page behind it goes inert,
  // the two things its own Tab wrap does not do (src/lib/modal-overlay.ts).
  useModalOverlay(ref, modal)

  const close = () => {
    onClose()
    // Rule 4: focus returns to the widget that opened the panel.
    returnFocusTo?.()?.focus()
  }
  const closeRef = useRef(close)
  closeRef.current = close

  useEffect(() => {
    if (!modal) return
    const node = ref.current
    if (!node) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const focusable = node.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      )
      const list = [...focusable].filter((element) => !element.hasAttribute('disabled'))
      if (list.length === 0) return
      const first = list[0]
      const last = list[list.length - 1]
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      }
    }
    node.addEventListener('keydown', onKeyDown)
    return () => node.removeEventListener('keydown', onKeyDown)
  }, [modal])

  return (
    <div
      ref={ref}
      dir={dir}
      // A modal claim needs a dialog role: `aria-modal` on `complementary` is ignored by assistive
      // tech, so the panel announced itself as a landmark while behaving as a dialog.
      role={modal ? 'dialog' : 'complementary'}
      aria-label={panelLabelKey(widgetTitle)}
      aria-modal={modal || undefined}
      className={cx(
        'panel flex max-h-[min(80vh,720px)] w-full max-w-md flex-col overflow-hidden rounded-2xl',
        modal ? 'fixed inset-x-3 bottom-3 z-40' : 'relative',
      )}
    >
      <header className="flex items-center gap-2 border-b border-neutral-900/5 px-3 py-2 dark:border-white/10">
        <h2 className="min-w-0 flex-1 truncate text-sm font-medium text-body">{widgetTitle}</h2>
        <button
          type="button"
          onClick={close}
          aria-label={t('designer.panel.close')}
          className="grid h-8 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-8 place-items-center rounded-xl text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
        >
          <X aria-hidden className="h-4 w-4" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">{children}</div>
    </div>
  )
}

/** Rule 2: a section is a fieldset with a legend, so the grouping is read out. */
export function SettingsSection({
  legend,
  children,
}: {
  legend: string
  children: React.ReactNode
}) {
  return (
    <fieldset className="mt-3 first:mt-0">
      <legend className="px-1 py-1 text-xs font-medium tracking-wide text-tertiary uppercase">
        {legend}
      </legend>
      <div className="flex flex-col">{children}</div>
    </fieldset>
  )
}
