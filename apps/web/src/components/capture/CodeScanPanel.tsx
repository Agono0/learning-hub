'use client'

/**
 * Scan a printed code on `/capture/share` (spec 17.34 QRS-001, QRS-002; CAP-14).
 *
 * The camera is opened with `getUserMedia({ video: { facingMode: 'environment' } })` and read by the
 * browser's own `BarcodeDetector`, so the decode is on the device and works with no connection. A
 * browser without a detector gets one line saying so and the manual box, which is the same box a
 * person can always use. A decoded or typed code is shown (payload, type, host in large text and
 * the link warnings) before anything is saved. Nothing is opened, followed or looked up here, and
 * there is no "open" button on purpose. A `javascript:` style payload is refused and not saved.
 *
 * Save goes through `scanToCapture` into the device outbox with `scanProvenance()`, so the item
 * records `surface: 'scan'` and drains when online. The printed-page record is the `printed-page`
 * tag, which persists on the capture: the capture schema has no `fromPrintedPage` field, so the
 * panel does not send one (S22).
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  classifyScan,
  decodeQr,
  enqueueCapture,
  scanProvenance,
  scanToCapture,
  type ScanResult,
} from '@learning-hub/core/capture'
import { OUTBOX_ACCOUNT, drainLocalOutbox, localOutboxStore } from '@/lib/capture-outbox-store'
import { recordScan } from '@/lib/scan-history'
import { Button } from '@/ui/Button'
import { Badge, Callout } from '@/ui/Feedback'
import { TextArea, TextField } from '@/ui/Field'
import { Panel } from '@/ui/Panel'
import { useAppTranslator } from '@/lib/use-app-translator'
import './capture-lane-catalogs'

const CAPTURE_PATH = '/api/hud/capture'
const SCAN_INTERVAL_MS = 250

interface DetectedCode {
  rawValue: string
}
interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<DetectedCode[]>
}
type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorLike

function detectorCtor(): BarcodeDetectorCtor | null {
  if (typeof window === 'undefined' || !('BarcodeDetector' in window)) return null
  const ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector
  return typeof ctor === 'function' ? ctor : null
}

function newClientId(): string {
  return `scan-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function CodeScanPanel() {
  const { t } = useAppTranslator()
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<number | null>(null)
  const [supported, setSupported] = useState(true)
  const [cameraOn, setCameraOn] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [torchAvailable, setTorchAvailable] = useState(false)
  const [torchOn, setTorchOn] = useState(false)
  const [input, setInput] = useState('')
  // A camera read is held apart from the box so a Wi-Fi password is never printed back on screen.
  const [scanned, setScanned] = useState('')
  const [title, setTitle] = useState('')
  const [status, setStatus] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setSupported(detectorCtor() !== null)
  }, [])

  const stopCamera = useCallback(() => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current)
    timerRef.current = null
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setCameraOn(false)
    setTorchOn(false)
    setTorchAvailable(false)
  }, [])

  // The camera is never left running when the view goes away.
  useEffect(() => stopCamera, [stopCamera])

  const startCamera = async () => {
    const Detector = detectorCtor()
    if (!Detector) return
    setCameraError(null)
    setStatus(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      })
      streamRef.current = stream
      const video = videoRef.current
      if (video) {
        // Showing the preview is best effort: the detector reads the element either way.
        try {
          video.srcObject = stream
          void video.play?.()?.catch?.(() => undefined)
        } catch {
          // A preview that cannot attach does not stop the scan.
        }
      }
      const track = stream.getVideoTracks()[0] as MediaStreamTrack | undefined
      const caps = (track?.getCapabilities?.() ?? {}) as { torch?: boolean }
      setTorchAvailable(caps.torch === true)
      setCameraOn(true)
      const detector = new Detector({ formats: ['qr_code', 'ean_13', 'ean_8', 'upc_a'] })
      let busy = false
      timerRef.current = window.setInterval(() => {
        if (busy || !videoRef.current) return
        busy = true
        detector
          .detect(videoRef.current)
          .then((codes) => {
            const first = codes.find((c) => c.rawValue.trim() !== '')
            if (first) {
              setScanned(first.rawValue)
              setInput('')
              setTitle('')
              stopCamera()
            }
          })
          .catch(() => undefined)
          .finally(() => {
            busy = false
          })
      }, SCAN_INTERVAL_MS)
    } catch {
      stopCamera()
      setCameraError(t('capture.scan.camera.error'))
    }
  }

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0]
    if (!track) return
    const next = !torchOn
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as unknown as MediaTrackConstraintSet],
      })
      setTorchOn(next)
    } catch {
      setTorchAvailable(false)
    }
  }

  const code = scanned.trim() ? scanned : input
  // CAP-15: a code the camera reads goes into the scan history once, not on every render. A typed
  // code is not a scan and is not recorded; a blocked one is refused by `recordScan` itself.
  const recorded = useRef('')
  useEffect(() => {
    const read = scanned.trim()
    if (!read || read === recorded.current) return
    recorded.current = read
    recordScan(classifyScan(read))
  }, [scanned])
  const scan: ScanResult | null = code.trim() ? classifyScan(code) : null
  const decoded = code.trim() ? decodeQr(code) : null
  const payloadType =
    decoded === null ? null : decoded.payload.kind === 'url' ? 'url' : decoded.payload.payloadType

  const save = async () => {
    if (!scan || saving) return
    const body = scanToCapture(scan, title)
    if (!body) return
    setSaving(true)
    try {
      const clientId = newClientId()
      // The printed-page record is the tag: it persists. `fromPrintedPage` is not sent because
      // the capture schema has no such field (S22).
      const { fromPrintedPage: _notSent, ...provenance } = scanProvenance()
      const r = await enqueueCapture(localOutboxStore, {
        clientId,
        accountId: OUTBOX_ACCOUNT,
        path: CAPTURE_PATH,
        body: {
          ...body,
          sourceUrl: body.sourceUrl ?? '',
          sourceTitle: body.sourceTitle ?? undefined,
          tags: [...body.tags, 'printed-page'],
          ...provenance,
        },
        now: Date.now(),
      })
      if (!r.ok) {
        setStatus(t('capture.scan.code.queueFull'))
        return
      }
      if (localOutboxStore.isHeld(clientId)) {
        setStatus(t('capture.scan.code.storeRefused'))
        return
      }
      const res = await drainLocalOutbox()
      setStatus(res.sent > 0 ? t('l6c.share.saved') : t('l6c.share.queued'))
      setInput('')
      setScanned('')
      setTitle('')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Panel title={t('capture.scan.tab.scan')}>
      <div className="space-y-3">
        <p className="text-sm text-tertiary">{t('capture.scan.camera.hint')}</p>
        {supported ? (
          <div className="space-y-2">
            <div className="relative overflow-hidden rounded-lg border border-dashed border-neutral-500">
              <video
                ref={videoRef}
                aria-label={t('capture.scan.camera.view')}
                playsInline
                muted
                className={cameraOn ? 'aspect-square w-full object-cover' : 'hidden'}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {cameraOn ? (
                <Button variant="secondary" onClick={stopCamera}>
                  {t('capture.scan.camera.stop')}
                </Button>
              ) : (
                <Button onClick={() => void startCamera()}>{t('capture.scan.camera.open')}</Button>
              )}
              {cameraOn && torchAvailable && (
                <Button
                  variant="secondary"
                  aria-pressed={torchOn}
                  onClick={() => void toggleTorch()}
                >
                  {torchOn ? t('capture.scan.camera.torchOff') : t('capture.scan.camera.torchOn')}
                </Button>
              )}
            </div>
            {cameraError !== null && <Callout tone="warning">{cameraError}</Callout>}
          </div>
        ) : (
          <p className="text-sm">{t('capture.scan.camera.unsupported')}</p>
        )}

        <TextArea
          label={t('capture.scan.code.input')}
          value={input}
          onChange={(e) => {
            setInput(e.target.value)
            setScanned('')
            setStatus(null)
          }}
        />

        {scan && decoded && (
          <div className="space-y-2" aria-live="polite">
            <div className="flex flex-wrap gap-2">
              <Badge tone={scan.kind === 'blocked' ? 'danger' : 'neutral'}>
                {t(`l6c.scan.kind.${scan.kind}`)}
              </Badge>
              {payloadType !== null && (
                <Badge tone="neutral">{t('capture.scan.code.type', { type: payloadType })}</Badge>
              )}
            </div>
            {scan.kind === 'blocked' && <Callout tone="danger">{t('l6c.scan.blocked')}</Callout>}
            {scan.kind !== 'blocked' && (
              <p className="break-all rounded bg-black/20 p-2 text-sm">{scan.raw}</p>
            )}
            {scan.link && (
              <div className="space-y-1">
                <div className="text-sm text-tertiary">{t('l6c.scan.host')}</div>
                <div className="break-all text-2xl font-semibold">{scan.link.host}</div>
                {scan.link.clean ? (
                  <p className="text-sm">{t('l6c.scan.clean')}</p>
                ) : (
                  <ul className="list-disc space-y-1 ps-5 text-sm">
                    {scan.link.warnings.map((w) => (
                      <li key={w}>{t(`l6c.scan.w.${w}`)}</li>
                    ))}
                  </ul>
                )}
                <p className="text-xs text-tertiary">{t('l6c.scan.listNote')}</p>
              </div>
            )}
            {scan.kind === 'wifi' && <p className="text-sm">{t('l6c.scan.wifiNote')}</p>}
            {scan.kind !== 'blocked' && (
              <>
                <TextField
                  label={t('l6c.scan.title.label')}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
                <Button disabled={saving} onClick={() => void save()}>
                  {t('capture.scan.code.save')}
                </Button>
              </>
            )}
          </div>
        )}
        {status !== null && <Callout tone="success">{status}</Callout>}
      </div>
    </Panel>
  )
}
