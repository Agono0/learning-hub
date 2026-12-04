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
  type ScanHistoryRow,
} from '@/lib/scan-history'
import { Button } from '@/ui/Button'
import { Badge, Callout } from '@/ui/Feedback'
import { TextArea } from '@/ui/Field'
import { Panel } from '@/ui/Panel'
import { QrCreatePanel } from './QrCreatePanel'

const KIND_LABEL: Record<ScanResult['kind'], string> = {
  url: 'Web link',
  wifi: 'Wi-Fi network',
  contact: 'Contact card (text)',
  isbn: 'Book (ISBN)',
  ean: 'Product barcode',
  blocked: 'Blocked',
  text: 'Text',
}

export function ScanExtrasPanel() {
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
        ? 'Decoded: a blocked payload. Nothing was kept.'
        : `Decoded: ${KIND_LABEL[result.kind]}.`,
    )
  }

  const note = scan ? barcodeNote(scan) : null
  const contact = scan ? contactAsText(scan) : null

  const saveNote = async () => {
    if (!note) return
    const clientId = `scan-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
    const r = await enqueueCapture(localOutboxStore, {
      clientId,
      accountId: OUTBOX_ACCOUNT,
      path: '/api/hud/capture',
      body: {
        text: note.text,
        sourceUrl: '',
        sourceTitle: note.title,
        tags: [...note.tags, 'printed-page'],
        ...scanProvenance(),
      },
      now: Date.now(),
    })
    if (!r.ok) {
      setStatus('The queue on this device is full. Nothing was saved.')
      return
    }
    await drainLocalOutbox()
    setStatus(`Saved a note titled ${note.title}.`)
  }

  return (
    <div className="space-y-3">
      <Panel title="Read a code">
        <div className="space-y-3">
          <TextArea
            label="Type or paste a code"
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              setStatus(null)
            }}
          />
          <Button onClick={read}>Read this code</Button>
          <div aria-live="polite" className="space-y-2">
            {status !== null && <Callout tone="success">{status}</Callout>}
            {scan !== null && scan.kind !== 'blocked' && (
              <Badge tone="neutral">{KIND_LABEL[scan.kind]}</Badge>
            )}
          </div>
          {contact !== null && (
            <div className="space-y-1">
              <pre className="whitespace-pre-wrap break-all rounded bg-black/20 p-2 text-sm">
                {contact.text}
              </pre>
              <p className="text-xs text-tertiary">
                Shown as text only. It is not read into a contact and nothing is added to your
                contacts.
              </p>
            </div>
          )}
          {note !== null && (
            <div className="space-y-2">
              <p className="text-sm">
                Note title: <span className="text-lg font-semibold">{note.title}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void saveNote()}>Save as a note</Button>
                {note.lookupUrl !== null && (
                  <a
                    href={note.lookupUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center rounded-lg border px-4 text-sm underline"
                  >
                    Look it up
                  </a>
                )}
              </div>
              <p className="text-xs text-tertiary">
                Nothing is looked up unless you tap &quot;Look it up&quot;, which opens a book site
                in a new tab.
              </p>
            </div>
          )}
        </div>
      </Panel>

      <Panel title="Scan history">
        <div className="space-y-2">
          {history.length === 0 ? (
            <p className="text-sm text-tertiary">No scans yet on this device.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {history.map((row) => (
                <li key={`${row.at}-${row.kind}-${row.preview}`} className="break-all">
                  <span className="font-medium">{KIND_LABEL[row.kind]}</span>
                  {row.preview !== '' && <span>{`: ${row.preview}`}</span>}
                  <span className="text-tertiary">{` (${new Date(row.at).toLocaleString()})`}</span>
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
              setStatus('Scan history cleared.')
            }}
          >
            Clear scan history
          </Button>
        </div>
      </Panel>

      <QrCreatePanel />
    </div>
  )
}
