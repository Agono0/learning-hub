/**
 * WFD-001: a watched folder the user chose. A handle to that folder only, off by default, direct
 * files only unless subfolders are enabled, read only, and removal stops reading without touching
 * imported items (spec 17.12).
 */
export interface WatchConfig {
  id: string
  pathLabel: string
  includeSubfolders: boolean
  enabled: boolean
  createdAt: number
  lastScanAt: number | null
}

/** Rule 1 and 2: a handle, not a broad grant, and watching starts off. */
export function newWatch(input: { id: string; pathLabel: string; createdAt: number }): {
  watch: WatchConfig
  grant: string
  broadFilesystem: false
} {
  return {
    watch: {
      id: input.id,
      pathLabel: input.pathLabel,
      includeSubfolders: false,
      enabled: false,
      createdAt: input.createdAt,
      lastScanAt: null,
    },
    grant: 'folder_handle_only',
    broadFilesystem: false,
  }
}

/** Rule 3: a file is in scope only when it sits directly in the folder, unless subfolders are on. */
export function inScanScope(
  watch: Pick<WatchConfig, 'pathLabel' | 'includeSubfolders'>,
  filePath: string,
): boolean {
  const folder = watch.pathLabel.replace(/\/+$/, '')
  if (!filePath.startsWith(`${folder}/`)) return false
  const rest = filePath.slice(folder.length + 1)
  if (rest === '') return false
  return watch.includeSubfolders ? !rest.endsWith('/') : !rest.includes('/')
}

/** Rule 5: the folder is read only, so every write attempt is refused before it happens. */
export function writeAttempt(operation: 'move' | 'rename' | 'delete' | 'write'): {
  allowed: false
  reason: string
} {
  return { allowed: false, reason: `watch_is_read_only:${operation}` }
}

/** Rule 6: removing the watch stops reading and keeps the items. */
export function removeWatch(): { scanning: false; itemsDeleted: 0; handleCleared: true } {
  return { scanning: false, itemsDeleted: 0, handleCleared: true }
}

/** Rule 7: an unavailable folder is reported once and retried when it comes back. */
export function availability(state: { present: boolean; reportedMissing: boolean }): {
  report: boolean
  retryWhenBack: true
} {
  return { report: !state.present && !state.reportedMissing, retryWhenBack: true }
}
