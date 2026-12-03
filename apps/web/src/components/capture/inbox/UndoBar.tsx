'use client'

/**
 * The undo bar on `/inbox` triage (spec 17.02, QCP-012).
 *
 * What pressing undo does is decided by the clock, not by the button: inside the toast window the
 * discard is simply stopped, after it the capture is still in the trash and comes back from there,
 * and once the trash window has passed there is nothing left to offer, so the bar goes away instead
 * of leaving a button that cannot work. `undoPlan` owns those three answers; this bar only says which
 * one is true right now and keeps saying it as the seconds pass.
 */
import { useEffect, useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { toastLine, undoPlan, type CaptureUndoAction } from '@learning-hub/core/capture/inbox-undo'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout } from '@/ui'

export function UndoBar({
  action,
  onUndo,
  onOpenTrash,
}: {
  action: CaptureUndoAction
  onUndo: (itemId: number) => void
  onOpenTrash: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useMemo(() => createTranslator(locale), [locale])
  const [now, setNow] = useState(() => Date.now())

  // One tick a second: the toast window is five seconds, so a slower clock would report the wrong
  // window for part of it.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const plan = undoPlan(action, now)
  const line = toastLine(action.kind)

  if (plan.kind === 'refuse') return null

  if (plan.kind === 'split-merge') {
    return (
      <Callout tone="neutral">
        {t(line.template)} {t(plan.note)}
      </Callout>
    )
  }

  return (
    <Callout tone="neutral">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm">{t(line.template)}</span>
        {plan.kind === 'undo-now' ? (
          <Button variant="ghost" onClick={() => onUndo(Number(plan.itemId))}>
            {t('capture.undo.undo')}
          </Button>
        ) : (
          <>
            <span className="text-sm opacity-80">{t('capture.undo.inTrash')}</span>
            <Button variant="ghost" onClick={() => onUndo(Number(plan.itemId))}>
              {t('capture.undo.restore')}
            </Button>
            <Button variant="ghost" onClick={onOpenTrash}>
              {t('capture.undo.openTrash')}
            </Button>
          </>
        )}
      </div>
    </Callout>
  )
}
