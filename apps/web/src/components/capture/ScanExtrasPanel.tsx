'use client'

/**
 * Scan extras on `/capture/share` (spec 17.34 QRS-004 to QRS-007; CAP-15), beside the scan tab.
 *
 * A typed or pasted code is read here and recorded in the scan history on this device (kind, short
 * preview, time; a button clears it). A product barcode or an ISBN becomes a note whose title is the
 * code; an ISBN also shows a "Look it up" link that is only a link, never fetched. A vCard is shown as
 * text and is never parsed into a contact. The result is announced in a live region. There is no
 * source entry here: the source-entry store does not exist in this tree.
 */
import { useState } from 'react'
import {
  barcodeNote,
  classifyScan,
  contactAsText,
  enqueueCapture,
  scanProvenance,
  type ScanResult,
} from '@learning-hub/core/capture'
import { OUTBOX_ACCOUNT, drainLocalOutbox, localOutboxStore } from '@/lib/capture-outbox-store'
import {
  clearScanHistory,
  readScanHistory,
  recordScan,
  removeScan,
  type ScanHistoryRow,
} from '@/lib/scan-history'
import { Button } from '@/ui/Button'
import { Badge, Callout } from '@/ui/Feedback'
import { TextArea } from '@/ui/Field'
import { Panel } from '@/ui/Panel'
import { formatAppDateTime } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'
import { QrCreatePanel } from './QrCreatePanel'
import './capture-lane-catalogs'

export function ScanExtrasPanel() {
  const { t } = useAppTranslator()
  const [input, setInput] = useState('')
  const [scan, setScan] = useState<ScanResult | null>(null)
  const [history, setHistory] = useState<ScanHistoryRow[]>(() =>
    typeof window === 'undefined' ? [] : readScanHistory(),
  )
  const [status, setStatus] = useState<string | null>(null)

  const read = () => {
    if (!input.trim()) return
    const result = classifyScan(input)
    setScan(result)
    setHistory(recordScan(result))
    setStatus(
      result.kind === 'blocked'
        ? t('capture.scan.extras.decodedBlocked')
        : t('capture.scan.extras.decoded', { kind: t(`l6c.scan.kind.${result.kind}`) }),
    )
  }

  const note = scan ? barcodeNote(scan) : null
  const contact = scan ? contactAsText(scan) : null

  const saveNote = async () => {
    if (!note) return
    const clientId = `scan-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
    // The printed-page record is the tag: it persists. `fromPrintedPage` is not sent because the
    // capture schema has no such field (S22).
    const { fromPrintedPage: _notSent, ...provenance } = scanProvenance()
    const r = await enqueueCapture(localOutboxStore, {
      clientId,
      accountId: OUTBOX_ACCOUNT,
      path: '/api/hud/capture',
      body: {
        text: note.text,
        sourceUrl: '',
        sourceTitle: note.title,
        tags: [...note.tags, 'printed-page'],
        ...provenance,
      },
      now: Date.now(),
    })
    if (!r.ok) {
      setStatus(t('capture.scan.code.queueFull'))
      return
    }
    await drainLocalOutbox()
    setStatus(t('capture.scan.extras.savedNote', { title: note.title }))
  }

  return (
    <div className="space-y-3">
      <Panel title={t('capture.scan.extras.readTitle')}>
        <div className="space-y-3">
          <TextArea
            label={t('capture.scan.extras.input')}
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              setStatus(null)
            }}
          />
          <Button onClick={read}>{t('capture.scan.extras.readAction')}</Button>
          <div aria-live="polite" className="space-y-2">
            {status !== null && <Callout tone="success">{status}</Callout>}
            {scan !== null && scan.kind !== 'blocked' && (
              <Badge tone="neutral">{t(`l6c.scan.kind.${scan.kind}`)}</Badge>
            )}
          </div>
          {contact !== null && (
            <div className="space-y-1">
              <pre className="whitespace-pre-wrap break-all rounded bg-black/20 p-2 text-sm">
                {contact.text}
              </pre>
              <p className="text-xs text-tertiary">{t('capture.scan.extras.contactNote')}</p>
            </div>
          )}
          {note !== null && (
            <div className="space-y-2">
              <p className="text-sm">
                {t('capture.scan.extras.noteTitle')}:{' '}
                <span dir="auto" className="text-lg font-semibold">
                  {note.title}
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void saveNote()}>{t('capture.scan.extras.saveNote')}</Button>
                {note.lookupUrl !== null && (
                  <a
                    href={note.lookupUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center rounded-lg border px-4 text-sm underline"
                  >
                    {t('capture.scan.extras.lookup')}
                  </a>
                )}
              </div>
              <p className="text-xs text-tertiary">{t('capture.scan.extras.lookupNote')}</p>
            </div>
          )}
        </div>
      </Panel>

      <Panel title={t('capture.scan.extras.historyTitle')}>
        <div className="space-y-2">
          {history.length === 0 ? (
            <p className="text-sm text-tertiary">{t('capture.scan.extras.historyEmpty')}</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {history.map((row) => (
                <li key={`${row.at}-${row.kind}-${row.preview}`} className="break-all">
                  <span className="font-medium">{t(`l6c.scan.kind.${row.kind}`)}</span>
                  {row.preview !== '' && <span>{`: ${row.preview}`}</span>}
                  <span className="text-tertiary">{` (${formatAppDateTime(new Date(row.at))})`}</span>{' '}
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setHistory(removeScan(row))
                      setStatus(t('capture.scan.extras.historyRemoved'))
                    }}
                  >
                    {t('capture.scan.extras.historyRemove')}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <Button
            variant="secondary"
            disabled={history.length === 0}
            onClick={() => {
              clearScanHistory()
              setHistory([])
              setStatus(t('capture.scan.extras.historyCleared'))
            }}
          >
            {t('capture.scan.extras.historyClear')}
          </Button>
        </div>
      </Panel>

      <QrCreatePanel />
    </div>
  )
}
