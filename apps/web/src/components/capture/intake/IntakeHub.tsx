'use client'

/**
 * The intake hub on `/ingest` (spec 17.01 to 17.05).
 *
 * One screen, one list of ways in, and every source lands in the same inbox as a card the person
 * can edit. The source list is `CAPTURE_INTAKE_SOURCES` from `@learning-hub/core/capture`, so the
 * screen and the rules cannot disagree about which intakes exist or which module answers for each.
 *
 * Only the panels for sources this half of the unit owns are mounted here; a source whose panel has
 * not landed yet says so rather than showing an empty box.
 */
import { useState } from 'react'

import { CAPTURE_INTAKE_SOURCES, type CaptureIntakeSource } from '@learning-hub/core/capture'
import { useStoredSetting } from '@/lib/settings-store'
import { Callout, Panel } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { AudioSharePanel } from './AudioSharePanel'
import { CameraScanPanel } from './CameraScanPanel'
import { ClipPlanPanel } from './ClipPlanPanel'
import { DropZonePanel } from './DropZonePanel'
import { FolderImportPanel } from './FolderImportPanel'
import { MailForwardPanel } from './MailForwardPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../capture-lane-catalogs'

type SourceId = CaptureIntakeSource['id']

export function IntakeHub({ onCaptured }: { onCaptured?: () => void }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [source, setSource] = useState<SourceId>('camera')
  const sources = CAPTURE_INTAKE_SOURCES

  return (
    <Panel title={t('capture.intake.heading')}>
      <p className="text-sm opacity-80">{t('capture.intake.hint')}</p>

      <Tabs<SourceId>
        label={t('capture.intake.sourceLabel')}
        value={source}
        onChange={setSource}
        items={sources.map((entry) => ({ key: entry.id, label: t(entry.labelKey) }))}
      />

      {source === 'camera' && <CameraScanPanel onCaptured={onCaptured} />}
      {source === 'clip' && <ClipPlanPanel onCaptured={onCaptured} />}
      {source === 'files' && <FolderImportPanel onCaptured={onCaptured} />}
      {source === 'mail' && <MailForwardPanel onCaptured={onCaptured} />}
      {source === 'audio' && <AudioSharePanel onCaptured={onCaptured} />}
      {source === 'audio' && <Callout tone="neutral">{t('capture.intake.notYet')}</Callout>}

      <DropZonePanel onCaptured={onCaptured} />
    </Panel>
  )
}
