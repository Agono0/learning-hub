/**
 * A photo read into text (spec 17.05, OCR-001).
 *
 * Recognition runs on the device by default; the server path exists only when the person opted in
 * and the notice says the image leaves the device. The image is kept at full resolution with the
 * text beside it, a correction marks the text as human and keeps the machine version, and a failure
 * keeps the image and offers a retry in another language.
 */

export const OCR_LANGUAGES = ['ar', 'en', 'mixed'] as const
export type OcrLanguage = (typeof OCR_LANGUAGES)[number]

export interface ScanRequest {
  onDeviceAvailable: boolean
  uploadOptIn: boolean
  language: OcrLanguage
}

/** Which engine runs, and whether anything leaves the device (rule 1). */
export function scanPlan(request: ScanRequest): {
  engine: 'device' | 'server' | 'none'
  uploads: boolean
  notice: string | null
} {
  if (request.onDeviceAvailable) {
    return { engine: 'device', uploads: false, notice: null }
  }
  if (request.uploadOptIn) {
    return { engine: 'server', uploads: true, notice: 'capture.ocr.uploadsImage' }
  }
  return { engine: 'none', uploads: false, notice: 'capture.ocr.needsOptIn' }
}

/** The image is stored at full resolution and the text is linked to it (rule 2). */
export function keepOriginal(
  imageRef: string,
  text: string,
): {
  image: { ref: string; fullResolution: true }
  text: { body: string; linkedTo: string }
} {
  return {
    image: { ref: imageRef, fullResolution: true },
    text: { body: text, linkedTo: imageRef },
  }
}

/** An edit marks the text as human and keeps the machine version for comparison (rule 3). */
export function correctedText(
  machine: string,
  human: string,
): { text: string; humanCorrected: true; machineKept: string } {
  return { text: human, humanCorrected: true, machineKept: machine }
}

export interface OcrBlock {
  id: string
  text: string
  confidence: number
  column: number
}

/**
 * Column order when the layout detector is confident, line order otherwise with a warning (rule 4).
 */
export function readingOrder(
  blocks: OcrBlock[],
  detectorConfident: boolean,
): { blocks: OcrBlock[]; order: 'column' | 'line'; warning: string | null } {
  if (!detectorConfident) {
    return { blocks: [...blocks], order: 'line', warning: 'capture.ocr.lineOrder' }
  }
  const ordered = [...blocks].sort((a, b) => a.column - b.column)
  return { blocks: ordered, order: 'column', warning: null }
}

/** Confidence is summarised per block, never as a percentage on every word (rule 5). */
export function confidenceSummary(blocks: OcrBlock[]): {
  perBlock: { id: string; confidence: number }[]
  average: number
  perWordPercentage: false
} {
  const perBlock = blocks.map((block) => ({ id: block.id, confidence: block.confidence }))
  const average =
    blocks.length === 0
      ? 0
      : blocks.reduce((total, block) => total + block.confidence, 0) / blocks.length
  return { perBlock, average: Math.round(average * 100) / 100, perWordPercentage: false }
}

/** A failed recognition keeps the image and offers a retry in another language (rule 6). */
export function failedScan(
  imageRef: string,
  language: OcrLanguage,
): {
  keepsImage: true
  imageRef: string
  retryWithLanguage: true
  language: OcrLanguage
  notice: string
} {
  return {
    keepsImage: true,
    imageRef,
    retryWithLanguage: true,
    language,
    notice: 'capture.ocr.failed',
  }
}
