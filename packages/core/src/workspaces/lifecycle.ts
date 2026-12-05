/**
 * Renaming and deleting a page workspace (spec 04 PGS-007 rules 4 and 5). Pure rules. Deleting needs
 * the workspace name typed back, and the pages stay recoverable for 30 days.
 */
export const WORKSPACE_RECOVERY_DAYS = 30
export const WORKSPACE_RECOVERY_MS = WORKSPACE_RECOVERY_DAYS * 24 * 60 * 60 * 1000
export const WORKSPACE_ICON_MAX = 16

export type WorkspaceEditError = 'invalid-name' | 'invalid-icon'

/** A name is 1 to 200 characters after trimming; an icon is empty (cleared) or at most 16 units. */
export function checkWorkspaceEdit(input: {
  name?: string
  icon?: string | null
}): WorkspaceEditError | null {
  if (input.name !== undefined) {
    const n = input.name.trim()
    if (n.length < 1 || n.length > 200) return 'invalid-name'
  }
  if (input.icon != null && (input.icon.trim() === '' || input.icon.length > WORKSPACE_ICON_MAX))
    return 'invalid-icon'
  return null
}

/** The typed confirmation must equal the workspace name, ignoring surrounding space and case. */
export function deleteConfirmed(name: string, typed: string): boolean {
  const a = name.trim().toLocaleLowerCase()
  return a !== '' && a === typed.trim().toLocaleLowerCase()
}

/** True while a deleted workspace can still be restored. */
export function isRecoverable(deletedAt: number | null, now: number): boolean {
  return deletedAt !== null && now - deletedAt < WORKSPACE_RECOVERY_MS
}
