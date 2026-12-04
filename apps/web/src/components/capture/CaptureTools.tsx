'use client'

/**
 * The capture tools on `/capture/share`, one tab each: the quick box, the clipper, a selection,
 * templates, the structure behind a template, voice, a code scan, its history and QR creation, and the offline queue. Each panel owns its own rules; this file
 * only decides which one is on screen, so a person meets one job at a time.
 *
 * Two things sit above the tabs, both from CAP-34 and CAP-24:
 * - the shared-device line. A guest is told the items leave when the session ends, and a kiosk is
 *   told it does not capture at all, in which case no tool is offered rather than offered and
 *   refused. The rules are `captureControl` in `@learning-hub/core/capture/shared-device`.
 * - the quiet-hours summary. Notices the notification centre held back come out as one line when
 *   the window opens, checked on focus, on becoming visible and every five minutes while this page
 *   is open (`capture-notify`).
 */
import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { captureControl, sharedDeviceNotice } from '@learning-hub/core/capture/shared-device'
import { Tabs } from '@/ui/Tabs'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useSessionKind } from '@/lib/capture-session'
import { captureNoticesSuppressed, flushQuietSummary } from '@/lib/capture-notify'
import { QuickCaptureBox } from './QuickCaptureBox'
import './capture-lane-catalogs'

/** Panels load when their tab opens; the quick box stays eager because it is the first tab. */
function PanelSkeleton() {
  return (
    <div
      className="h-32 animate-pulse rounded-lg bg-surface-sunken"
      aria-hidden="true"
      data-testid="capture-panel-skeleton"
    />
  )
}
const CaptureClipStudio = dynamic(
  () => import('./CaptureClipStudio').then((m) => m.CaptureClipStudio),
  { loading: PanelSkeleton },
)
const SelectionCapturePanel = dynamic(
  () => import('./SelectionCapturePanel').then((m) => m.SelectionCapturePanel),
  { loading: PanelSkeleton },
)
const CaptureTemplatesPanel = dynamic(
  () => import('./CaptureTemplatesPanel').then((m) => m.CaptureTemplatesPanel),
  { loading: PanelSkeleton },
)
const TemplateStructurePanel = dynamic(
  () => import('./TemplateStructurePanel').then((m) => m.TemplateStructurePanel),
  { loading: PanelSkeleton },
)
const VoiceCapturePanel = dynamic(
  () => import('./VoiceCapturePanel').then((m) => m.VoiceCapturePanel),
  { loading: PanelSkeleton },
)
const CaptureQueuePanel = dynamic(
  () => import('./CaptureQueuePanel').then((m) => m.CaptureQueuePanel),
  { loading: PanelSkeleton },
)
const CodeScanPanel = dynamic(() => import('./CodeScanPanel').then((m) => m.CodeScanPanel), {
  loading: PanelSkeleton,
})
const ScanExtrasPanel = dynamic(() => import('./ScanExtrasPanel').then((m) => m.ScanExtrasPanel), {
  loading: PanelSkeleton,
})

type Tool =
  'quick' | 'clip' | 'selection' | 'templates' | 'structure' | 'voice' | 'scan' | 'extras' | 'queue'

/** How often an open page checks whether the quiet-hours summary is due. */
export const SUMMARY_CHECK_MS = 5 * 60_000

export function CaptureTools() {
  const { t } = useAppTranslator()
  const [tool, setTool] = useState<Tool>('quick')
  const session = useSessionKind()
  const control = captureControl(session)

  // The summary quiet hours owe (CAP-24). It is checked when the page regains attention and on a
  // slow timer, because the moment the window opens is not an event the page can hear.
  useEffect(() => {
    const flush = () => {
      void captureNoticesSuppressed()
        .then((suppressed) => flushQuietSummary(suppressed))
        .catch(() => {})
    }
    flush()
    const onVisible = () => {
      if (document.visibilityState === 'visible') flush()
    }
    window.addEventListener('focus', flush)
    document.addEventListener('visibilitychange', onVisible)
    const timer = window.setInterval(flush, SUMMARY_CHECK_MS)
    return () => {
      window.removeEventListener('focus', flush)
      document.removeEventListener('visibilitychange', onVisible)
      window.clearInterval(timer)
    }
  }, [])

  const notice = sharedDeviceNotice()

  if (!control.shown) {
    // A kiosk session does not capture: no tabs, no panels, one sentence that says why.
    return (
      <div className="space-y-2" data-testid="capture-kiosk">
        <p className="text-sm text-secondary">{t(notice.template)}</p>
        <p className="text-sm text-tertiary">{t(control.line ?? notice.lines[1]!)}</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {control.line !== null && (
        <p className="text-xs text-tertiary" data-testid="capture-session-notice">
          {t(control.line)}
        </p>
      )}
      <Tabs<Tool>
        label={t('capture.i18n.tools.label')}
        value={tool}
        onChange={setTool}
        items={[
          { key: 'quick', label: t('capture.i18n.tools.quick') },
          { key: 'clip', label: t('capture.i18n.tools.clip') },
          { key: 'selection', label: t('capture.i18n.tools.selection') },
          { key: 'templates', label: t('capture.i18n.tools.templates') },
          { key: 'structure', label: t('capture.i18n.tools.structure') },
          { key: 'voice', label: t('capture.i18n.tools.voice') },
          { key: 'scan', label: t('capture.scan.tab.scan') },
          { key: 'extras', label: t('capture.scan.tab.extras') },
          { key: 'queue', label: t('capture.i18n.tools.queue') },
        ]}
      />
      {tool === 'quick' && <QuickCaptureBox />}
      {tool === 'clip' && <CaptureClipStudio />}
      {tool === 'selection' && <SelectionCapturePanel />}
      {tool === 'templates' && <CaptureTemplatesPanel />}
      {tool === 'structure' && <TemplateStructurePanel />}
      {tool === 'voice' && <VoiceCapturePanel />}
      {tool === 'scan' && <CodeScanPanel />}
      {tool === 'extras' && <ScanExtrasPanel />}
      {tool === 'queue' && <CaptureQueuePanel />}
    </div>
  )
}
