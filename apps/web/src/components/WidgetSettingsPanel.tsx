'use client'

/**
 * Settings → Home screen widgets (the widget creator).
 *
 * This page is the "somewhere in the app to choose what a widget shows and how it looks". The
 * widget itself is native (Android `AppWidgetProvider` + `RemoteViews`); this page owns the
 * CONFIG and the DATA:
 *
 *  - the config it edits is saved through `@/platform/widgets` into the shell's preferences, which
 *    is the copy the widget renders from, so what the page shows after a save is what the widget
 *    has (the save returns the stored config, and the page adopts it rather than its own draft);
 *  - the preview is drawn from the same dashboard payload the snapshot publishes, so it is the
 *    real numbers or the widget's real "open the app to sync" state, never sample data dressed up
 *    as the learner's.
 *
 * On a host that cannot place a widget (Windows, the browser, iOS before its Xcode target lands)
 * there is no editor at all: the page says in one plain notice what works (the Android app) and
 * what does not on this host. A disabled Save or Add button would look like a broken feature, so
 * no control is rendered there. The notice comes from `@/platform/widget-support`.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { LayoutGrid, Smartphone } from 'lucide-react'
import { Button, Callout, PageHeader, Panel, Toggle } from '@/ui'
import './shared-lane-catalogs'
import { apiGet } from '@/lib/transport'
import { queryKeys } from '@/lib/query-keys'
import { useAppTranslator } from '@/lib/use-app-translator'
import { cx } from '@/ui/cx'
import type { DashboardData } from '@/server/handlers/dashboard/route'
import {
  DEFAULT_WIDGET_CONFIG,
  MAX_WIDGET_ROWS,
  WIDGET_ACCENTS,
  WIDGET_CONTENT_IDS,
  WIDGET_DENSITIES,
  WIDGET_REFRESH_MINUTES,
  WIDGET_THEMES,
  normalizeWidgetConfig,
  widgetConfigsEqual,
  type WidgetAccent,
  type WidgetConfig,
  type WidgetContentId,
} from '@/platform/widget-config'
import { buildWidgetSnapshot, type WidgetSnapshot } from '@/platform/widget-snapshot'
import { widgetSupportNotice } from '@/platform/widget-support'
import {
  homeWidgetPlatform,
  homeWidgetsSupported,
  publishHomeWidgetSnapshot,
  readHomeWidgetStatus,
  requestHomeWidgetPin,
  saveHomeWidgetConfig,
} from '@/platform/widgets'

/**
 * The accent swatches, in the same order as `WIDGET_ACCENTS`. The Android renderer holds the same
 * hex values (`StudyWidgetRenderer.ACCENTS`); the preview and the widget have to agree on them or
 * the preview lies about the accent.
 */
const ACCENT_HEX: Record<WidgetAccent, string> = {
  indigo: '#6366f1',
  violet: '#a78bfa',
  emerald: '#34d399',
  amber: '#fbbf24',
  rose: '#fb7185',
}

type NoteKey =
  | 'widgets.action.saved'
  | 'widgets.action.saveFailed'
  | 'widgets.action.addRequested'
  | 'widgets.action.addUnavailable'
  | 'widgets.action.addFailed'

/** One line of the preview: the same four rows the widget draws, in the same order. */
interface PreviewRow {
  id: WidgetContentId
  label: string
  value: string
  detail: string | null
}

/**
 * The preview rows for a config, built from the snapshot the widget would paint. A section the
 * dashboard could not read renders the "could not load" dash rather than a zero, which is the rule
 * the native renderer follows too.
 */
export function widgetPreviewRows(
  config: WidgetConfig,
  snapshot: WidgetSnapshot | null,
  t: (key: string, params?: Record<string, string | number>) => string,
): PreviewRow[] {
  const rows: PreviewRow[] = []
  const unavailable = new Set(snapshot?.unavailable ?? [])
  for (const id of WIDGET_CONTENT_IDS) {
    if (!config.content.includes(id)) continue
    if (id === 'due') {
      rows.push({
        id,
        label: t('widgets.preview.due'),
        value: unavailable.has('due') ? '—' : String(snapshot?.dueCount ?? 0),
        detail: unavailable.has('due')
          ? t('widgets.preview.unavailable')
          : t('widgets.preview.reviewed', {
              done: snapshot?.reviewsToday ?? 0,
              target: snapshot?.reviewTarget ?? 0,
            }),
      })
    } else if (id === 'streak') {
      rows.push({
        id,
        label: unavailable.has('streak')
          ? t('widgets.preview.unavailable')
          : t('widgets.preview.streak', { days: snapshot?.streakCurrent ?? 0 }),
        value: unavailable.has('streak') ? '—' : String(snapshot?.streakCurrent ?? 0),
        detail: t('widgets.preview.xp', { xp: snapshot?.xpToday ?? 0 }),
      })
    } else if (id === 'next') {
      rows.push({
        id,
        label: t('widgets.preview.next'),
        value: unavailable.has('next') ? '—' : (snapshot?.next?.title ?? '—'),
        detail: unavailable.has('next') ? t('widgets.preview.unavailable') : null,
      })
    } else {
      rows.push({
        id,
        label: t('widgets.preview.focus'),
        value: String(snapshot?.focusMinutesToday ?? 0),
        detail: t('widgets.preview.minutes', { minutes: snapshot?.focusMinutesToday ?? 0 }),
      })
    }
  }
  return rows
}

export function WidgetSettingsPanel({ locale: localeProp }: { locale?: string }) {
  const { t, dir, locale } = useAppTranslator(localeProp)
  const supported = homeWidgetsSupported()
  const platform = homeWidgetPlatform()
  const notice = widgetSupportNotice(platform)

  const [config, setConfig] = useState<WidgetConfig>(DEFAULT_WIDGET_CONFIG)
  const [savedConfig, setSavedConfig] = useState<WidgetConfig | null>(null)
  const [placed, setPlaced] = useState<number | null>(null)
  const [lastPublishedAt, setLastPublishedAt] = useState<string | null>(null)
  const [busy, setBusy] = useState<'save' | 'pin' | null>(null)
  const [note, setNote] = useState<NoteKey | null>(null)

  const dashboard = useQuery<DashboardData>({
    queryKey: queryKeys.dashboard,
    queryFn: () => apiGet<DashboardData>('/api/dashboard'),
    staleTime: 60_000,
  })
  const snapshot = useMemo(
    () => (dashboard.data ? buildWidgetSnapshot(dashboard.data, new Date()) : null),
    [dashboard.data],
  )

  const refreshStatus = useCallback(async () => {
    const status = await readHomeWidgetStatus()
    if (!status) return
    setConfig(status.config)
    setSavedConfig(status.config)
    setPlaced(status.placed)
    setLastPublishedAt(status.lastPublishedAt)
  }, [])

  useEffect(() => {
    void refreshStatus()
  }, [refreshStatus])

  const dirty = savedConfig === null ? false : !widgetConfigsEqual(config, savedConfig)
  const atRowLimit = config.content.length >= MAX_WIDGET_ROWS

  const toggleContent = (id: WidgetContentId, next: boolean) => {
    const content = next ? [...config.content, id] : config.content.filter((row) => row !== id)
    setConfig(normalizeWidgetConfig({ ...config, content }))
    setNote(null)
  }

  const save = async () => {
    setBusy('save')
    setNote(null)
    const stored = await saveHomeWidgetConfig(config)
    if (!stored) {
      setBusy(null)
      setNote('widgets.action.saveFailed')
      return
    }
    setConfig(stored)
    setSavedConfig(stored)
    if (snapshot) {
      const count = await publishHomeWidgetSnapshot(snapshot)
      if (count !== null) setPlaced(count)
      setLastPublishedAt(snapshot.publishedAt)
    }
    setBusy(null)
    setNote('widgets.action.saved')
  }

  const addToHome = async () => {
    setBusy('pin')
    setNote(null)
    const outcome = await requestHomeWidgetPin()
    setBusy(null)
    setNote(
      outcome === 'requested'
        ? 'widgets.action.addRequested'
        : outcome === 'unsupported'
          ? 'widgets.action.addUnavailable'
          : 'widgets.action.addFailed',
    )
  }

  const previewRows = widgetPreviewRows(config, snapshot, t)
  const lightPreview = config.theme === 'light'
  const compact = config.density === 'compact'

  const statusLine =
    placed === null
      ? null
      : placed > 0
        ? t('widgets.status.placed', { count: placed })
        : t('widgets.status.placedNone')

  const syncedLine = lastPublishedAt
    ? t('widgets.status.lastSynced', {
        when: new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(
          new Date(lastPublishedAt),
        ),
      })
    : t('widgets.status.neverSynced')

  // A host that cannot place a widget gets the notice and nothing else: no editor, no disabled
  // controls, no steps for a home screen it cannot reach.
  if (notice) {
    return (
      <div className="flex w-full flex-col gap-6" dir={dir}>
        <PageHeader
          title={t('widgets.title')}
          subtitle={t('widgets.description')}
          icon={<LayoutGrid className="h-6 w-6 text-accent" aria-hidden />}
        />
        <Panel title={t(notice.titleKey)}>
          <div className="flex flex-col gap-3">
            <p className="text-sm text-secondary" data-widget-host={notice.platform}>
              {t(notice.bodyKey)}
            </p>
            <p className="text-sm text-secondary">{t(notice.nextKey)}</p>
            <p className="text-sm font-medium text-secondary">{t(notice.worksKey)}</p>
          </div>
        </Panel>
      </div>
    )
  }

  return (
    <div className="flex w-full flex-col gap-6" dir={dir}>
      <PageHeader
        title={t('widgets.title')}
        subtitle={t('widgets.description')}
        icon={<LayoutGrid className="h-6 w-6 text-accent" aria-hidden />}
      />

      <Panel
        title={t('widgets.content.title')}
        description={t('widgets.content.hint', { max: MAX_WIDGET_ROWS })}
      >
        <div className="flex flex-col gap-1">
          {WIDGET_CONTENT_IDS.map((id) => {
            const on = config.content.includes(id)
            return (
              <Toggle
                key={id}
                checked={on}
                disabled={!supported || (!on && atRowLimit)}
                onChange={(next) => toggleContent(id, next)}
                label={t(`widgets.content.${id}`)}
                description={
                  !on && atRowLimit
                    ? t('widgets.content.limit', { max: MAX_WIDGET_ROWS })
                    : t(`widgets.content.${id}Hint`)
                }
              />
            )
          })}
        </div>
      </Panel>

      <Panel title={t('widgets.look.title')}>
        <div className="flex flex-col gap-4">
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-secondary">
              {t('widgets.look.accent')}
            </legend>
            <div className="flex flex-wrap gap-2">
              {WIDGET_ACCENTS.map((accent) => {
                const on = config.accent === accent
                return (
                  <button
                    key={accent}
                    type="button"
                    aria-pressed={on}
                    aria-label={t(`widgets.look.accent.${accent}`)}
                    disabled={!supported}
                    onClick={() => {
                      setConfig({ ...config, accent })
                      setNote(null)
                    }}
                    className={cx(
                      'h-11 w-11 rounded-full ring-2 ring-offset-2 ring-offset-transparent transition',
                      on ? 'ring-white' : 'ring-transparent',
                      !supported && 'opacity-50',
                    )}
                    style={{ backgroundColor: ACCENT_HEX[accent] }}
                  />
                )
              })}
            </div>
          </fieldset>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-secondary">{t('widgets.look.theme')}</span>
            <div className="flex flex-wrap gap-2">
              {WIDGET_THEMES.map((theme) => (
                <Button
                  key={theme}
                  size="sm"
                  variant={config.theme === theme ? 'primary' : 'secondary'}
                  disabled={!supported}
                  aria-pressed={config.theme === theme}
                  onClick={() => {
                    setConfig({ ...config, theme })
                    setNote(null)
                  }}
                >
                  {t(`widgets.look.theme.${theme}`)}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-secondary">{t('widgets.look.density')}</span>
            <div className="flex flex-wrap gap-2">
              {WIDGET_DENSITIES.map((density) => (
                <Button
                  key={density}
                  size="sm"
                  variant={config.density === density ? 'primary' : 'secondary'}
                  disabled={!supported}
                  aria-pressed={config.density === density}
                  onClick={() => {
                    setConfig({ ...config, density })
                    setNote(null)
                  }}
                >
                  {t(`widgets.look.density.${density}`)}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-secondary">{t('widgets.look.refresh')}</span>
            <div className="flex flex-wrap gap-2">
              {WIDGET_REFRESH_MINUTES.map((minutes) => (
                <Button
                  key={minutes}
                  size="sm"
                  variant={config.refreshMinutes === minutes ? 'primary' : 'secondary'}
                  disabled={!supported}
                  aria-pressed={config.refreshMinutes === minutes}
                  onClick={() => {
                    setConfig({ ...config, refreshMinutes: minutes })
                    setNote(null)
                  }}
                >
                  {t('widgets.look.refresh.every', { minutes })}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </Panel>

      <Panel
        title={t('widgets.preview.title')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<Smartphone className="h-4 w-4" aria-hidden />}
              loading={busy === 'pin'}
              disabled={!supported || busy !== null}
              onClick={() => void addToHome()}
            >
              {t('widgets.action.add')}
            </Button>
            <Button
              size="sm"
              loading={busy === 'save'}
              disabled={!supported || busy !== null || !dirty}
              onClick={() => void save()}
            >
              {t('widgets.action.save')}
            </Button>
          </div>
        }
      >
        <div
          className={cx(
            'flex max-w-sm flex-col gap-3 rounded-[22px] border p-4',
            lightPreview
              ? 'border-black/10 bg-white text-neutral-900'
              : 'border-white/10 bg-[#12121a] text-neutral-100',
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-neutral-400">
              Learning HUB
            </span>
            <span className="text-[11px] text-neutral-500">{syncedLine}</span>
          </div>
          {previewRows.length === 0 ? (
            <p className="text-sm text-neutral-400">{t('widgets.preview.empty')}</p>
          ) : (
            previewRows.map((row) => (
              <div key={row.id} className="flex items-baseline gap-2">
                <span
                  className={cx('font-semibold tabular-nums', compact ? 'text-xl' : 'text-2xl')}
                  style={{ color: ACCENT_HEX[config.accent] }}
                >
                  {row.value}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-sm">{row.label}</span>
                  {!compact && row.detail ? (
                    <span className="truncate text-[11px] text-neutral-400">{row.detail}</span>
                  ) : null}
                </span>
              </div>
            ))
          )}
          {snapshot === null ? (
            <p className="text-[11px] text-neutral-500">{t('widgets.preview.notSynced')}</p>
          ) : null}
        </div>

        {note ? (
          <Callout tone={note === 'widgets.action.saved' ? 'success' : 'warning'}>
            {t(note)}
          </Callout>
        ) : null}

        {statusLine ? (
          <p className="text-sm text-secondary">
            {statusLine}
            {' · '}
            {syncedLine}
          </p>
        ) : null}
      </Panel>

      <Panel title={t('widgets.steps.title')}>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-secondary">
          <li>{t('widgets.steps.one')}</li>
          <li>{t('widgets.steps.two')}</li>
          <li>{t('widgets.steps.three')}</li>
          <li>{t('widgets.steps.four')}</li>
        </ol>
      </Panel>

      <Panel title={t('widgets.limits.title')}>
        <p className="text-sm text-secondary">{t('widgets.limits.data')}</p>
        <p className="text-sm text-secondary">{t('widgets.limits.tap')}</p>
      </Panel>
    </div>
  )
}
