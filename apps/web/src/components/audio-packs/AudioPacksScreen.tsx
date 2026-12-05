'use client'

/**
 * The sound pack screen (AUDIO-1, spec 08 file 35 and the pack update rules).
 *
 * Three panels: the published listings with a withdraw action, the update check for the packs this
 * device has installed, and the submit form. Every refusal the review returns is shown at once, by
 * name, because a publisher who sees one at a time resubmits blind (AMB-3301 rule 7). All words are
 * catalog keys, so the screen reads the same in English and Arabic, and the layout uses logical
 * properties so it mirrors under RTL.
 */
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Package } from 'lucide-react'
import type { InstalledPackRecord } from '@learning-hub/core'
import { apiGet, apiSend, HubApiError } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { createPackImportAdapters, readInstalledPacks } from '@/lib/pack-store'
import { importPackZip } from '@/lib/pack-import'
import { useConfirm } from '@/components/ui/use-confirm'
import { Badge, Button, Callout, EmptyState, PageHeader, Panel, TextArea } from '@/ui'
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_audio_packs_S6_AC } from '@learning-hub/core/i18n/catalogs/lanes/audio-packs-S6-AC'
import {
  describeRefusals,
  type RefusalLine,
  type SubmitDetail,
} from '@/components/audio-packs/refusals'

/**
 * The lanes this page paints, registered in the page's own module graph: the prerender renders the
 * client graph, and a lane the server registered alone never reaches it, so without this the served
 * HTML carries the keys as text. `registerLaneCatalogs` marks each lane loaded, so a later
 * `ensureLanes` for the same lane resolves without fetching a chunk this graph already carries.
 */
registerLaneCatalogs({
  'audio-packs-S6-AC': en_audio_packs_S6_AC,
})

interface Listing {
  packId: string
  kind: string
  name: string
  author: string
  license: string
  currentVersion: number
  state: 'available' | 'withdrawn' | 'withdrawn_safety'
}

interface UpdateRow {
  packId: string
  decision: { apply: boolean; reason: string; targetVersion: number | null }
  withdrawal: { disabledReason: string | null; updatesStopped: boolean }
  fallback: 'minimal_scene' | null
}

const LISTINGS_KEY = ['audio-packs', 'listings'] as const

export function AudioPacksScreen() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const queryClient = useQueryClient()
  const { ask, confirmDialog } = useConfirm()
  const [installed, setInstalled] = useState<InstalledPackRecord[] | null>(null)
  const [text, setText] = useState('')
  const [lines, setLines] = useState<RefusalLine[]>([])
  const [notice, setNotice] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null)
  /** The row whose install button opened the file picker, so a file can be checked against it. */
  const [installTarget, setInstallTarget] = useState<Listing | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // Install records are device-local, so they are read after hydration.
  useEffect(() => setInstalled(readInstalledPacks()), [])

  const listings = useQuery({
    queryKey: LISTINGS_KEY,
    queryFn: () => apiGet<{ listings: Listing[] }>('/api/marketplace/sound-packs'),
  })

  // Opening this screen is one of the two moments an update check may run (AMB-3800 rule 1).
  const updates = useQuery({
    queryKey: ['audio-packs', 'updates', installed?.map((p) => `${p.id}@${p.version}`).join(',')],
    enabled: installed !== null && installed.length > 0,
    queryFn: () =>
      apiSend<{ rows: UpdateRow[] }>('/api/marketplace/sound-packs/updates', 'POST', {
        trigger: 'marketplace_open',
        sessionRunning: false,
        installed: (installed ?? []).map((p) => ({
          packId: p.id,
          installedVersion: p.version,
          pinnedVersion: null,
        })),
      }),
  })

  const withdraw = useMutation({
    mutationFn: (input: { packId: string; safety: boolean }) =>
      apiSend('/api/marketplace/sound-packs/withdraw', 'POST', input),
    onSuccess: () => {
      setNotice({ tone: 'success', text: t('audioPacks.withdraw.done') })
      void queryClient.invalidateQueries({ queryKey: ['audio-packs'] })
    },
    onError: () => setNotice({ tone: 'danger', text: t('audioPacks.withdraw.failed') }),
  })

  const submit = useMutation({
    mutationFn: (body: unknown) =>
      apiSend<{ listing: Listing; version: number; changeNote: string | null }>(
        '/api/marketplace/sound-packs',
        'POST',
        body,
      ),
    onSuccess: (result) => {
      setLines([])
      const published = t('audioPacks.submit.published', {
        name: result.listing.name,
        version: result.version,
      })
      setNotice({
        tone: 'success',
        text: result.changeNote
          ? `${published} ${t('audioPacks.submit.changeNote', { note: result.changeNote })}`
          : published,
      })
      void queryClient.invalidateQueries({ queryKey: ['audio-packs'] })
    },
    onError: (err) => {
      if (err instanceof HubApiError && err.status === 422) {
        setLines(describeRefusals(err.detail as SubmitDetail))
        setNotice({ tone: 'danger', text: t('audioPacks.submit.refused') })
        return
      }
      setNotice({ tone: 'danger', text: t('audioPacks.submit.failed') })
    },
  })

  const onSubmit = () => {
    setNotice(null)
    setLines([])
    let body: unknown
    try {
      body = JSON.parse(text)
    } catch {
      setNotice({ tone: 'danger', text: t('audioPacks.submit.invalidJson') })
      return
    }
    submit.mutate(body)
  }

  const onWithdraw = async (listing: Listing, safety: boolean) => {
    const ok = await ask({
      title: t(safety ? 'audioPacks.withdraw.confirmSafety' : 'audioPacks.withdraw.confirm'),
      confirmLabel: t(safety ? 'audioPacks.withdraw.safety' : 'audioPacks.withdraw'),
      destructive: true,
    })
    if (ok) withdraw.mutate({ packId: listing.packId, safety })
  }

  /**
   * Install a pack from a file the publisher gave the reader (AMB-1904 rule 1). This reuses the one
   * importer the app has - `importPackZip` over the device adapters - so there is no second path,
   * and nothing is uploaded: the pack stays on this device (rule 5).
   */
  const onInstallFile = async (file: File) => {
    const target = installTarget
    setInstallTarget(null)
    setNotice(null)
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      const adapters = createPackImportAdapters()
      const report = await importPackZip(bytes, adapters)
      if (!report.ok) {
        setNotice({
          tone: 'danger',
          text: t('audioPacks.install.refused', { detail: report.errors.join('; ') }),
        })
        return
      }
      if (target && report.record.id !== target.packId) {
        // A file for another pack is undone rather than left installed under the wrong row.
        await adapters.deleteFiles(report.record.id)
        adapters.writeInstalled(adapters.readInstalled().filter((p) => p.id !== report.record.id))
        setNotice({
          tone: 'danger',
          text: t('audioPacks.install.mismatch', {
            found: report.record.id,
            expected: target.packId,
          }),
        })
        return
      }
      setInstalled(readInstalledPacks())
      setNotice({
        tone: 'success',
        text: t('audioPacks.install.done', {
          name: report.manifest.name,
          version: report.manifest.version,
        }),
      })
      void queryClient.invalidateQueries({ queryKey: ['audio-packs'] })
    } catch {
      setNotice({ tone: 'danger', text: t('audioPacks.install.failed') })
    }
  }

  const rows = listings.data?.listings ?? []
  const updateRows = updates.data?.rows ?? []

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-8">
      <PageHeader
        title={t('audioPacks.title')}
        subtitle={t('audioPacks.subtitle')}
        icon={<Package className="h-5 w-5" />}
      />
      {notice && <Callout tone={notice.tone}>{notice.text}</Callout>}

      <input
        ref={fileInputRef}
        type="file"
        accept=".zip,application/zip"
        className="sr-only"
        aria-label={t('audioPacks.install')}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void onInstallFile(file)
        }}
      />
      <Panel title={t('audioPacks.listings.title')} description={t('audioPacks.catalogue')}>
        {listings.isError ? (
          <Callout tone="danger" title={t('audioPacks.listings.failed')}>
            <Button variant="ghost" onClick={() => void listings.refetch()}>
              {t('audioPacks.listings.retry')}
            </Button>
          </Callout>
        ) : rows.length === 0 ? (
          <EmptyState
            title={t('audioPacks.listings.empty.title')}
            description={t('audioPacks.listings.empty.body')}
          />
        ) : (
          <ul className="divide-y divide-neutral-200 dark:divide-white/10">
            {rows.map((listing) => (
              <li key={listing.packId} className="flex flex-wrap items-center gap-2 py-2">
                <span className="min-w-0 flex-1 text-sm">
                  {t('audioPacks.listings.row', {
                    name: listing.name,
                    author: listing.author,
                    version: listing.currentVersion,
                    license: listing.license,
                  })}
                </span>
                <Badge tone="neutral">{t(`audioPacks.listings.kind.${listing.kind}`)}</Badge>
                <Badge tone={listing.state === 'available' ? 'success' : 'warning'}>
                  {t(`audioPacks.state.${listing.state}`)}
                </Badge>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setInstallTarget(listing)
                    fileInputRef.current?.click()
                  }}
                >
                  {t('audioPacks.install')}
                </Button>
                {listing.state === 'available' && (
                  <>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void onWithdraw(listing, false)}
                    >
                      {t('audioPacks.withdraw')}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => void onWithdraw(listing, true)}
                    >
                      {t('audioPacks.withdraw.safety')}
                    </Button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel
        title={t('audioPacks.updates.title')}
        actions={
          <Button variant="secondary" size="sm" onClick={() => void updates.refetch()}>
            {t('audioPacks.updates.check')}
          </Button>
        }
      >
        {installed !== null && installed.length === 0 ? (
          <p className="text-sm">{t('audioPacks.updates.none')}</p>
        ) : (
          <>
            {updates.isError && <Callout tone="danger">{t('audioPacks.updates.failed')}</Callout>}
            <ul className="space-y-2">
              {updateRows.map((row) => {
                const record = installed?.find((p) => p.id === row.packId)
                const name = rows.find((l) => l.packId === row.packId)?.name ?? row.packId
                return (
                  <li key={row.packId} className="text-sm">
                    <div className="font-medium">{name}</div>
                    <div>
                      {t('audioPacks.updates.installed', { version: record?.version ?? 0 })}
                      {row.decision.targetVersion !== null &&
                        `. ${t('audioPacks.updates.available', { version: row.decision.targetVersion })}`}
                    </div>
                    <div>{t(`audioPacks.updates.reason.${row.decision.reason}`)}</div>
                    {row.withdrawal.disabledReason !== null ? (
                      <div>{t('audioPacks.updates.disabled')}</div>
                    ) : (
                      row.withdrawal.updatesStopped && (
                        <div>{t('audioPacks.updates.withdrawn')}</div>
                      )
                    )}
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </Panel>

      <Panel title={t('audioPacks.submit.title')} description={t('audioPacks.submit.help')}>
        <TextArea
          label={t('audioPacks.submit.label')}
          value={text}
          onChange={(event) => setText(event.target.value)}
          dir="ltr"
          className="font-mono"
        />
        {lines.length > 0 && (
          <ul className="mt-3 list-disc space-y-1 ps-5 text-sm" role="alert">
            {lines.map((line, index) => (
              <li key={`${line.key}-${index}`}>{t(line.key, line.params)}</li>
            ))}
          </ul>
        )}
        <div className="mt-3">
          <Button
            variant="primary"
            loading={submit.isPending}
            disabled={text.trim() === ''}
            onClick={onSubmit}
          >
            {t('audioPacks.submit.action')}
          </Button>
        </div>
      </Panel>
      {confirmDialog}
    </div>
  )
}
