'use client'

/**
 * The guest session's one line on screen (spec 18/09 RDX-008).
 *
 * Reading on a borrowed device is a session, not a setting, so the screen says which one is on and
 * offers the way out. Signing out clears what the reader wrote and reports what it cleared, one name
 * at a time, instead of claiming a clean device and hoping.
 */
import React, { useEffect, useState } from 'react'
import { LogOut, UserCheck } from 'lucide-react'
import { bannerKey, signInCopyKey } from '@learning-hub/core/reading/guest'
import { currentSession, enterGuest, signOutGuest } from '@/lib/reading-guest'
import { useStoredSetting } from '@/lib/settings-store'
import { Button } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './reading-lane-catalogs'

export function GuestSessionBar({ onChange }: { onChange?: (guest: boolean) => void }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useMemoTranslator(locale)
  const [guest, setGuest] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  useEffect(() => {
    setGuest(currentSession().kind === 'guest')
  }, [])

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 p-3 text-xs dark:border-(--hub-border)">
      <p className="text-secondary">
        {guest ? t(bannerKey()) : t(signInCopyKey())}
        {note !== null && <span className="ms-2 text-tertiary">{note}</span>}
      </p>
      {guest ? (
        <Button
          variant="ghost"
          className="text-xs"
          onClick={() => {
            void signOutGuest().then((report) => {
              setGuest(false)
              setNote(
                report.cleared.length === 0
                  ? t(report.progressKey)
                  : `${t(report.progressKey)} ${report.cleared.length} · ${t(report.noteKey)}`,
              )
              onChange?.(false)
            })
          }}
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden />
          {t('l6.guest.signOut')}
        </Button>
      ) : (
        <Button
          variant="ghost"
          className="text-xs"
          onClick={() => {
            enterGuest()
            setGuest(true)
            setNote(null)
            onChange?.(true)
          }}
        >
          <UserCheck className="h-3.5 w-3.5" aria-hidden />
          {t('l6.guest.start')}
        </Button>
      )}
    </div>
  )
}

/** One translator for the bar, so the component stays renderable with nothing around it. */
function useMemoTranslator(locale: string) {
  const t = useAppTranslator(locale).t
  return { t }
}
