'use client'

/**
 * Push notifications panel — subscribes this browser to web-push reminders
 * (delivered by the headless server when VAPID keys are configured). Calm
 * honest states: unsupported / not configured / enabled.
 */
import React from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Bell } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { isPushSubscribed, isPushSupported, subscribeToPush } from '@/platform/pwa'
import { PermissionGate } from '@/ui/PermissionGate'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useStoredSetting } from '@/lib/settings-store'
import { reportWriteFailure } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l3-designer-settings'

export function PushSettingsPanel() {
  const { t } = useAppTranslator()
  const vapid = useQuery<{ vapidPublicKey: string | null }>({
    queryKey: ['push-vapid'],
    queryFn: () => apiGet('/api/push'),
  })

  const [subscribed, setSubscribed] = React.useState<boolean | null>(null)
  // The subscription check can fail, and when it did the switch below read "not subscribed" for a
  // device that is subscribed (#2854). A failed check now gets its own state and its own line.
  const [subscribedError, setSubscribedError] = React.useState<unknown>(null)
  const [subscribedAttempt, setSubscribedAttempt] = React.useState(0)
  React.useEffect(() => {
    let live = true
    setSubscribedError(null)
    // A retry discards the previous answer while the browser subscription is checked again.
    if (subscribedAttempt > 0) setSubscribed(null)
    isPushSubscribed().then(
      (value) => {
        if (live) setSubscribed(value)
      },
      (error: unknown) => {
        if (live) setSubscribedError(error)
      },
    )
    return () => {
      live = false
    }
  }, [subscribedAttempt])

  const enable = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.pushSettings'),
    mutationFn: async () => {
      const publicKey = vapid.data?.vapidPublicKey
      if (!publicKey) throw new Error(t('push.error.notConfigured'))
      const sub = await subscribeToPush(publicKey)
      if (!sub) throw new Error(t('push.error.denied'))
      const parsed = JSON.parse(sub) as { endpoint: string; keys: Record<string, string> }
      return apiSend('/api/push', 'POST', parsed)
    },
    onSuccess: () => setSubscribed(true),
  })

  // Hydration-safe: browser capability is unknown on the server, so start false and resolve
  // after mount (reading it during render made the server and client text differ).
  const [supported, setSupported] = React.useState(false)
  React.useEffect(() => {
    setSupported(isPushSupported())
  }, [])
  const configured = Boolean(vapid.data?.vapidPublicKey)

  return (
    <section className="panel space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="label flex items-center gap-1.5">
            <Bell className="h-3.5 w-3.5" /> {t('push.title')}
          </div>
          <p className="mt-0.5 text-xs text-tertiary">
            {supported
              ? configured
                ? t('push.supportedConfigured')
                : t('push.notConfigured')
              : t('push.unsupported')}
          </p>
        </div>
        {supported && configured && (
          <button
            type="button"
            className="btn shrink-0"
            disabled={enable.isPending || subscribed === true}
            onClick={() => enable.mutate()}
          >
            {subscribed
              ? `${t('push.enabled')} ✓`
              : enable.isPending
                ? t('push.enabling')
                : t('push.enable')}
          </button>
        )}
      </div>
      {subscribedError !== null && (
        <LocalizedLoadFailure
          error={subscribedError}
          what={t('push.title')}
          onRetry={() => setSubscribedAttempt((count) => count + 1)}
        />
      )}
      {supported && configured && (
        <PermissionGate permission="notifications" reason={t('push.reason')} />
      )}
      {enable.isError && (
        <p role="alert" className="text-xs text-danger-text">
          {(enable.error as Error).message}
        </p>
      )}
    </section>
  )
}
