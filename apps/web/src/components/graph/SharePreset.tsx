'use client'

/**
 * Share a preset (spec 05.22 KNW-364): the workspace share toggle. A
 * shared preset shows its owner and last-updated time (rule 5); the link
 * carries the preset id only and resolves under the viewer's permissions
 * (rule 3); anyone can copy a shared preset to their own (rule 2), and
 * copies survive unsharing (rule 6). Sharing is logged server-side.
 */
import React, { useState } from 'react'
import { writeClipboardText } from '@/lib/clipboard'
import './graph-lane-catalogs'

export interface SharePresetProps {
  t: (key: string, vars?: Record<string, string | number>) => string
  presetId: string
  scope: 'personal' | 'workspace'
  ownerName: string
  updatedAt: string
  /** True when the signed-in person owns the preset. */
  isOwner: boolean
  onSetScope: (scope: 'personal' | 'workspace') => Promise<void> | void
  onCopyToMine: () => Promise<void> | void
}

export function presetLink(presetId: string): string {
  // The link carries the id only; data resolves under viewer permissions.
  return `/notes/graph?preset=${encodeURIComponent(presetId)}`
}

export function SharePreset(props: SharePresetProps) {
  const { t } = props
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  // A copy that wrote nothing used to leave the button reading "Copy link", which is what an
  // untouched button looks like (#5661).
  const [copyFailed, setCopyFailed] = useState(false)
  const shared = props.scope === 'workspace'

  const toggle = async () => {
    setBusy(true)
    try {
      await props.onSetScope(shared ? 'personal' : 'workspace')
    } finally {
      setBusy(false)
    }
  }

  const copyLink = async () => {
    const link = presetLink(props.presetId)
    const written = await writeClipboardText(new URL(link, window.location.origin).toString())
    setCopied(written)
    setCopyFailed(!written)
  }

  return (
    <section
      aria-label={t('graph.share.title')}
      className="text-sm"
      data-testid="graph-share-preset"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{t('graph.share.title')}</span>
        {props.isOwner && (
          <button
            type="button"
            onClick={toggle}
            disabled={busy}
            aria-pressed={shared}
            className="rounded border border-neutral-300 px-2 py-0.5 disabled:opacity-50 dark:border-neutral-700"
          >
            {shared ? t('graph.share.unshare') : t('graph.share.to-workspace')}
          </button>
        )}
        {shared && (
          <button
            type="button"
            onClick={copyLink}
            className="rounded border border-neutral-300 px-2 py-0.5 dark:border-neutral-700"
          >
            {copied ? t('graph.share.link-copied') : t('graph.share.copy-link')}
          </button>
        )}
        {copyFailed && (
          <span role="alert" className="text-xs text-danger-text">
            {t('graph.share.copy-failed')}
          </span>
        )}
        {shared && !props.isOwner && (
          <button
            type="button"
            onClick={() => props.onCopyToMine()}
            className="rounded border border-neutral-300 px-2 py-0.5 dark:border-neutral-700"
          >
            {t('graph.share.copy-to-mine')}
          </button>
        )}
      </div>
      {shared && (
        <p className="mt-1 text-xs text-neutral-500">
          {t('graph.share.owner-line', { owner: props.ownerName, updated: props.updatedAt })}
        </p>
      )}
      {shared && props.isOwner && (
        <p className="mt-1 text-xs text-neutral-500">{t('graph.share.readonly-note')}</p>
      )}
    </section>
  )
}
