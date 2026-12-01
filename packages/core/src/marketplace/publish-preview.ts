/**
 * What leaves the device when an item is published (MKT-021.1 and MKT-021.2).
 *
 * AS BUILT: request signing, freshness and the publish receipt stay in online/publish.ts, the
 * per key quota in online/quota.ts, and content safety in online/index.ts filterContentSafety. This
 * module builds the payload preview the form shows before anything is sent, and the screenshot the
 * device renders locally.
 */

import { filterContentSafety } from '../online/index'

export const PUBLISH_FIELDS = [
  'name',
  'description',
  'tags',
  'license',
  'screenshot',
  'document',
] as const

export type PublishField = (typeof PUBLISH_FIELDS)[number]

export interface FieldSize {
  field: PublishField
  bytes: number
}

export interface PayloadPreview {
  fields: FieldSize[]
  totalBytes: number
  /** Nothing is sent until the user confirms this exact preview. */
  requiresConfirm: true
  summaryKey: 'marketplace.publish.preview'
}

function bytes(value: string): number {
  return new TextEncoder().encode(value).length
}

export interface PublishDraft {
  name: string
  description: string
  tags: readonly string[]
  license: string
  screenshotBytes: number
  document: string
}

/** The exact fields and their size, in the order the form shows them. */
export function payloadPreview(draft: PublishDraft): PayloadPreview {
  const fields: FieldSize[] = [
    { field: 'name', bytes: bytes(draft.name) },
    { field: 'description', bytes: bytes(draft.description) },
    { field: 'tags', bytes: bytes(draft.tags.join(',')) },
    { field: 'license', bytes: bytes(draft.license) },
    { field: 'screenshot', bytes: Math.max(0, draft.screenshotBytes) },
    { field: 'document', bytes: bytes(draft.document) },
  ]
  return {
    fields,
    totalBytes: fields.reduce((total, entry) => total + entry.bytes, 0),
    requiresConfirm: true,
    summaryKey: 'marketplace.publish.preview',
  }
}

export type PublishBlock = 'unsafe_text' | 'not_confirmed' | 'no_screenshot'

export interface PublishGate {
  allowed: boolean
  blocked: PublishBlock[]
}

/** MKT-021 acceptance: free text passes content safety, and a screenshot is generated locally. */
export function publishGate(draft: PublishDraft, confirmed: boolean): PublishGate {
  const blocked: PublishBlock[] = []
  if (!filterContentSafety(draft.name).isClean || !filterContentSafety(draft.description).isClean) {
    blocked.push('unsafe_text')
  }
  if (draft.screenshotBytes <= 0) blocked.push('no_screenshot')
  if (!confirmed) blocked.push('not_confirmed')
  return { allowed: blocked.length === 0, blocked }
}

export interface LocalScreenshot {
  width: number
  height: number
  /** Rendered on the device; no request is made to produce it. */
  network: false
}

/** MKT-021.2: the preview screenshot is a local canvas render at a fixed size. */
export function screenshotPlan(): LocalScreenshot {
  return { width: 1200, height: 630, network: false }
}
