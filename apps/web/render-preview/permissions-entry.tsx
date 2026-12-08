/** Scratch harness for the permission nudge: mounts it with notifications denied, in en or ar. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PermissionNudge } from '@/components/PermissionNudge'
import { PERMISSION_SNAPSHOT_KEY } from '@/lib/use-permissions'
import { PERMISSION_IDS } from '@learning-hub/core/permissions'
import { CATALOGS, ensureAllLanes, ensureCatalog } from '@learning-hub/core/i18n/catalogs/registry'

const params = new URLSearchParams(location.search)
const ar = params.get('lang') === 'ar'
document.documentElement.lang = ar ? 'ar' : 'en'
document.documentElement.dir = ar ? 'rtl' : 'ltr'

/** Every capability granted except notifications, which is the nudge's trigger. */
const snapshot = Object.fromEntries(
  PERMISSION_IDS.map((id) => [id, id === 'notifications' ? 'undetermined' : 'granted']),
)

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
})
client.setQueryData(PERMISSION_SNAPSHOT_KEY, snapshot)

const words = async () => {
  if (!ar) return
  await ensureCatalog('ar')
  for (let i = 0; i < 150 && !CATALOGS.ar?.['permission.nudge.allow']; i += 1) {
    await new Promise((r) => setTimeout(r, 20))
  }
}

void Promise.all([words(), ensureAllLanes()]).then(() => {
  createRoot(document.getElementById('root') as HTMLElement).render(
    <QueryClientProvider client={client}>
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        <PermissionNudge />
      </div>
    </QueryClientProvider>,
  )
})
