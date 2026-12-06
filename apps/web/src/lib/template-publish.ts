/**
 * Publish a template release to a share channel (VTB-410). The channel holds one item per node
 * group (see core template-package/channel-items); the first publish creates and hosts the
 * channel with invite visibility (private until the creator shares an invite, VTB-410 rule 5; the publish dialog can choose link access after a second confirmation, VTB-430),
 * later releases publish the next version into the same channel. The template-to-channel link is
 * remembered on this device.
 */
import type { StoredRelease } from '@learning-hub/core/template-editor'
import { templateToChannelItems } from '@learning-hub/core/template-package'
import { shareAction } from '@/components/share/api'
import { shareLinkFor } from '@/lib/share-links'

const CHANNELS_KEY = 'learning-hub.template-channels.v1'
const HANDLE_KEY = 'lh-share-handle'
const VISIBILITY_KEY = 'learning-hub.template-visibility.v1'

export function readTemplateChannelId(templateId: string): string | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(CHANNELS_KEY)
    const map = raw ? (JSON.parse(raw) as Record<string, unknown>) : {}
    const id = map[templateId]
    return typeof id === 'string' ? id : null
  } catch {
    return null
  }
}

function writeTemplateChannelId(templateId: string, channelId: string): void {
  try {
    const raw = window.localStorage.getItem(CHANNELS_KEY)
    const map = raw ? (JSON.parse(raw) as Record<string, unknown>) : {}
    map[templateId] = channelId
    window.localStorage.setItem(CHANNELS_KEY, JSON.stringify(map))
  } catch {
    // the link is re-created on the next publish
  }
}

/** The visibility a template's channel was created with, kept on this device (VTB-430 rule 3). */
export function readTemplateVisibility(templateId: string): 'invite' | 'link' | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(VISIBILITY_KEY)
    const map = raw ? (JSON.parse(raw) as Record<string, unknown>) : {}
    const v = map[templateId]
    return v === 'invite' || v === 'link' ? v : null
  } catch {
    return null
  }
}

function writeTemplateVisibility(templateId: string, visibility: 'invite' | 'link'): void {
  try {
    const raw = window.localStorage.getItem(VISIBILITY_KEY)
    const map = raw ? (JSON.parse(raw) as Record<string, unknown>) : {}
    map[templateId] = visibility
    window.localStorage.setItem(VISIBILITY_KEY, JSON.stringify(map))
  } catch {
    // the dialog then shows the safer invite wording on the next publish
  }
}

export function readAuthorHandle(): string {
  if (typeof window === 'undefined') return ''
  try {
    return window.localStorage.getItem(HANDLE_KEY) ?? ''
  } catch {
    return ''
  }
}

export function rememberAuthorHandle(handle: string): void {
  try {
    window.localStorage.setItem(HANDLE_KEY, handle)
  } catch {
    /* used for this publish only */
  }
}

function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return slug === '' ? 'template' : slug
}

function randomSuffix(): string {
  const bytes = new Uint8Array(3)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export type PublishTemplateResult =
  | { ok: true; channelId: string; link: string | null; version: number; created: boolean }
  | { ok: false; message: string }

export async function publishTemplateRelease(
  release: StoredRelease,
  input: {
    authorHandle: string
    changelog?: string
    visibility?: 'invite' | 'link'
    /** The second confirmation for link access, sent so the host can check it too. */
    linkConfirmed?: boolean
  },
): Promise<PublishTemplateResult> {
  const mapped = templateToChannelItems(release.doc)
  if (!mapped.ok) return { ok: false, message: mapped.message }
  const changelog = input.changelog?.trim() || `Release ${release.version}`
  if (!input.authorHandle.trim()) return { ok: false, message: 'handle-required' }
  const existing = readTemplateChannelId(release.doc.templateId)
  if (existing) {
    const updated = await shareAction<{
      ok?: boolean
      error?: string
      manifest?: { currentVersion?: number }
    }>({
      action: 'host-publish',
      channelId: existing,
      items: mapped.items,
      changelog,
      ...(input.visibility
        ? { visibility: input.visibility, linkConfirmed: input.linkConfirmed === true }
        : {}),
    })
    if (updated.ok === false) return { ok: false, message: updated.error ?? 'publish was refused' }
    if (input.visibility) writeTemplateVisibility(release.doc.templateId, input.visibility)
    return {
      ok: true,
      channelId: existing,
      link: shareLinkFor({ channelId: existing }),
      version: updated.manifest?.currentVersion ?? 0,
      created: false,
    }
  }
  const channelId = `${slugify(release.doc.title)}-${randomSuffix()}`
  const created = await shareAction<{ manifest?: Record<string, unknown> }>({
    action: 'create',
    channelId,
    type: 'template',
    title: release.doc.title,
    authorHandle: input.authorHandle,
    visibility: input.visibility ?? 'invite',
    items: mapped.items,
    changelog,
  })
  if (!created.manifest) return { ok: false, message: 'channel was not created' }
  const hosted = await shareAction<{ ok?: boolean; error?: string }>({
    action: 'host',
    manifest: created.manifest,
  })
  if (hosted.ok === false)
    return { ok: false, message: hosted.error ?? 'this hub could not host the channel' }
  writeTemplateChannelId(release.doc.templateId, channelId)
  writeTemplateVisibility(release.doc.templateId, input.visibility ?? 'invite')
  rememberAuthorHandle(input.authorHandle)
  return { ok: true, channelId, link: shareLinkFor({ channelId }), version: 1, created: true }
}
