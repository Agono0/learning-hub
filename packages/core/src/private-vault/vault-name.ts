/**
 * What a vault is called, in one place (spec 27, and the erase and health screens).
 *
 * Two screens resolve the same fact: the health screen picks a vault from a list, and the erase
 * screen has to say which vault it is about to destroy before the person types the word. When they
 * each resolved it themselves they could disagree, so the rule lives here: a vault is called by the
 * name of the workspace it belongs to, and a vault whose workspace no longer resolves is not given
 * a made-up name — it is reported as unnamed, because a wrong name on a destructive screen is worse
 * than an honest blank.
 */

export interface NamedWorkspace {
  id: string
  name: string
}

/**
 * The name of the vault for `workspaceId`, or null when nothing names it.
 *
 * Null is the answer for a missing id, a workspace that is not in the list, and a workspace whose
 * name is blank. Callers render their own "unnamed" wording, translated, rather than getting an
 * English string back from a core function.
 */
export function resolveVaultName(
  workspaces: readonly NamedWorkspace[],
  workspaceId: string | null | undefined,
): string | null {
  if (!workspaceId) return null
  const found = workspaces.find((workspace) => workspace.id === workspaceId)
  const name = found?.name?.trim() ?? ''
  return name === '' ? null : name
}

/** The same rule for a row that already carries the name it was written with. */
export function vaultNameOrNull(name: string | null | undefined): string | null {
  const trimmed = name?.trim() ?? ''
  return trimmed === '' ? null : trimmed
}
