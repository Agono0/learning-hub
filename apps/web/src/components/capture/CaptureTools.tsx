'use client'

/**
 * The capture tools on `/capture/share`, one tab each: the quick box, the clipper, a selection,
 * templates, the structure behind a template, voice, a code scan, its history and QR creation, and the offline queue. Each panel owns its own rules; this file
 * only decides which one is on screen, so a person meets one job at a time.
 */
import { useState } from 'react'
import { Tabs } from '@/ui/Tabs'
import { useAppTranslator } from '@/lib/use-app-translator'
import { CaptureClipStudio } from './CaptureClipStudio'
import { SelectionCapturePanel } from './SelectionCapturePanel'
import { CaptureTemplatesPanel } from './CaptureTemplatesPanel'
import { TemplateStructurePanel } from './TemplateStructurePanel'
import { VoiceCapturePanel } from './VoiceCapturePanel'
import { CaptureQueuePanel } from './CaptureQueuePanel'
import { QuickCaptureBox } from './QuickCaptureBox'
import { CodeScanPanel } from './CodeScanPanel'
import { ScanExtrasPanel } from './ScanExtrasPanel'
import './capture-lane-catalogs'

type Tool =
  'quick' | 'clip' | 'selection' | 'templates' | 'structure' | 'voice' | 'scan' | 'extras' | 'queue'

export function CaptureTools() {
  const { t } = useAppTranslator()
  const [tool, setTool] = useState<Tool>('quick')
  return (
    <div className="space-y-3">
      <Tabs<Tool>
        label="Capture tool"
        value={tool}
        onChange={setTool}
        items={[
          { key: 'quick', label: 'Quick box' },
          { key: 'clip', label: 'Clip a page' },
          { key: 'selection', label: 'From a selection' },
          { key: 'templates', label: 'Templates' },
          { key: 'structure', label: 'Template structure' },
          { key: 'voice', label: 'Voice' },
          { key: 'scan', label: t('capture.scan.tab.scan') },
          { key: 'extras', label: t('capture.scan.tab.extras') },
          { key: 'queue', label: 'Queue' },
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
