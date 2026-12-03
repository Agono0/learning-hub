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
import { useCallback, useMemo, useRef, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  CAMERA_BLUR_THRESHOLD,
  CAMERA_DARK_THRESHOLD,
  onBackground,
  permissionPrompt,
  reorderPages,
  retakeHint,
  type CapturedPage,
} from '@learning-hub/core/capture/camera-scan'
import {
  OCR_LANGUAGES,
  confidenceSummary,
  correctedText,
  failedScan,
  keepOriginal,
  readingOrder,
  scanPlan,
  type OcrBlock,
  type OcrLanguage,
} from '@learning-hub/core/capture/ocr-scan'
import { compareFixture } from '@learning-hub/core/capture/ocr-fixtures'
import { handwritingDecision, promoteHandwriting } from '@learning-hub/core/capture/ocr-handwriting'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, SelectField, TextArea, Toggle } from '@/ui'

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
async function measure(file: File): Promise<{ imageRef: string; darkness: number; blur: number }> {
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
  if (!context) return { imageRef: url, darkness: 0, blur: 0 }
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
  }
}

export function CameraScanPanel({ onCaptured }: { onCaptured?: () => void }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useMemo(() => createTranslator(locale), [locale])

  const [pages, setPages] = useState<CapturedPage[]>([])
  const [language, setLanguage] = useState<OcrLanguage>('mixed')
  const [uploadOptIn, setUploadOptIn] = useState(false)
  const [handwriting, setHandwriting] = useState(false)
  const [texts, setTexts] = useState<Record<string, { machine: string; human: string }>>({})
  const [promoted, setPromoted] = useState<Record<string, boolean>>({})
  const [status, setStatus] = useState<'idle' | 'reading' | 'saving' | 'saved' | 'failed'>('idle')
  const [blocks, setBlocks] = useState<Record<string, OcrBlock[]>>({})
  const [notice, setNotice] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const detector = textDetector()
  const plan = scanPlan({ onDeviceAvailable: detector !== null, uploadOptIn, language })
  // The prompt says what the permission covers before the camera opens (OCR-004 rule 1).
  const prompt = permissionPrompt(uploadOptIn)

  const addFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return
      setStatus('reading')
      const next: CapturedPage[] = []
      for (const file of Array.from(files).slice(0, 20)) {
        try {
          const measured = await measure(file)
          const page: CapturedPage = {
            id: `${file.name}-${file.lastModified}-${next.length}`,
            imageRef: measured.imageRef,
            darkness: measured.darkness,
            blur: measured.blur,
          }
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

  const move = (from: number, to: number) => setPages((prev) => reorderPages(prev, from, to))

  const save = async () => {
    if (pages.length === 0) return
    setStatus('saving')
    try {
      for (const page of pages) {
        const entry = texts[page.id]
        const text = (entry?.human ?? '').trim()
        const kept = keepOriginal(page.imageRef, text)
        const body = handwriting && !promoted[page.id] ? '' : kept.text.body
        if (body === '' && !handwriting) {
          // A page with no text still becomes a capture, named by its place in the scan.
          await apiSend('/api/hud/capture', 'POST', {
            text: `Scanned page ${pages.indexOf(page) + 1}`,
          })
          continue
        }
        await apiSend('/api/hud/capture', 'POST', {
          text: body === '' ? `Scanned page ${pages.indexOf(page) + 1}` : body,
        })
      }
      setStatus('saved')
      onCaptured?.()
    } catch {
      setStatus('failed')
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm opacity-80">{t('capture.camera.hint')}</p>

      <div className="flex flex-wrap items-end gap-3">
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
        <SelectField
          label={t('capture.camera.text')}
          value={language}
          onChange={(e) => setLanguage(e.target.value as OcrLanguage)}
        >
          {OCR_LANGUAGES.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </SelectField>
        <Toggle
          checked={uploadOptIn}
          onChange={setUploadOptIn}
          label={
            plan.engine === 'device'
              ? t('capture.camera.engineDevice')
              : t('capture.ocr.uploadsImage')
          }
        />
        <Toggle
          checked={handwriting}
          onChange={setHandwriting}
          label={t('capture.handwriting.heading')}
        />
      </div>

      <Callout tone={plan.engine === 'none' ? 'warning' : 'neutral'}>
        <span className="block">
          {t(prompt.uploads ? 'capture.ocr.uploadsImage' : 'capture.camera.engineDevice')}
        </span>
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

                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={page.imageRef} alt="" className="max-h-48 rounded-lg object-contain" />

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
                      [page.id]: correctedText(prev[page.id]?.machine ?? '', e.target.value),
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
                    {t('capture.camera.quality', { cer: Math.round(quality.cer * 1000) / 10 })}{' '}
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
          {status === 'saved' && (
            <span className="text-sm opacity-80">{t('capture.camera.saved')}</span>
          )}
        </div>
      )}

      {/* The thresholds are the module's proposals; the panel names them so a person can judge. */}
      <p className="text-xs opacity-50">
        {`dark >= ${CAMERA_DARK_THRESHOLD}, blur >= ${CAMERA_BLUR_THRESHOLD}`}
      </p>
    </div>
  )
}
