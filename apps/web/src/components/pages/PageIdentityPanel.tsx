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
import { PageFooterLine } from './designer/PageFooterLine'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'
import { TemporalInput } from '@/components/ui/temporal-input'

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
  'designer.footer.label': 'Footer',
  'designer.footer.limit': 'Stopped at {max} characters.',
  'designer.header.dateLabel': 'Header date',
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
  /** The page's own footer line and header day (DSG-14600, DSG-14201); the fields show when a saver is given. */
  footer?: string | null
  headerDate?: string | null
  onSaveFooter?: (footer: string | null) => void
  onSaveHeaderDate?: (day: string | null) => void
  locale: string
  saved?: string | null
  error?: string | null
  t?: Translate
}

/** Icon, cover and accent for one page (spec 04 PGS-140 to PGS-146). */
export function IdentityView({
  page,
  onPickIcon,
  onPickCover,
  footer = null,
  headerDate = null,
  onSaveFooter,
  onSaveHeaderDate,
  locale,
  saved = null,
  error = null,
  t = t0,
}: IdentityViewProps) {
  const identity = pageIdentity(page)
  const [imageUrl, setImageUrl] = useState('')
  const [invalidIcon, setInvalidIcon] = useState(false)
  const [footerDraft, setFooterDraft] = useState<string | null>(null)
  return (
    <section className="mt-6 space-y-3" data-testid="page-identity-panel">
      <h2 className="font-medium">{t('identity.title')}</h2>
      {error ? (
        <p dir="auto" role="alert" className="text-sm text-danger-text">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p role="status" className="text-sm text-status-success-text">
          {saved}
        </p>
      ) : null}
      {identity.coverUnreadable ? (
        <p className="text-xs text-status-warning-text">{t('identity.cover.unreadable')}</p>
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
        {invalidIcon ? <p className="text-xs text-danger-text">{t('identity.invalid-icon')}</p> : null}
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
                    ? 'text-on-fill'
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
      {onSaveFooter ? (
        <div
          data-testid="identity-footer"
          onBlur={() => {
            // The line is saved when the person leaves the field; an empty line means none.
            if (footerDraft === null) return
            onSaveFooter(footerDraft.trim() === '' ? null : footerDraft)
            setFooterDraft(null)
          }}
        >
          <PageFooterLine
            footer={footerDraft ?? footer}
            locale={locale}
            editable
            onChange={setFooterDraft}
            className="[&_input]:min-h-11 [&_input]:border"
          />
        </div>
      ) : null}
      {onSaveHeaderDate ? (
        <label className="block text-xs" htmlFor="identity-header-date">
          {t('designer.header.dateLabel')}
          <TemporalInput
            id="identity-header-date"
            type="date"
            className="mt-1 block min-h-11 rounded border px-2 text-sm"
            value={headerDate ?? ''}
            onChange={(e) => onSaveHeaderDate(e.target.value === '' ? null : e.target.value)}
          />
        </label>
      ) : null}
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
  locale,
  t,
}: {
  workspaceId?: string
  page: {
    id: string
    icon: string | null
    cover: Record<string, unknown> | null
    footer?: string | null
    headerDate?: string | null
  }
  onSaved?: (page: {
    id: string
    icon: string | null
    cover: Record<string, unknown> | null
    footer?: string | null
    headerDate?: string | null
  }) => void
  locale: string
  t?: Translate
}) {
  const translate = t ?? t0
  const [saved, setSaved] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const patch = async (body: {
    icon?: string | null
    cover?: PageCover | null
    footer?: string | null
    headerDate?: string | null
  }) => {
    setError(null)
    setSaved(null)
    try {
      const result = await apiSend<{
        page: {
          id: string
          icon: string | null
          cover: Record<string, unknown> | null
          footer?: string | null
          headerDate?: string | null
        }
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
      footer={page.footer ?? null}
      headerDate={page.headerDate ?? null}
      onSaveFooter={(footer) => void patch({ footer })}
      onSaveHeaderDate={(headerDate) => void patch({ headerDate })}
      locale={locale}
      saved={saved}
      error={error}
      t={translate}
    />
  )
}
