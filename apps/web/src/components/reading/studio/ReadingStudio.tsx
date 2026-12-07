'use client'

/**
 * Reading studio — the surface for the reading panels (spec 18/07 RAX, 18/23 BMK, 18/24 CIT, 18/39 LKP).
 *
 * Every panel here is driven by the reader's own shelf from `/api/reading` and by the page in front of
 * them, so the studio is a real screen and not a gallery of components: the shelf sorts and filters what
 * the library actually holds, the marks panel anchors into the open page's text, the read-aloud panel
 * speaks it, and the display panel previews the theme before it is chosen.
 *
 * It is deliberately one screen: a reader setting up how they read wants the whole picture at once, and
 * splitting it into tabs would hide the interaction between a theme, a font and a spread.
 */
import React, { useEffect, useState } from 'react'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { getDeviceIdentity } from '@/lib/device'
import { ShelfPanel } from './ShelfPanel'
import { ProgressPanel } from './ProgressPanel'
import { AnnotationsPanel } from './AnnotationsPanel'
import { CitationsPanel } from './CitationsPanel'
import { LayoutPanel } from './LayoutPanel'
import { WordsPanel } from './WordsPanel'
import { ReaderDisplayPanel } from './ReaderDisplayPanel'
import { ReadAloudPanel } from './ReadAloudPanel'
import { StudioSourcesProvider, useStudioSources } from './use-studio-sources'
import { Button } from '@/ui'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import '../reading-lane-catalogs'

const DEVICE_KEY = 'reading.studio.device'

/** One stable id per device, so a split preference is remembered per screen rather than per account. */
function deviceId(): string {
  const stored = readDeviceStorage(DEVICE_KEY)
  if (stored !== null && stored !== '') return stored
  // The app already has one device identity (`lib/device.ts`, the id sync sends with a request), so
  // the studio keys its own preference by that id rather than minting a second scheme beside it.
  const made = getDeviceIdentity().deviceId
  if (made === '') return 'd-anon'
  writeDeviceStorage(DEVICE_KEY, made)
  return made
}

/**
 * The studio's one load-failure surface (#2378). Eight panels read the same shelf, so a failed read
 * is one failure for the screen, not one per panel: the panels below render their empty states and
 * this says once that the library did not arrive, with the retry that asks for it again.
 */
export function StudioSourcesError({ error, reload }: { error: boolean; reload: () => void }) {
  const { t } = useReadingTranslator()
  if (!error) return null
  return (
    <div className="space-y-2 lg:col-span-2" data-testid="studio-sources-error">
      <p className="text-sm text-status-danger-text" role="alert">
        {t('l6d.shelf.loadError')}
      </p>
      <Button variant="ghost" onClick={reload}>
        {t('l6b.progress.retry')}
      </Button>
    </div>
  )
}

export function ReadingStudio({ className }: { className?: string }) {
  // One library read for the whole screen: every panel below reads the same shelf (#2378).
  return (
    <StudioSourcesProvider>
      <ReadingStudioBody className={className} />
    </StudioSourcesProvider>
  )
}

function ReadingStudioBody({ className }: { className?: string }) {
  const { t, dir } = useReadingTranslator()
  const { sources, error, reload } = useStudioSources()
  const [width, setWidth] = useState(1280)
  const [language, setLanguage] = useState<string | null>(null)
  const [device, setDevice] = useState('d-anon')

  useEffect(() => {
    const measure = () => setWidth(window.innerWidth)
    measure()
    setDevice(deviceId())
    setLanguage(document.documentElement.lang || null)
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  const open = sources[0]
  const docId = open === undefined ? 'none' : String(open.id)

  return (
    <div className={`grid gap-3 lg:grid-cols-2 ${className ?? ''}`} data-testid="reading-studio">
      <StudioSourcesError error={error} reload={reload} />
      <ShelfPanel />
      <ProgressPanel />
      <AnnotationsPanel />
      <CitationsPanel />
      <LayoutPanel
        sourceId={open === undefined ? 0 : Number(open.id) || 0}
        direction={dir}
        page={1}
        widthPx={width}
        deviceId={device}
      />
      <WordsPanel docId={docId} />
      <ReaderDisplayPanel language={language} />
      <ReadAloudPanel />
      <p className="text-xs text-tertiary lg:col-span-2">{t('l6d.studio.note')}</p>
    </div>
  )
}
