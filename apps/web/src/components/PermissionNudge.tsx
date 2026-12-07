'use client'

/**
 * PermissionNudge — the calm, first-run ask.
 *
 * Mounted once in the AppShell. Shows at most ONE permission at a time
 * (highest catalog impact first), only while its status is `undetermined`,
 * and honors the user's decision record: "later" hides it for 3 days,
 * "never" hides it until they reset guidance in the Permission Center.
 * Self-determination theory (Deci & Ryan 1985) in practice: an explain-first
 * banner with a real choice beats a cold OS dialog every time.
 */
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { BellRing, X } from 'lucide-react'
import {
  nextPermissionToAsk,
  shouldOfferPrompt,
  type PermissionId,
} from '@learning-hub/core/permissions'
import { Button, IconButton } from '@/ui'
import { usePermissionCopy } from '@/lib/permission-copy'
import {
  usePermissionPrefs,
  usePermissionSnapshot,
  useRequestPermission,
} from '@/lib/use-permissions'
import '@/ui/lane-catalogs/subsets/src-components--l3-designer-settings'

export function PermissionNudge() {
  const snapshot = usePermissionSnapshot()
  const { prefs, decide } = usePermissionPrefs()
  const requestPermission = useRequestPermission()
  const pc = usePermissionCopy()
  const [dismissedThisSession, setDismissedThisSession] = useState(false)
  const [busy, setBusy] = useState(false)
  const [mounted, setMounted] = useState(false)

  // Render only after mount — permission detection touches window APIs and
  // must never run (or differ) during SSR/hydration.
  useEffect(() => setMounted(true), [])

  const askId: PermissionId | null =
    mounted && !dismissedThisSession && snapshot.data
      ? nextPermissionToAsk(snapshot.data, prefs)
      : null

  if (!mounted || !askId) return null

  const title = pc.title(askId)
  const promptable = shouldOfferPrompt(askId, snapshot.data?.[askId] ?? 'undetermined', prefs)

  const grant = async () => {
    setBusy(true)
    try {
      decide(askId, 'ask_now')
      await requestPermission(askId)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      role="region"
      aria-label={pc.t('permission.nudge.label')}
      className="panel mx-4 mb-3 mt-1 flex flex-col gap-2 px-3 py-3 text-sm sm:flex-row sm:items-center"
    >
      <BellRing className="h-5 w-5 shrink-0 text-ac-text dark:text-indigo-300" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-medium">
          {title} — {pc.summary(askId)}
        </p>
        <p className="mt-0.5 text-xs text-tertiary">
          {pc.t('permission.nudge.without', { impact: pc.denied(askId)[0] ?? '' })}{' '}
          <Link href="/permissions" className="underline underline-offset-2">
            {pc.t('permission.page.title')}
          </Link>
          .
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {promptable ? (
          <>
            <Button variant="primary" loading={busy} onClick={() => void grant()}>
              {pc.t('permission.nudge.allow')}
            </Button>
            <Button variant="ghost" onClick={() => decide(askId, 'later')}>
              {pc.t('permission.nudge.later')}
            </Button>
          </>
        ) : (
          <Button variant="secondary" onClick={() => decide(askId, 'ask_now')}>
            {pc.t('permission.nudge.review')}
          </Button>
        )}
        <IconButton
          label={pc.t('permission.nudge.stop', { name: title })}
          onClick={() => {
            decide(askId, 'never')
            setDismissedThisSession(true)
          }}
        >
          <X className="h-4 w-4" aria-hidden />
        </IconButton>
      </div>
    </div>
  )
}
