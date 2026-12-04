/**
 * Browser harness for the shortcut sheet per shell (AMB-2 of board #2065, AMB-3602). The shell
 * comes from the query string, so one build photographs all three:
 *   ?shell=tab      a browser tab: every bound shortcut shows its keycaps
 *   ?shell=desktop  the installed app: same keycaps
 *   ?shell=phone    the phone shell: no chord can be received, so rows show the menu path
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import type { HelpEntry, HelpOverlay } from '@learning-hub/core/pages/shortcut-help'
import { ShortcutHelpOverlayView } from '../src/components/pages/ShortcutHelpOverlay'
import type { Shell } from '@learning-hub/core/shells/shells'

const params = new URLSearchParams(window.location.search)
const shell = (params.get('shell') ?? 'tab') as Shell

const entry = (over: Partial<HelpEntry>): HelpEntry => ({
  id: 'page.save',
  titleKey: 'command.page.save',
  scope: 'global',
  chord: 'mod+s',
  keycaps: [['Ctrl', 'S']],
  display: 'Ctrl+S',
  bound: true,
  disabled: false,
  disabledReason: null,
  active: true,
  menuPath: 'File > Save',
  keywords: [],
  ...over,
})

const overlay: HelpOverlay = {
  entries: [
    entry({}),
    entry({
      id: 'command.palette',
      titleKey: 'command.palette',
      chord: 'mod+k',
      keycaps: [['Ctrl', 'K']],
      display: 'Ctrl+K',
      menuPath: null,
    }),
    entry({
      id: 'page.print',
      titleKey: 'command.page.print',
      chord: null,
      keycaps: [],
      display: '',
      bound: false,
      active: false,
      menuPath: 'File > Print',
    }),
  ],
  scopeOrder: ['global'],
  skipped: [],
  noMatch: null,
}

const labels: Record<string, string> = {
  'command.page.save': 'Save the page',
  'command.page.print': 'Print the page',
  'command.palette': 'Command palette',
  'help.overlay.title': 'Keyboard shortcuts',
  'help.overlay.search': 'Search shortcuts',
  'help.overlay.empty': 'No shortcut matches that search.',
  'help.overlay.unbound': 'Not set',
  'help.overlay.close': 'Close',
  'help.overlay.scope.global': 'Anywhere',
  'help.overlay.hint': 'Press Escape to close',
  'help.overlay.save-sheet': 'Save the shortcut sheet',
}

document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

createRoot(document.getElementById('root')!).render(
  <ShortcutHelpOverlayView
    overlay={overlay}
    query=""
    onQueryChange={() => {}}
    onClose={() => {}}
    onSaveSheet={() => {}}
    platform="other"
    shell={shell}
    t={(key) => labels[key] ?? key}
  />,
)
