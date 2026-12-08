'use client'

/**
 * Scan a page on `/ingest` (spec 17.05, OCR-001 to OCR-004).
 *
 * A photo becomes text, and the panel is honest about which engine did it:
 * - On-device recognition runs only when the browser exposes one (`TextDetector`). Nothing is
 *   uploaded and nothing leaves the device (OCR-001 rule 1).
 * - With no on-device engine and no upload opt-in, `scanPlan` answers `none` and the panel says so.
 *   The photo is still kept and the text is typed by the person: a page that was scanned is never
 *   lost because a browser lacks a detector.
 * - Upload is a switch the person turns on, and the notice beside it says the image leaves the
 *   device. It is off until then.
 *
 * Page quality is measured from the pixels, not assumed: darkness is one minus the mean luminance,
 * and blur is the drop in gradient energy across a downscaled copy. Both thresholds are the
 * module's proposals, so a retake is a suggestion with a reason and never a block (OCR-004 rule 5).
 *
 * Handwriting keeps the photo as the capture and offers the text in a collapsed panel; only a text
 * the person promotes is searchable (OCR-003 rules 2 to 4).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import {
  CAMERA_CONSTRAINTS,
  batchLine,
  cameraFailure,
  framingGuide,
  onBackground,
  permissionDenied,
  permissionPrompt,
  reorderPages,
  retakeHint,
  suggestCrop,
  type CapturedPage,
} from '@learning-hub/core/capture/camera-scan'
import {
  OCR_LANGUAGES,
  confidenceSummary,
  failedScan,
  keepOriginal,
  readingOrder,
  scanPlan,
  type OcrBlock,
  type OcrLanguage,
} from '@learning-hub/core/capture/ocr-scan'
import { compareFixture } from '@learning-hub/core/capture/ocr-fixtures'
import { handwritingDecision, promoteHandwriting } from '@learning-hub/core/capture/ocr-handwriting'
import { consentGate, consentRecordFor, type ConsentRecord } from '@learning-hub/core/capture'
import { localOutboxStore } from '@/lib/capture-outbox-store'
import { forgetConsent, readConsent, writeConsent } from '@/lib/capture-consent-store'
import { sendScanBatch, type ScanBatchPage } from '@/lib/capture-scan-batch'
import {
  SCAN_SETTING_IDS,
  appliesTo,
  resolveScanDefaults,
} from '@learning-hub/core/capture/scan-defaults'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, SelectField, TextArea, Toggle } from '@/ui'
import { formatAppPercent } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../capture-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

/** The shape the browser's own detector returns; it is not in the DOM lib yet. */
interface DetectedBlock {
  rawValue: string
  boundingBox?: { x: number; y: number; width: number; height: number }
  confidence?: number
}
type TextDetectorCtor = new () => { detect(source: CanvasImageSource): Promise<DetectedBlock[]> }

function textDetector(): TextDetectorCtor | null {
  if (typeof window === 'undefined') return null
  const ctor = (window as unknown as { TextDetector?: TextDetectorCtor }).TextDetector
  return typeof ctor === 'function' ? ctor : null
}

/** Darkness and blur from the pixels themselves, on a 160px copy so a phone photo is cheap. */
async function measure(file: File): Promise<{
  imageRef: string
  darkness: number
  blur: number
  crop: CapturedPage['crop']
}> {
  const url = URL.createObjectURL(file)
  const image = new Image()
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve()
    image.onerror = () => reject(new Error('unreadable image'))
    image.src = url
  })
  const width = 160
  const height = Math.max(1, Math.round((image.height / Math.max(1, image.width)) * width))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return { imageRef: url, darkness: 0, blur: 0, crop: null }
  context.drawImage(image, 0, 0, width, height)
  const { data } = context.getImageData(0, 0, width, height)
  const luma: number[] = []
  for (let i = 0; i < data.length; i += 4)
    luma.push(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2])
  const mean = luma.reduce((sum, value) => sum + value, 0) / Math.max(1, luma.length)
  let gradient = 0
  let counted = 0
  for (let y = 0; y < height; y += 1)
    for (let x = 1; x < width; x += 1) {
      gradient += Math.abs(luma[y * width + x] - luma[y * width + x - 1])
      counted += 1
    }
  const energy = counted === 0 ? 0 : gradient / counted
  return {
    imageRef: url,
    darkness: Math.min(1, Math.max(0, 1 - mean / 255)),
    // A flat page has almost no gradient; the divisor is a calibration, not a measurement.
    blur: Math.min(1, Math.max(0, 1 - energy / 45)),
    crop: suggestCrop(luma, width, height),
  }
}

/** A photo kept as sent when it is small, else re-encoded as a JPEG no wider than 2400px (cap: 8 MB). */
const KEEP_BYTES = 4 * 1024 * 1024

async function toBase64(blob: Blob): Promise<string> {
  const buffer = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  for (let i = 0; i < buffer.length; i += 0x8000)
    binary += String.fromCharCode(...buffer.subarray(i, i + 0x8000))
  return btoa(binary)
}

async function keptImage(file: File): Promise<{ mimeType: string; dataBase64: string } | null> {
  const accepted = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']
  if (accepted.includes(file.type) && file.size <= KEEP_BYTES)
    return { mimeType: file.type, dataBase64: await toBase64(file) }
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.85),
    )
    return blob ? { mimeType: 'image/jpeg', dataBase64: await toBase64(blob) } : null
  } catch {
    // A photo the browser cannot re-encode is not sent as an image; its text is still saved.
    return null
  }
}

const newSessionId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 20)
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

export function CameraScanPanel({ onCaptured }: { onCaptured?: () => void }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  // The defaults from Settings → Capture → Scanning (CAP-17). The stored values arrive after mount.
  const storedLanguages = useStoredSetting<string[]>(SCAN_SETTING_IDS.languages)
  const storedHandwriting = useStoredSetting<boolean>(SCAN_SETTING_IDS.handwriting)
  const storedKeepImage = useStoredSetting<boolean>(SCAN_SETTING_IDS.keepImage)
  const defaults = useMemo(
    () =>
      resolveScanDefaults({
        languages: storedLanguages,
        handwriting: storedHandwriting,
        keepImage: storedKeepImage,
      }),
    [storedLanguages, storedHandwriting, storedKeepImage],
  )

  const [pages, setPages] = useState<CapturedPage[]>([])
  const [language, setLanguage] = useState<OcrLanguage>(defaults.language)
  const [uploadOptIn, setUploadOptIn] = useState(false)
  const [handwriting, setHandwriting] = useState(defaults.handwriting)
  // The scan's own settings, frozen when its first page is taken: a settings change after that
  // applies to the next scan only (rule 5).
  const scanStartedAt = useRef<number | null>(null)
  const scanKeepImage = useRef(defaults.keepImage)
  const latestDefaults = useRef({ defaults, changedAt: Date.now() })
  useEffect(() => {
    latestDefaults.current = { defaults, changedAt: Date.now() }
    const started = scanStartedAt.current
    if (started !== null && appliesTo(latestDefaults.current.changedAt, started) === 'new-scans')
      return
    setLanguage(defaults.language)
    setHandwriting(defaults.handwriting)
    scanKeepImage.current = defaults.keepImage
  }, [defaults])
  const [texts, setTexts] = useState<Record<string, { machine: string; human: string }>>({})
  const [promoted, setPromoted] = useState<Record<string, boolean>>({})
  const [status, setStatus] = useState<'idle' | 'reading' | 'saving' | 'saved' | 'failed'>('idle')
  const [blocks, setBlocks] = useState<Record<string, OcrBlock[]>>({})
  const [notice, setNotice] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const pageSeq = useRef(0)
  // The photo of each page, kept to send with its text (OCR-001 rule 2).
  const files_ = useRef<Record<string, File>>({})
  // One id per scan: the keys of every page come from it, so a resent batch cannot double a page.
  const sessionId = useRef(newSessionId())
  const [batchLine_, setBatchLine] = useState<ReturnType<typeof batchLine> | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [camera, setCamera] = useState<
    'closed' | 'asking' | 'declined' | 'open' | 'denied' | 'unavailable'
  >('closed')
  /**
   * What this device remembered about the camera (CAP-23). The question is asked once per device:
   * after an Allow, pressing the camera button opens it directly, and a "not now" leaves only this
   * button off with a way back on this screen.
   */
  const [cameraRecord, setCameraRecord] = useState<ConsentRecord | null>(null)
  const cameraConsent = consentGate('camera', cameraRecord)

  useEffect(() => {
    setCameraRecord(readConsent('camera'))
  }, [])

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setCamera((c) => (c === 'open' || c === 'asking' ? 'closed' : c))
  }, [])
  // Leaving the page or the tab turns the camera off; the pages already taken stay (rule 6).
  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === 'hidden') stopCamera()
    }
    document.addEventListener('visibilitychange', onHidden)
    return () => {
      document.removeEventListener('visibilitychange', onHidden)
      streamRef.current?.getTracks().forEach((track) => track.stop())
    }
  }, [stopCamera])

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamera('unavailable')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia(CAMERA_CONSTRAINTS)
      streamRef.current = stream
      setCamera('open')
      // The video element mounts with the open state; attach on the next frame.
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          void videoRef.current.play?.()
        }
      })
    } catch (error) {
      const state = cameraFailure(error)
      // A browser refusal is remembered, so the next press says where the camera is turned back on
      // instead of showing the same question again.
      if (state === 'denied') {
        writeConsent('camera', consentRecordFor('refused'))
        setCameraRecord('blocked')
      }
      setCamera(state)
    }
  }

  const shoot = async () => {
    const video = videoRef.current
    if (!video || video.videoWidth === 0) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')?.drawImage(video, 0, 0)
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.9),
    )
    if (!blob) return
    const file = new File([blob], `camera-${Date.now()}.jpg`, {
      type: 'image/jpeg',
      lastModified: Date.now(),
    })
    await addFiles([file])
  }

  const detector = textDetector()
  const plan = scanPlan({ onDeviceAvailable: detector !== null, uploadOptIn, language })

  const addFiles = useCallback(
    async (files: ArrayLike<File> | null) => {
      if (!files || files.length === 0) return
      if (scanStartedAt.current === null) scanStartedAt.current = Date.now()
      setStatus('reading')
      const next: CapturedPage[] = []
      for (const file of Array.from(files).slice(0, 20)) {
        try {
          const measured = await measure(file)
          const page: CapturedPage = {
            id: `${file.name}-${file.lastModified}-${(pageSeq.current += 1)}`,
            imageRef: measured.imageRef,
            darkness: measured.darkness,
            blur: measured.blur,
            crop: measured.crop,
          }
          files_.current[page.id] = file
          next.push(page)
          // Recognition only when a detector exists; otherwise the person types, and the photo is
          // still the capture (OCR-001 rule 1).
          if (detector && !handwriting) {
            try {
              const image = new Image()
              image.src = page.imageRef
              await new Promise<void>((resolve) => {
                image.onload = () => resolve()
                image.onerror = () => resolve()
              })
              const blocks = await new detector().detect(image)
              const ocrBlocks: OcrBlock[] = blocks.map((block, index) => ({
                id: `${page.id}-${index}`,
                text: block.rawValue,
                confidence: block.confidence ?? 1,
                column: Math.round((block.boundingBox?.x ?? index) / 100),
              }))
              const ordered = readingOrder(ocrBlocks, ocrBlocks.length > 0)
              setBlocks((prev) => ({ ...prev, [page.id]: ordered.blocks }))
              if (ordered.warning !== null) setNotice(t(ordered.warning))
              const machine = ordered.blocks.map((block) => block.text).join('\n')
              setTexts((prev) => ({ ...prev, [page.id]: { machine, human: machine } }))
            } catch {
              setNotice(t(failedScan(page.imageRef, language).notice))
              setTexts((prev) => ({ ...prev, [page.id]: { machine: '', human: '' } }))
            }
          }
        } catch {
          // An unreadable file is not a page; the rest of the batch still lands.
        }
      }
      setPages((prev) => [...prev, ...next])
      setStatus('idle')
    },
    [detector, handwriting, language, t],
  )

  // With every page gone there is no scan in progress, so the settings apply again.
  useEffect(() => {
    if (pages.length === 0 && status === 'idle' && scanStartedAt.current !== null) {
      scanStartedAt.current = null
      const next = latestDefaults.current.defaults
      setLanguage(next.language)
      setHandwriting(next.handwriting)
      scanKeepImage.current = next.keepImage
    }
  }, [pages.length, status])

  const move = (from: number, to: number) => setPages((prev) => reorderPages(prev, from, to))

  const save = async () => {
    if (pages.length === 0) return
    setStatus('saving')
    setBatchLine(null)
    const batch: ScanBatchPage[] = []
    for (const [index, page] of pages.entries()) {
      const text = (texts[page.id]?.human ?? '').trim()
      const kept = keepOriginal(page.imageRef, text)
      const body = handwriting && !promoted[page.id] ? '' : kept.text.body
      const file = files_.current[page.id]
      batch.push({
        id: page.id,
        // A page with no text still becomes a capture, named by its place in the scan.
        text: body === '' ? `Scanned page ${index + 1}` : body,
        image:
          file && (handwriting || scanKeepImage.current)
            ? ((await keptImage(file)) ?? undefined)
            : undefined,
      })
    }
    // Each page is queued as its own item before anything is sent, then the outbox drains: a
    // failure leaves the pages that did not go queued, not lost, and the keys make a resend safe.
    const result = await sendScanBatch(localOutboxStore, sessionId.current, batch)
    if (!result.ok) {
      // The outbox is full: nothing was queued, so every page is told as failed and stays on screen.
      setBatchLine(batchLine(pages.map(() => 'failed' as const)))
      setStatus('failed')
      return
    }
    setBatchLine(result.line)
    // Pages that went are cleared; the ones still queued or failed stay on screen and in the outbox.
    const savedIds = new Set(
      pages.filter((_, i) => result.states[i] === 'saved').map((page) => page.id),
    )
    setPages((prev) => prev.filter((page) => !savedIds.has(page.id)))
    if (result.line.queued === 0 && result.line.failed === 0) {
      sessionId.current = newSessionId()
      // The scan is over: the next one opens with whatever the settings say now.
      scanStartedAt.current = null
      const next = latestDefaults.current.defaults
      setLanguage(next.language)
      setHandwriting(next.handwriting)
      scanKeepImage.current = next.keepImage
      setStatus('saved')
    } else setStatus('failed')
    if (savedIds.size > 0) onCaptured?.()
  }

  return (
    <div className="space-y-3">
      <p className="text-sm opacity-80">{t('capture.camera.hint')}</p>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          disabled={camera === 'open' || camera === 'asking'}
          onClick={() => {
            // Nothing opens before the answer: the press asks once, starts, or says how to turn the
            // camera back on (CAP-23).
            if (cameraConsent.action === 'start') void startCamera()
            else if (cameraConsent.action === 'declined') setCamera('declined')
            else if (cameraConsent.action === 'reEnable') setCamera('denied')
            else setCamera('asking')
          }}
        >
          {t('capture.camera.open')}
        </Button>
        <Button variant="secondary" onClick={() => inputRef.current?.click()}>
          {t('capture.camera.add')}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          multiple
          className="sr-only"
          onChange={(e) => void addFiles(e.target.files)}
        />
      </div>

      {/* Our own sentence first, then the browser's permission (rule 1); denied keeps the file path. */}
      {camera === 'asking' && (
        <GlassPanel radius={18} className="space-y-2 p-3" data-testid="camera-permission">
          <p className="text-sm">{t(permissionPrompt(uploadOptIn).template)}</p>
          <div className="flex gap-2">
            <Button
              onClick={() => {
                writeConsent('camera', consentRecordFor('allowed'))
                setCameraRecord('granted')
                void startCamera()
              }}
            >
              {t('capture.camera.allow')}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                writeConsent('camera', consentRecordFor('declined'))
                setCameraRecord('declined')
                setCamera('declined')
              }}
            >
              {t('capture.camera.notNow')}
            </Button>
          </div>
        </GlassPanel>
      )}
      {camera === 'declined' && (
        <div className="flex flex-wrap items-center gap-2" data-testid="camera-declined">
          <Callout tone="warning">{t('capture.consent.declined.camera')}</Callout>
          <Button
            variant="secondary"
            onClick={() => {
              forgetConsent('camera')
              setCameraRecord(null)
              setCamera('asking')
            }}
          >
            {t('capture.consent.askAgain')}
          </Button>
        </div>
      )}
      {camera === 'denied' && (
        <Callout tone="warning">
          {t('capture.camera.denied')}
          {permissionDenied().importFromFile ? ` ${t('capture.camera.deniedImport')}` : ''}
        </Callout>
      )}
      {camera === 'unavailable' && (
        <Callout tone="warning">{t('capture.camera.unavailable')}</Callout>
      )}
      {camera === 'open' && (
        <div className="space-y-2" data-testid="camera-live">
          <div className="relative max-w-md overflow-hidden rounded-lg bg-black">
            <video ref={videoRef} playsInline muted className="w-full" />
            {/* The framing guide: where the page should sit. A guide, not a crop. */}
            <div
              aria-hidden="true"
              data-testid="camera-guide"
              className="pointer-events-none absolute rounded-md border-2 border-dashed border-white/80"
              style={{ inset: '8%' }}
            />
          </div>
          <p className="text-xs opacity-70">{t('capture.camera.guide')}</p>
          <div className="flex gap-2">
            <Button onClick={() => void shoot()}>{t('capture.camera.shoot')}</Button>
            <Button variant="ghost" onClick={stopCamera}>
              {t('capture.camera.close')}
            </Button>
          </div>
        </div>
      )}

      {/* The language control gets its own row so its label starts where the row starts, lined up
          with the button above rather than floating over the middle of the card. */}
      <div className="max-w-sm text-start">
        <SelectField
          label={t('capture.camera.text')}
          value={language}
          onChange={(e) => setLanguage(e.target.value as OcrLanguage)}
        >
          {OCR_LANGUAGES.map((code) => (
            <option key={code} value={code}>
              {t(`capture.camera.lang.${code}`)}
            </option>
          ))}
        </SelectField>
      </div>

      {/* Both switches sit on one column: label from the left, state word and switch at the same
          right edge, so the card reads as one form rather than two rows that happen to be here. */}
      <div className="space-y-2">
        <Toggle
          checked={uploadOptIn}
          onChange={setUploadOptIn}
          label={t('capture.camera.uploadToggle')}
        />
        <Toggle
          checked={handwriting}
          onChange={setHandwriting}
          label={t('capture.handwriting.heading')}
        />
      </div>

      {handwriting && (
        <p className="text-xs opacity-70" data-testid="handwriting-note">
          {t('capture.settings.handwritingLowerQuality')}
        </p>
      )}

      <Callout tone={plan.engine === 'none' ? 'warning' : 'neutral'}>
        {plan.engine === 'none'
          ? t('capture.ocr.needsOptIn')
          : plan.engine === 'device'
            ? t('capture.camera.engineDevice')
            : t('capture.ocr.uploadsImage')}
      </Callout>

      {pages.length === 0 ? null : (
        <ol className="space-y-3">
          {pages.map((page, index) => {
            const hint = retakeHint(page)
            const entry = texts[page.id]
            const quality =
              entry && entry.machine !== '' && entry.human !== entry.machine
                ? compareFixture('handwriting', entry.machine, entry.human)
                : null
            const hand = handwritingDecision(
              { cer: quality?.cer ?? 0, text: entry?.human ?? '', imageRef: page.imageRef },
              handwriting,
            )
            return (
              <li key={page.id} className="panel space-y-2 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium">
                    {t('capture.camera.page', { index: index + 1 })}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="ghost"
                      disabled={index === 0}
                      onClick={() => move(index, index - 1)}
                    >
                      {t('capture.camera.moveUp')}
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={index === pages.length - 1}
                      onClick={() => move(index, index + 1)}
                    >
                      {t('capture.camera.moveDown')}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() =>
                        setPages((prev) => onBackground(prev.filter((p) => p.id !== page.id)).pages)
                      }
                    >
                      {t('capture.camera.remove')}
                    </Button>
                  </div>
                </div>

                {/* The page image is the page itself, not a thumbnail to optimise. */}
                <div className="relative inline-block">
                  <img src={page.imageRef} alt="" className="max-h-48 rounded-lg object-contain" />
                  {page.crop && framingGuide(page.crop).suggested && (
                    <div
                      aria-hidden="true"
                      data-testid="crop-suggestion"
                      className="pointer-events-none absolute rounded-sm border-2 border-dashed border-amber-400"
                      style={{
                        left: `${page.crop.x * 100}%`,
                        top: `${page.crop.y * 100}%`,
                        width: `${page.crop.width * 100}%`,
                        height: `${page.crop.height * 100}%`,
                      }}
                    />
                  )}
                </div>
                {page.crop && <p className="text-xs opacity-70">{t('capture.camera.cropHint')}</p>}

                {hint.retake && (
                  <Callout tone="warning">
                    {hint.reason === 'dark'
                      ? t('capture.camera.dark')
                      : t('capture.camera.blurred')}
                  </Callout>
                )}

                <TextArea
                  label={t('capture.camera.text')}
                  hint={t('capture.camera.textHint')}
                  rows={3}
                  value={entry?.human ?? ''}
                  onChange={(e) =>
                    setTexts((prev) => ({
                      ...prev,
                      [page.id]: {
                        machine: prev[page.id]?.machine ?? '',
                        human: e.target.value,
                      },
                    }))
                  }
                />

                {blocks[page.id]?.some((block) => block.confidence < 1) && (
                  <p className="text-xs opacity-70">
                    {t('capture.camera.confidence', {
                      average: confidenceSummary(blocks[page.id]).average,
                    })}
                  </p>
                )}

                {quality && (
                  <p className="text-xs opacity-70">
                    {/* One decimal, from the formatter (#6951): the sign belongs to the reader. */}
                    {t('capture.camera.quality', {
                      cer: formatAppPercent(quality.cer, { fractionDigits: 1 }),
                    })}{' '}
                    {t('capture.camera.qualityNote')}
                  </p>
                )}

                {handwriting && hand.suggestsText && (
                  <details className="text-sm">
                    <summary className="cursor-pointer">{t('capture.handwriting.hint')}</summary>
                    <div className="mt-2 flex items-center gap-2">
                      <Button
                        variant="secondary"
                        onClick={() => {
                          promoteHandwriting(entry?.human ?? '', {
                            x: 0,
                            y: 0,
                            width: 1,
                            height: 1,
                          })
                          setPromoted((prev) => ({ ...prev, [page.id]: true }))
                        }}
                      >
                        {t('capture.handwriting.promote')}
                      </Button>
                      {promoted[page.id] ? (
                        <span className="opacity-70">{entry?.human}</span>
                      ) : null}
                    </div>
                  </details>
                )}
              </li>
            )
          })}
        </ol>
      )}

      {notice !== null && <Callout tone="warning">{notice}</Callout>}

      {pages.length > 0 && (
        <div className="flex items-center gap-2">
          <Button loading={status === 'saving'} onClick={() => void save()}>
            {t('capture.camera.save')}
          </Button>
          {status === 'saved' && batchLine_ === null && (
            <span className="text-sm opacity-80">{t('capture.camera.saved')}</span>
          )}
        </div>
      )}
      {batchLine_ !== null && (
        <p role="status" data-testid="batch-line" className="text-sm opacity-80">
          {t(batchLine_.template, batchLine_.params)}
        </p>
      )}
    </div>
  )
}
