'use client'

/**
 * The config inspector (DSG-605): the widget's config as read-only JSON, and a paste box that
 * validates before it applies. A paste that reaches the prototype chain, names a setting the widget
 * does not have, or gives a value that does not fit its field is refused with the JSON path and the
 * type expected. A good paste shows the keys it would change before the person applies it, and the
 * apply is a single step the caller can undo. The code areas stay left to right in Arabic.
 */
import React, { useMemo, useRef, useState } from 'react'
import type { SettingFieldSpec } from '@learning-hub/core/designer/forms'
import {
  exportConfig,
  importConfig,
  viewConfig,
  type ConfigIssue,
} from '@learning-hub/core/designer/config-io'
import { useStoredSetting } from '@/lib/settings-store'
import { cx } from '@/ui/cx'
import { FocusTrap } from '@/ui/FocusTrap'
import { useModalOverlay } from '@/lib/modal-overlay'
import { useAppTranslator } from '@/lib/use-app-translator'
import './designer-lane-catalogs'

export function ConfigInspector({
  config,
  schema,
  onApply,
  onClose,
}: {
  config: Record<string, unknown>
  schema: readonly SettingFieldSpec[]
  onApply: (next: Record<string, unknown>) => void
  onClose: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const [text, setText] = useState('')
  const [issues, setIssues] = useState<ConfigIssue[] | null>(null)
  const [ready, setReady] = useState<{ config: Record<string, unknown>; changed: string[] } | null>(
    null,
  )
  const view = useMemo(() => viewConfig(config), [config])

  const validate = () => {
    const result = importConfig(text, schema, config)
    if (!result.ok) {
      setReady(null)
      setIssues(result.issues)
      return
    }
    setIssues(null)
    setReady({ config: result.config, changed: result.changed })
  }
  const download = () => {
    const blob = new Blob([exportConfig(config)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'widget-config.json'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const rootRef = useRef<HTMLDivElement | null>(null)
  useModalOverlay(rootRef, true)
  return (
    <div
      ref={rootRef}
      dir={dir}
      role="dialog"
      aria-modal="true"
      aria-label={t('designer.inspector.title')}
      className="panel flex w-full max-w-lg flex-col gap-2 rounded-2xl p-3"
    >
      <FocusTrap className="contents" onEscape={onClose}>
        <header className="flex items-center gap-2">
          <h2 className="min-w-0 flex-1 text-sm font-medium text-body">
            {t('designer.inspector.title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-2 py-1 text-xs text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
          >
            {t('designer.inspector.close')}
          </button>
        </header>

        <pre
          dir="ltr"
          aria-label={t('designer.inspector.current')}
          className="max-h-40 overflow-auto rounded-xl bg-neutral-900/5 p-2 font-mono text-xs text-body dark:bg-white/10"
        >
          {view.json}
        </pre>
        {view.truncated && (
          <p className="text-11 text-tertiary">{t('designer.inspector.truncated', { kb: 64 })}</p>
        )}

        <label className="text-xs text-secondary" htmlFor="config-paste">
          {t('designer.inspector.paste')}
        </label>
        <textarea
          id="config-paste"
          dir="ltr"
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            setIssues(null)
            setReady(null)
          }}
          rows={5}
          className="rounded-xl bg-neutral-900/5 p-2 font-mono text-xs text-body outline-none focus-visible:ring-2 focus-visible:ring-(--ac-mid) dark:bg-white/10"
        />

        {issues && (
          <ul role="alert" className="rounded-xl bg-danger-soft p-2 text-xs text-danger-text">
            {issues.map((issue) => (
              <li key={`${issue.path}-${issue.expected}`} className="font-mono">
                <bdi dir="ltr">{issue.path || '(root)'}</bdi> —{' '}
                {t('designer.inspector.expected', { type: issue.expected })}
              </li>
            ))}
          </ul>
        )}

        {ready && (
          <div className="rounded-xl bg-neutral-900/5 p-2 text-xs text-secondary dark:bg-white/10">
            <p className="mb-1 font-medium text-body">{t('designer.inspector.changed')}</p>
            <ul className="font-mono">
              {ready.changed.length === 0 ? (
                <li>{t('designer.inspector.noChange')}</li>
              ) : (
                ready.changed.map((key) => (
                  <li key={key}>
                    <bdi dir="ltr">{key}</bdi>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={download}
            className="rounded-xl px-2.5 py-1 text-xs text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
          >
            {t('designer.inspector.export')}
          </button>
          <button
            type="button"
            onClick={validate}
            className="rounded-xl px-2.5 py-1 text-xs text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
          >
            {t('designer.inspector.validate')}
          </button>
          <button
            type="button"
            aria-disabled={!ready}
            onClick={() => {
              if (!ready) return
              onApply(ready.config)
            }}
            className={cx(
              'rounded-xl px-3 py-1.5 text-xs font-medium',
              ready
                ? 'bg-(--ac-mid) text-white hover:brightness-105'
                : 'cursor-not-allowed bg-neutral-900/5 text-tertiary dark:bg-white/10',
            )}
          >
            {t('designer.inspector.apply')}
          </button>
        </div>
      </FocusTrap>
    </div>
  )
}
