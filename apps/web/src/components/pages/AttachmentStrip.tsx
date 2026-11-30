'use client'
/**
 * Rendered attachment embeds for the open page. The body is a textarea, so this strip shows
 * what each `![alt](lh-file:<id>)` points at: images, audio, video and PDF inline, anything
 * else as a name. Files are read as base64 JSON and shown from a blob URL; only types the
 * server marks inline-safe are embedded, the rest never gets a live element.
 */
import React, { useEffect, useState } from 'react'
import { embedKindForName } from '@learning-hub/core/vault/mime'
import { findFileEmbeds } from '@learning-hub/core/vault/embeds'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { readFile } from '@/lib/vault-api'

interface Loaded {
  name: string
  mime: string
  inline: boolean
  url: string | null
}

function toBlobUrl(base64: string, mime: string): string {
  const bin = atob(base64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return URL.createObjectURL(new Blob([bytes], { type: mime }))
}

export function AttachmentStrip({
  workspaceId,
  markdown,
}: {
  workspaceId: string
  markdown: string
}) {
  const { t } = createTranslator(useStoredSetting<string>('language.locale'))
  const embeds = findFileEmbeds(markdown)
  const key = embeds.map((e) => e.fileId).join(',')
  const [files, setFiles] = useState<Record<string, Loaded | 'missing'>>({})
  useEffect(() => {
    let live = true
    const made: string[] = []
    const ids = [...new Set(key ? key.split(',') : [])]
    Promise.all(
      ids.map(async (id) => {
        try {
          const f = await readFile(workspaceId, id)
          const url = f.inline ? toBlobUrl(f.dataBase64, f.mime) : null
          if (url) made.push(url)
          return [id, { name: f.name, mime: f.mime, inline: f.inline, url } as Loaded] as const
        } catch {
          return [id, 'missing' as const] as const
        }
      }),
    ).then((rows) => {
      if (live) setFiles(Object.fromEntries(rows))
    })
    return () => {
      live = false
      // Blob URLs hold the bytes in memory until revoked.
      for (const u of made) URL.revokeObjectURL(u)
    }
  }, [workspaceId, key])
  if (embeds.length === 0) return null
  return (
    <section
      aria-label={t('vault.attachments.region')}
      data-testid="attachment-strip"
      className="mt-4 grid gap-3"
    >
      {embeds.map((e, i) => {
        const f = files[e.fileId]
        if (!f)
          return (
            <p key={i} className="text-xs opacity-70">
              {t('vault.attachments.loading')}
            </p>
          )
        if (f === 'missing')
          return (
            <p key={i} className="rounded-lg border border-rose-400 p-2 text-xs">
              {t('vault.attachments.missing')}
            </p>
          )
        const kind = embedKindForName(f.name)
        const label = e.alt || f.name
        return (
          <figure
            key={i}
            className="min-w-0 rounded-xl border border-neutral-200 p-2 dark:border-neutral-700"
          >
            {f.url && kind === 'image' && (
              <img src={f.url} alt={label} className="max-h-96 max-w-full rounded-lg" />
            )}
            {f.url && kind === 'audio' && (
              <audio src={f.url} controls aria-label={label} className="w-full" />
            )}
            {f.url && kind === 'video' && (
              <video src={f.url} controls aria-label={label} className="max-h-96 w-full" />
            )}
            {f.url && kind === 'pdf' && (
              <a className="underline" href={f.url} target="_blank" rel="noopener noreferrer">
                {t('vault.attachments.openPdf', { name: label })}
              </a>
            )}
            {(!f.url || kind === 'file') && <span className="break-words text-sm">{f.name}</span>}
            <figcaption className="mt-1 break-words text-xs opacity-70">{label}</figcaption>
          </figure>
        )
      })}
    </section>
  )
}
