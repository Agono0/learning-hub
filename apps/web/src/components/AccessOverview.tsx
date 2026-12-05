'use client'

/**
 * The access overview container (spec 11.103, PRM-1070 to PRM-1079): it reads the verified person's
 * own overview from `/api/access/overview`, keeps the selected workspace and the manage filter, and
 * hands both to {@link AccessOverviewView}, which owns the markup.
 *
 * `?forMember=<id>` opens the same view for an admin. The server checks the member-management
 * capability, writes the read record before the view is built, and returns the one line the person
 * is told; this screen only shows it.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet } from '@/lib/transport'
import { AccessOverviewView, type OverviewPayload } from './AccessOverviewView'

export function AccessOverview() {
  const locale = useStoredSetting<string>('language.locale') ?? 'en'
  const params = useSearchParams()
  const forMember = params?.get('forMember') ?? null
  const initialWorkspace = params?.get('workspaceId') ?? null

  const [data, setData] = useState<OverviewPayload | null>(null)
  const [failed, setFailed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<string | null>(initialWorkspace)
  const [manageOnly, setManageOnly] = useState(false)

  // Every load takes a ticket. A response is written only when its ticket is still the latest one,
  // so two quick switches cannot leave the older workspace's detail under the newer row.
  const latestRequest = useRef(0)

  const load = useCallback(
    (workspaceId: string | null) => {
      const request = latestRequest.current + 1
      latestRequest.current = request
      const query = new URLSearchParams()
      if (workspaceId) query.set('workspaceId', workspaceId)
      if (forMember) query.set('forMember', forMember)
      if (manageOnly) query.set('manageOnly', '1')
      const suffix = query.toString()
      setLoading(true)
      // The path literal ends at the '?', which is what the transport scan resolves against the
      // registered routes; the query is built separately and may be empty.
      apiGet<OverviewPayload>(`/api/access/overview?${suffix}`)
        .then((body) => {
          if (request !== latestRequest.current) return
          setData(body)
          setFailed(false)
          setLoading(false)
        })
        .catch(() => {
          if (request !== latestRequest.current) return
          setFailed(true)
          setLoading(false)
        })
    },
    [forMember, manageOnly],
  )

  useEffect(() => {
    load(selected)
  }, [load, selected])

  return (
    <AccessOverviewView
      locale={locale}
      data={data}
      failed={failed}
      loading={loading}
      forMember={forMember}
      selected={selected}
      manageOnly={manageOnly}
      onRetry={() => load(selected)}
      onSelect={setSelected}
      onToggleManage={() => setManageOnly((v) => !v)}
    />
  )
}
