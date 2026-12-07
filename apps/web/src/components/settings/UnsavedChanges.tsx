'use client'

/**
 * The unsaved warning for a page that applies on save (BIN-002).
 *
 * `core/state/apply` decides: an immediate page and a saved page with nothing pending show nothing.
 * With changes pending it says how many in words, offers the way back to the stored values, and
 * asks the browser to confirm before the tab is closed or reloaded.
 */
import React, { useEffect } from 'react'
import { applyMode, unsavedWarning, type SettingPage } from '@learning-hub/core/state/apply'
import StatusMark from '@/components/reactbits/StatusMark/StatusMark'
import { Button } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'

export function UnsavedChanges({
  dirty,
  onReset,
  pageId = 'settings.page',
}: {
  dirty: readonly string[]
  onReset: () => void
  pageId?: string
}) {
  const { t } = useAppTranslator()
  const page: SettingPage = { id: pageId, mode: 'saved', dirty }
  const warning = unsavedWarning(page)
  const pending = warning !== null && applyMode(page) === 'saved'

  useEffect(() => {
    if (!pending) return
    const guard = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', guard)
    return () => window.removeEventListener('beforeunload', guard)
  }, [pending])

  if (!warning) return null
  return (
    <div
      role="status"
      data-unsaved-warning
      className="mt-2 flex flex-wrap items-center gap-3 text-sm"
    >
      {/* React Bits `Status Mark`: the ring is the state, the sentence is still the text. Pending
          draws the idle ring; a page that applies immediately shows the completed mark. Under
          reduced motion the component settles on its final frame on its own (`useReducedMotion`). */}
      <StatusMark
        status={pending ? 'pending' : 'done'}
        size={16}
        label={t(warning.key, warning.params)}
      />
      <Button variant="ghost" onClick={onReset}>
        {t('a16.state.reset')}
      </Button>
    </div>
  )
}
