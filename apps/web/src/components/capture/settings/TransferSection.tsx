'use client'

/**
 * The capture settings file (spec 17.07, CST-010; CAP-33).
 *
 * A small file of its own, separate from the whole backup: preferences, templates, destination
 * defaults and shortcuts, and never the capture address, the sender lists, a token or the sync
 * passphrase. Export names the file after the learner's local date. Import has two modes and no
 * default, its preview changes nothing, and applying replaces only the keys the person accepted.
 * A file from a newer version is refused by name; an older one is migrated; keys this version does
 * not know are ignored and listed.
 *
 * The route owns the rules (it strips, checks the 256 KB limit and merges); this section owns the
 * file input, the preview table and the write into this device's store.
 */
import { useRef, useState } from 'react'
import type { Translator } from '@learning-hub/core/i18n'
import { HubApiError, apiGet, apiSend } from '@/lib/transport'
import { Button } from '@/ui/Button'
import { Panel } from '@/ui/Panel'
import { flattenCaptureSettings, patchFromFlatPreferences, useCaptureSettings } from './store'

interface ExportReply {
  fileName: string
  file: unknown
  byteSize: number
  dropped: string[]
}

interface Change {
  key: string
  from: string
  to: string
}

interface PreviewReply {
  changes: Change[]
  unknown: string[]
  version: number
  migrate: boolean
}

interface ApplyReply {
  applied: string[]
  preferences: Record<string, string>
  unknown: string[]
}

/** Saves the file where the browser saves downloads. False when this page cannot. */
function download(fileName: string, json: string): boolean {
  if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') return false
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  anchor.click()
  URL.revokeObjectURL(url)
  return true
}

export function TransferSection({ t, localDate }: { t: Translator['t']; localDate: string }) {
  const { settings, save } = useCaptureSettings()
  const picker = useRef<HTMLInputElement | null>(null)
  const [text, setText] = useState<string | null>(null)
  const [preview, setPreview] = useState<PreviewReply | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const current = flattenCaptureSettings(settings)

  const exportNow = async () => {
    setBusy(true)
    setNote(null)
    try {
      const reply = await apiGet<ExportReply>('/api/capture/settings/export', {
        localDate,
        device: JSON.stringify({ preferences: current, templates: [] }),
      })
      const saved = download(reply.fileName, JSON.stringify(reply.file, null, 2))
      setNote(
        saved
          ? t('capture.settings.transfer.exported', { fileName: reply.fileName })
          : t('capture.settings.transfer.limit'),
      )
    } catch (error) {
      setNote(error instanceof HubApiError ? error.message : t('capture.settings.storeFailed'))
    } finally {
      setBusy(false)
    }
  }

  const previewNow = async () => {
    if (text === null) return
    setBusy(true)
    setNote(null)
    try {
      const reply = await apiSend<PreviewReply>('/api/capture/settings/import', 'POST', {
        mode: 'preview',
        file: text,
        current,
        known: Object.keys(current),
      })
      setPreview(reply)
    } catch (error) {
      setPreview(null)
      setNote(error instanceof HubApiError ? error.message : t('capture.settings.storeFailed'))
    } finally {
      setBusy(false)
    }
  }

  const applyNow = async () => {
    if (text === null || preview === null) return
    setBusy(true)
    try {
      const reply = await apiSend<ApplyReply>('/api/capture/settings/import', 'POST', {
        mode: 'apply',
        file: text,
        current,
        known: Object.keys(current),
        accepted: preview.changes.map((change) => change.key),
      })
      const patch = patchFromFlatPreferences(settings, reply.preferences)
      const stored = save(patch)
      setPreview(null)
      setNote(
        stored
          ? t('capture.settings.transfer.applied', { count: reply.applied.length })
          : t('capture.settings.storeFailed'),
      )
    } catch (error) {
      setNote(error instanceof HubApiError ? error.message : t('capture.settings.storeFailed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel title={t('capture.settings.row.transfer.label')}>
      <div data-testid="capture-transfer-section" className="flex flex-col gap-3">
        <p className="text-sm opacity-70">{t('capture.settings.transfer.forbidden')}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" loading={busy} onClick={() => void exportNow()}>
            {t('capture.settings.transfer.export')}
          </Button>
          <input
            ref={picker}
            type="file"
            accept="application/json,.json"
            aria-label={t('capture.settings.transfer.import')}
            className="text-sm"
            onChange={(event) => {
              const file = event.target.files?.[0]
              setPreview(null)
              setNote(null)
              if (file === undefined) return
              void file.text().then((body) => setText(body))
            }}
          />
          <Button
            variant="secondary"
            loading={busy}
            disabled={text === null}
            onClick={() => void previewNow()}
          >
            {t('capture.settings.transfer.preview')}
          </Button>
        </div>

        {preview !== null && (
          <div data-testid="capture-transfer-preview" className="flex flex-col gap-2">
            <p className="text-sm font-medium">{t('capture.settings.transfer.previewTitle')}</p>
            {preview.changes.length === 0 ? (
              <p className="text-sm opacity-70">{t('capture.settings.transfer.noChanges')}</p>
            ) : (
              <table className="text-sm">
                <tbody>
                  {preview.changes.map((change) => (
                    <tr key={change.key}>
                      <td className="pe-2">{change.key}</td>
                      <td className="pe-2 opacity-70">{change.from}</td>
                      <td>{change.to}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {preview.unknown.length > 0 && (
              <p className="text-sm opacity-70">
                {t('capture.settings.transfer.unknown', { keys: preview.unknown.join(', ') })}
              </p>
            )}
            {preview.changes.length > 0 && (
              <Button loading={busy} onClick={() => void applyNow()}>
                {t('capture.settings.transfer.apply')}
              </Button>
            )}
          </div>
        )}
        {note !== null && (
          <p role="status" className="text-sm">
            {note}
          </p>
        )}
      </div>
    </Panel>
  )
}
