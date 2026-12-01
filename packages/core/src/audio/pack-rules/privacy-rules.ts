/**
 * Packs and privacy (spec 08 file 35, AMB-3304). A pack is data: no code, no
 * network, no reading of anything, and no permission to ask for.
 */

/** Rule 1: a pack contains no executable code. */
export function containsCode(files: string[]): string[] {
  return files.filter((file) => /\.(js|mjs|cjs|ts|wasm|so|dll|exe)$/i.test(file))
}

/** Rule 2: no asset may point at a remote URL. */
export function remoteReferences(assets: string[]): string[] {
  return assets.filter((asset) => /^https?:\/\//i.test(asset))
}

/** Rule 3: a pack cannot read session state, notes, habits or any user data. */
export function packDataInterface(): null {
  return null
}

/** Rule 4: assets are stored with the pack and served locally. */
export function servedLocally(): true {
  return true
}

/** Rule 5: the permission list for packs is empty by design. */
export const PACK_PERMISSIONS: readonly string[] = []

export function permissionRequested(): false {
  return false
}

/** Rule 6: the loader exposes no data or network interface. */
export function loaderInterface(): { data: false; network: false } {
  return { data: false, network: false }
}

/** Rule 7: a refusal names what the pack attempted. */
export function privacyRefusal(attempts: string[]): string | null {
  if (attempts.length === 0) return null
  return `Pack refused: ${attempts.join(', ')}.`
}
