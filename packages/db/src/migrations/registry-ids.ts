/**
 * Registry id against file name.
 *
 * `assertMigrationOrder` compares the ids the registry holds, and nothing compares those ids with the
 * numbers in the file names. A file named for one number and registering another therefore passes
 * every typecheck and only shows up as a thrown order error in whichever branch happens to merge it
 * next to another claimant. Three files did exactly that in the 720/718/719 band, each registering
 * 717, so the check lives here as a pure function and a test runs it over the real tree.
 *
 * `id: 0` is the deliberate exception: a file that ships unnumbered for the merger to place is not
 * registered, so it must not be registered and must not be numbered.
 */

export interface RegistryFile {
  /** File name inside `packages/db/src/migrations`, such as `720-reading-inbox.ts`. */
  fileName: string
  /** The `id` the file registers, read from its own source. */
  id: number
  /** Whether `MIGRATIONS` holds this migration. */
  registered: boolean
}

export interface RegistryFinding {
  /** Stable code, naming the file and, for a mismatch, both numbers. */
  code: string
  fileName: string
}

const NUMBERED = /^(\d+)-.+\.ts$/

export function filenameNumber(fileName: string): number | null {
  const match = NUMBERED.exec(fileName)
  return match ? Number(match[1]) : null
}

export function checkRegistryIds(files: readonly RegistryFile[]): RegistryFinding[] {
  const findings: RegistryFinding[] = []
  const seen = new Map<number, string>()
  for (const file of files) {
    const number = filenameNumber(file.fileName)
    if (number === null) {
      if (file.registered) {
        findings.push({ code: `unnumbered_registered:${file.fileName}`, fileName: file.fileName })
      }
      continue
    }
    if (!file.registered) {
      findings.push({ code: `unregistered_numbered:${file.fileName}`, fileName: file.fileName })
    }
    if (file.id !== number) {
      findings.push({
        code: `id_mismatch:${file.fileName}:${file.id}!=${number}`,
        fileName: file.fileName,
      })
    }
    if (seen.has(file.id)) {
      findings.push({ code: `duplicate_id:${file.id}`, fileName: file.fileName })
    } else {
      seen.set(file.id, file.fileName)
    }
  }
  return findings
}
