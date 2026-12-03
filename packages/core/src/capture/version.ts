/**
 * CRL-003: an older extension talking to a newer server degrades predictably. The previous two
 * minor versions are accepted, an omitted field takes its default and is recorded, anything older
 * gets 426 with a minimum version and its queued items wait (spec 17.08).
 */
export const SUPPORTED_MINOR_BEHIND = 2

export interface ExtensionVersion {
  major: number
  minor: number
  patch: number
}

export function parseVersion(value: string): ExtensionVersion | null {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(value.trim())
  if (match === null) return null
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) }
}

export function formatVersion(version: ExtensionVersion): string {
  return `${version.major}.${version.minor}.${version.patch}`
}

/** Rule 2: the floor is the server minor minus two, at the same major. */
export function minimumSupported(server: ExtensionVersion): ExtensionVersion {
  const minor = server.minor - SUPPORTED_MINOR_BEHIND
  return minor >= 0
    ? { major: server.major, minor, patch: 0 }
    : { major: server.major - 1, minor: Math.max(0, 12 + minor), patch: 0 }
}

function olderThan(client: ExtensionVersion, floor: ExtensionVersion): boolean {
  if (client.major !== floor.major) return client.major < floor.major
  return client.minor < floor.minor
}

export interface VersionCheck {
  accepted: boolean
  status: number
  minimum: string | null
  template: string | null
}

/** Rule 4: an unsupported client gets 426 and the minimum version in the message. */
export function checkVersion(client: ExtensionVersion, server: ExtensionVersion): VersionCheck {
  const floor = minimumSupported(server)
  if (olderThan(client, floor)) {
    return {
      accepted: false,
      status: 426,
      minimum: formatVersion(floor),
      template: 'capture.reliability.updateRequired',
    }
  }
  return { accepted: true, status: 200, minimum: null, template: null }
}

/** Rule 3: a field the older client omitted takes its default and the item records that. */
export function defaultedFields(omitted: readonly string[]): {
  fields: string[]
  recorded: true
  template: string
} {
  return {
    fields: [...omitted].sort(),
    recorded: true,
    template: 'capture.reliability.defaultedField',
  }
}

/** Rule 5: a queued item from an unsupported version stays queued until the extension updates. */
export function heldQueueLine(): { staysQueued: true; template: string } {
  return { staysQueued: true, template: 'capture.reliability.heldUntilUpdate' }
}
