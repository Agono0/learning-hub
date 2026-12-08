'use client'

/**
 * The tab that was resumed says the session moved (AMB-2902 rule 5, F22).
 *
 * A move is not a copy: the device that held the session stops, and the next time its owner looks
 * at it, it says only that the session moved to another device - no reason, no second timer, and
 * nothing about the other person. The flag is written by `recordMove`, which the running bar calls
 * on the device that lost the session, once the move route has accepted the frame. Nothing here
 * decides that a move happened and nothing here carries a session between two devices: the
 * transport is F22's, `POST /api/focus/moves` and its claim route.
 *
 * The line is read once and removed once, so a tab that was moved says it exactly once however
 * often the page renders.
 */
import { useEffect, useState } from 'react'
import { MOVE_NOTICE_KEY, moveNotice } from '@learning-hub/core/focus/resume/device-move'
import { readDeviceStorage, removeDeviceStorage } from '@/lib/device-storage'
import { useAppTranslator } from '@/lib/use-app-translator'
import './focus-lane-catalogs'

export function MovedSessionNotice({ locale }: { locale: string }) {
  const { t } = useAppTranslator(locale)
  const [moved, setMoved] = useState(false)
  useEffect(() => {
    const flag = readDeviceStorage(MOVE_NOTICE_KEY)
    if (moveNotice(flag) === null) return
    // Read once, remove at once: it is never shown a second time.
    removeDeviceStorage(MOVE_NOTICE_KEY)
    setMoved(true)
  }, [])
  if (!moved) return null
  return (
    <p role="status" data-testid="focus-moved" className="text-sm text-secondary">
      {t('focPhone.moved.line')}
    </p>
  )
}
