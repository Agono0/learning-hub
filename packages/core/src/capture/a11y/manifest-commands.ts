/**
 * CAX-001: capture with the keyboard only. Two commands, a popup button that is the first tab stop,
 * and one hint line (spec 17.10).
 *
 * The command block below is data, not a manifest edit: nothing in this PR writes a manifest or adds
 * a permission, and the one place that would is named in `manifestEditRequired`.
 */
export const CAPTURE_COMMANDS = [
  {
    name: 'save-page-to-reader',
    suggested: 'Alt+Shift+S',
    descriptionKey: 'capture.a11y.command.savePage',
  },
  {
    name: 'create-card-from-selection',
    suggested: 'Alt+Shift+C',
    descriptionKey: 'capture.a11y.command.createCard',
  },
] as const

export type CaptureCommandName = (typeof CAPTURE_COMMANDS)[number]['name']

/** Keys a browser already owns, so a suggestion must never take one of them (rule 5). */
export const RESERVED_SHORTCUTS = [
  'Ctrl+W',
  'Ctrl+T',
  'Ctrl+N',
  'Ctrl+Shift+T',
  'Ctrl+Shift+N',
  'Ctrl+Shift+W',
  'Ctrl+Tab',
  'Ctrl+L',
  'Ctrl+D',
  'Ctrl+F',
  'Ctrl+P',
  'Ctrl+S',
  'Ctrl+R',
  'Ctrl+Shift+I',
  'Ctrl+Shift+J',
  'Alt+Tab',
  'Alt+F4',
  'F5',
  'F11',
  'F12',
] as const

export interface ManifestCommands {
  commands: Record<string, { suggested_key: { default: string }; description: string }>
  rebindable: true
  addsPermissions: string[]
  manifestEditRequired: 'apps/extension/manifest.json'
}

/** The block the extension manifest would carry. Data only: this PR edits no manifest. */
export function manifestCommands(): ManifestCommands {
  const commands: ManifestCommands['commands'] = {}
  for (const command of CAPTURE_COMMANDS) {
    commands[command.name] = {
      suggested_key: { default: command.suggested },
      description: command.descriptionKey,
    }
  }
  return {
    commands,
    rebindable: true,
    addsPermissions: [],
    manifestEditRequired: 'apps/extension/manifest.json',
  }
}

function normalize(shortcut: string): string {
  return shortcut
    .split('+')
    .map((part) => part.trim().toLowerCase())
    .sort()
    .join('+')
}

/** Rule 5: a suggestion that collides with a browser key, or with the other command, is refused. */
export function shortcutConflicts(
  bindings: readonly { name: string; key: string }[] = CAPTURE_COMMANDS.map((command) => ({
    name: command.name,
    key: command.suggested,
  })),
): { name: string; key: string; reason: 'reserved' | 'duplicate' }[] {
  const reserved = new Set(RESERVED_SHORTCUTS.map(normalize))
  const seen = new Map<string, string>()
  const conflicts: { name: string; key: string; reason: 'reserved' | 'duplicate' }[] = []
  for (const binding of bindings) {
    const key = normalize(binding.key)
    if (reserved.has(key))
      conflicts.push({ name: binding.name, key: binding.key, reason: 'reserved' })
    else if (seen.has(key)) {
      conflicts.push({ name: binding.name, key: binding.key, reason: 'duplicate' })
    }
    seen.set(key, binding.name)
  }
  return conflicts
}

/** Rule 6: the command handler calls the same builder the context menu calls. */
export function commandAction(name: string): 'ingest' | 'card' | null {
  if (name === 'save-page-to-reader') return 'ingest'
  if (name === 'create-card-from-selection') return 'card'
  return null
}

export interface PopupControl {
  id: 'save-page' | 'token' | 'port' | 'save-pairing'
  firstTabStop: boolean
  needsSelection: boolean
}

/** Rule 6: the save button is the first control, so Tab reaches capture before pairing. */
export function popupControls(): PopupControl[] {
  return [
    { id: 'save-page', firstTabStop: true, needsSelection: false },
    { id: 'token', firstTabStop: false, needsSelection: false },
    { id: 'port', firstTabStop: false, needsSelection: false },
    { id: 'save-pairing', firstTabStop: false, needsSelection: false },
  ]
}

/** Rule 7: one line telling a keyboard user how to capture. */
export function keyboardHint(): { template: string; mentionsMenuKey: true } {
  return { template: 'capture.a11y.hint.keyboard', mentionsMenuKey: true }
}

/** Rule 8: a context menu action leaves no sign on the page, so every capture reports itself. */
export function captureAlwaysReports(): { visibleOrAnnounced: true; contextMenuSilentToday: true } {
  return { visibleOrAnnounced: true, contextMenuSilentToday: true }
}
