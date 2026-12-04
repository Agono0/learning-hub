'use client'

/**
 * Make a QR code for a link on `/capture/share` (spec 17.34 QRS-003). The code is built on this device
 * by `encodeQr`, with no network and no library, and drawn as an SVG. The screen names its size and
 * its error-correction level. Only web links (http and https) are accepted, and nothing is opened.
 */
import { useState } from 'react'
import { assessLink, encodeQr, qrDescription, QR_MAX_BYTES } from '@learning-hub/core/capture'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { TextField } from '@/ui/Field'
import { Panel } from '@/ui/Panel'

const QUIET = 4

export function QrCreatePanel({ itemLink }: { itemLink?: string }) {
  const [link, setLink] = useState('')
  const [made, setMade] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const make = (value: string) => {
    const text = value.trim()
    setMade(null)
    if (assessLink(text) === null) {
      setError('Enter a web link that starts with http:// or https://.')
      return
    }
    if (encodeQr(text) === null) {
      setError(`That link is too long for a code. The limit is ${QR_MAX_BYTES} bytes.`)
      return
    }
    setError(null)
    setMade(text)
  }

  const qr = made === null ? null : encodeQr(made)
  const page = itemLink ?? (typeof window === 'undefined' ? '' : window.location.href)

  return (
    <Panel title="Create a QR code">
      <div className="space-y-3">
        <p className="text-sm text-tertiary">
          Make a code for a link so someone can scan it. It is made on this device and nothing is
          sent anywhere.
        </p>
        <TextField label="Link to encode" value={link} onChange={(e) => setLink(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => make(link)}>Create code</Button>
          {page !== '' && (
            <Button
              variant="secondary"
              onClick={() => {
                setLink(page)
                make(page)
              }}
            >
              Use this page&apos;s link
            </Button>
          )}
        </div>
        {error !== null && <Callout tone="warning">{error}</Callout>}
        {qr !== null && (
          <div className="space-y-2" aria-live="polite">
            <svg
              role="img"
              aria-label={`QR code for ${made}`}
              viewBox={`0 0 ${qr.size + QUIET * 2} ${qr.size + QUIET * 2}`}
              className="h-64 w-64 max-w-full rounded bg-white"
              shapeRendering="crispEdges"
            >
              <rect width="100%" height="100%" fill="#fff" />
              {qr.modules.flatMap((row, r) =>
                row.map((dark, c) =>
                  dark ? (
                    <rect
                      key={`${r}-${c}`}
                      x={c + QUIET}
                      y={r + QUIET}
                      width="1"
                      height="1"
                      fill="#000"
                    />
                  ) : null,
                ),
              )}
            </svg>
            <p className="text-sm">{qrDescription(qr)}</p>
            <p className="break-all text-xs text-tertiary">{made}</p>
          </div>
        )}
      </div>
    </Panel>
  )
}
