'use client'
import React, { useState } from 'react'
import { apiSend } from '@/lib/transport'
import {
  COVER_GRADIENTS,
  PAGE_ICON_MAX,
  coverContrast,
  coverStyle,
  isValidPageIcon,
  pageIdentity,
  type PageCover,
} from '@learning-hub/core/pages/identity'
import type { Translate } from './SuggestionPanel'

const FALLBACK: Record<string, string> = {
  'identity.title': 'Page look',
  'identity.icon': 'Icon',
  'identity.icon.none': 'No icon',
  'identity.icon.hint': 'One emoji, up to {max} characters.',
  'identity.cover': 'Cover',
  'identity.cover.none': 'No cover',
  'identity.cover.image': 'Image address',
  'identity.cover.image-hint': 'A full https address. The header treats an image cover as dark.',
  'identity.cover.unreadable': 'The stored cover could not be read, so the header shows none.',
  'identity.accent': 'Accent',
  'identity.saved': 'Saved.',
  'identity.failed': 'The look did not save.',
  'identity.invalid-icon': 'That icon is not a single character.',
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

export const ICON_CHOICES = ['📄', '📝', '📚', '🧠', '🔗', '🎯', '🧩', '🗂️'] as const

export interface IdentityViewProps {
  page: { id: string; icon: string | null; cover: Record<string, unknown> | null }
  onPickIcon: (icon: string | null) => void
  onPickCover: (cover: PageCover | null) => void
  saved?: string | null
  error?: string | null
  t?: Translate
}

/** Icon, cover and accent for one page (spec 04 PGS-140 to PGS-146). */
export function IdentityView({
  page,
  onPickIcon,
  onPickCover,
  saved = null,
  error = null,
  t = t0,
}: IdentityViewProps) {
  const identity = pageIdentity(page)
  const [imageUrl, setImageUrl] = useState('')
  const [invalidIcon, setInvalidIcon] = useState(false)
  return (
    <section className="mt-6 space-y-3" data-testid="page-identity-panel">
      <h2 className="font-medium">{t('identity.title')}</h2>
      {error ? (
        <p role="alert" className="text-sm text-rose-600">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p role="status" className="text-sm text-emerald-700">
          {saved}
        </p>
      ) : null}
      {identity.coverUnreadable ? (
        <p className="text-xs text-amber-700">{t('identity.cover.unreadable')}</p>
      ) : null}
      <div>
        <p className="text-xs opacity-70">{t('identity.icon')}</p>
        <div className="flex flex-wrap gap-2" data-testid="identity-icons">
          {ICON_CHOICES.map((icon) => (
            <button
              key={icon}
              type="button"
              className="min-h-11 min-w-11 rounded border text-lg"
              aria-pressed={identity.icon === icon}
              onClick={() => {
                setInvalidIcon(false)
                onPickIcon(icon)
              }}
            >
              {icon}
            </button>
          ))}
          <button
            type="button"
            className="min-h-11 rounded border px-2 text-sm"
            aria-pressed={identity.icon === null}
            onClick={() => {
              setInvalidIcon(false)
              onPickIcon(null)
            }}
          >
            {t('identity.icon.none')}
          </button>
        </div>
        <label className="mt-2 block text-xs" htmlFor="identity-icon-input">
          {t('identity.icon.hint', { max: PAGE_ICON_MAX })}
          <input
            id="identity-icon-input"
            className="mt-1 min-h-11 w-24 rounded border px-2 text-sm"
            maxLength={PAGE_ICON_MAX}
            onChange={(e) => {
              const value = e.target.value
              if (value.length === 0) {
                setInvalidIcon(false)
                onPickIcon(null)
                return
              }
              if (!isValidPageIcon(value)) {
                setInvalidIcon(true)
                return
              }
              setInvalidIcon(false)
              onPickIcon(value)
            }}
          />
        </label>
        {invalidIcon ? <p className="text-xs text-rose-600">{t('identity.invalid-icon')}</p> : null}
      </div>
      <div>
        <p className="text-xs opacity-70">{t('identity.cover')}</p>
        <div className="flex flex-wrap gap-2" data-testid="identity-covers">
          <button
            type="button"
            className="min-h-11 rounded border px-2 text-sm"
            aria-pressed={identity.cover === null}
            onClick={() => onPickCover(null)}
          >
            {t('identity.cover.none')}
          </button>
          {COVER_GRADIENTS.map((name) => (
            <button
              key={name}
              type="button"
              className="min-h-11 min-w-16 rounded border text-xs"
              style={coverStyle({ kind: 'gradient', value: name })}
              aria-pressed={identity.cover?.kind === 'gradient' && identity.cover.value === name}
              onClick={() => onPickCover({ kind: 'gradient', value: name })}
            >
              <span
                className={
                  coverContrast({ kind: 'gradient', value: name }) === 'light'
                    ? 'text-white'
                    : 'text-slate-900'
                }
              >
                {name}
              </span>
            </button>
          ))}
        </div>
        <label className="mt-2 block text-xs" htmlFor="identity-cover-image">
          {t('identity.cover.image')}
          <input
            id="identity-cover-image"
            className="mt-1 min-h-11 w-full rounded border px-2 text-sm"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            aria-describedby="identity-cover-image-hint"
          />
          <span id="identity-cover-image-hint" className="opacity-60">
            {t('identity.cover.image-hint')}
          </span>
        </label>
        <button
          type="button"
          className="min-h-11 text-start text-sm underline"
          onClick={() => {
            if (/^https?:\/\//.test(imageUrl.trim()))
              onPickCover({ kind: 'image', value: imageUrl.trim() })
          }}
        >
          {t('identity.cover.image')}
        </button>
      </div>
      <p className="text-xs opacity-70">
        {t('identity.accent')}: {identity.accent}
      </p>
    </section>
  )
}

/** The panel as the app mounts it: saves the icon or the cover through the page route. */
export function PageIdentityPanel({
  workspaceId = '',
  page,
  onSaved,
  t,
}: {
  workspaceId?: string
  page: { id: string; icon: string | null; cover: Record<string, unknown> | null }
  onSaved?: (page: {
    id: string
    icon: string | null
    cover: Record<string, unknown> | null
  }) => void
  t?: Translate
}) {
  const translate = t ?? t0
  const [saved, setSaved] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const patch = async (body: { icon?: string | null; cover?: PageCover | null }) => {
    setError(null)
    setSaved(null)
    try {
      const result = await apiSend<{
        page: { id: string; icon: string | null; cover: Record<string, unknown> | null }
      }>(
        `/api/pages/${encodeURIComponent(page.id)}?workspaceId=${encodeURIComponent(workspaceId)}`,
        'PATCH',
        body,
      )
      setSaved(translate('identity.saved'))
      onSaved?.(result.page)
    } catch {
      setError(translate('identity.failed'))
    }
  }

  return (
    <IdentityView
      page={page}
      onPickIcon={(icon) => void patch({ icon })}
      onPickCover={(cover) => void patch({ cover })}
      saved={saved}
      error={error}
      t={translate}
    />
  )
}
