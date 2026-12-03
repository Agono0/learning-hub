'use client'

/**
 * Settings > Privacy > Guest mode (spec 11.05 PRM-057 with `@learning-hub/core/privacy/guest`).
 * Whether a published page may be opened in guest mode: a two-hour session that saves nothing on
 * the device and cannot capture.
 *
 * The switch writes the workspace setting `guestSessions`, which is the value the public page's
 * route reads, so the toggle and the guest session cannot disagree about whether guests are on.
 * Off is the default and the safe state: a page nobody has turned this on for refuses guests.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core'
import { GUEST_SESSION_MS, guestBanner } from '@learning-hub/core/privacy/guest'
import { Callout, Skeleton, Toggle } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { reportWriteFailure } from '@/lib/write-failure'

interface WorkspaceList {
  workspaces: { id: string }[]
}

interface SettingsPayload {
  values: { key: string; value: unknown }[]
}

export const GUEST_MODE_KEYS = {
  workspaces: ['guest-mode', 'workspaces'] as const,
  settings: (workspaceId: string) => ['guest-mode', 'settings', workspaceId] as const,
}

export function GuestModePanel({ locale = 'en' }: { locale?: string }) {
  const translator = createTranslator(locale)
  const { t, dir } = translator
  const client = useQueryClient()
  const workspaces = useQuery<WorkspaceList>({
    queryKey: GUEST_MODE_KEYS.workspaces,
    queryFn: () => apiGet<WorkspaceList>('/api/workspaces'),
  })
  const workspaceId = workspaces.data?.workspaces[0]?.id ?? null
  const settings = useQuery<SettingsPayload>({
    queryKey: GUEST_MODE_KEYS.settings(workspaceId ?? 'none'),
    queryFn: () => apiGet<SettingsPayload>(`/api/admin/settings?workspaceId=${workspaceId}`),
    enabled: workspaceId !== null,
  })
  const save = useMutation({
    onError: (err) => reportWriteFailure(err, 'that guest-mode change'),
    mutationFn: (value: boolean) =>
      apiSend<SettingsPayload>('/api/admin/settings', 'PATCH', {
        workspaceId,
        key: 'guestSessions',
        value,
      }),
    onSuccess: () => {
      if (workspaceId)
        void client.invalidateQueries({ queryKey: GUEST_MODE_KEYS.settings(workspaceId) })
    },
  })
  const current = settings.data?.values.find((row) => row.key === 'guestSessions')?.value
  const on = current === true
  const hours = GUEST_SESSION_MS / 3_600_000

  return (
    <section className="space-y-3" dir={dir} aria-labelledby="guest-mode-h" data-testid="guest-mode">
      <div>
        <h2 id="guest-mode-h" className="text-lg font-semibold text-strong">
          {t('privacy.guest.heading')}
        </h2>
        <p className="mt-1 text-sm text-secondary">{t('privacy.guest.intro', { hours })}</p>
      </div>
      {settings.isPending || workspaces.isPending ? (
        <Skeleton className="h-12 w-full" />
      ) : settings.isError || workspaceId === null ? (
        <Callout tone="warning">{t('privacy.guest.unavailable')}</Callout>
      ) : (
        <>
          <Toggle
            checked={on}
            label={t('privacy.guest.toggle')}
            onChange={(next) => save.mutate(next)}
          />
          {on ? <Callout tone="neutral">{guestBanner(translator)}</Callout> : null}
        </>
      )}
    </section>
  )
}
