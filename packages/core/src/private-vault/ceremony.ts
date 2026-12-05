/**
 * An outage during the key ceremony (ENC-436). Pure policy: a marker records progress, a
 * half finished ceremony is cleaned up before a retry, and registration is idempotent per
 * device id so a crash between the two does not make two devices.
 */

export type CeremonyDenial = 'ceremony_incomplete'

export type CeremonyVerdict<T> = { ok: true; value: T } | { ok: false; denial: CeremonyDenial }

const ok = <T>(value: T): CeremonyVerdict<T> => ({ ok: true, value })
const no = <T = never>(denial: CeremonyDenial): CeremonyVerdict<T> => ({ ok: false, denial })

export type CeremonyStep = 'started' | 'key-made' | 'registered' | 'confirmed'

/** ENC-436 rule 1: the marker's steps, in order. */
export const CEREMONY_STEPS: readonly CeremonyStep[] = [
  'started',
  'key-made',
  'registered',
  'confirmed',
]

export interface CeremonyMarker {
  step: CeremonyStep
  deviceId: string
}

/** ENC-436 rule 1: a restart reads the marker to know whether the ceremony finished. */
export function ceremonyFinished(marker: CeremonyMarker | null): boolean {
  return marker?.step === 'confirmed'
}

export interface RestartPlan {
  /** ENC-436 rule 2: partial key material is deleted before starting again. */
  deletePartialKeyMaterial: boolean
  /** ENC-436 rule 4: no item may be created before the ceremony completes. */
  mayCreateItems: false
  retryRegistration: boolean
}

export function restartPlan(marker: CeremonyMarker | null): RestartPlan {
  if (ceremonyFinished(marker))
    return { deletePartialKeyMaterial: false, mayCreateItems: false, retryRegistration: true }
  return { deletePartialKeyMaterial: true, mayCreateItems: false, retryRegistration: false }
}

/** ENC-436 rule 4: content is never encrypted with a key that will be discarded. */
export function mayCreateItem(marker: CeremonyMarker | null): CeremonyVerdict<true> {
  return ceremonyFinished(marker) ? ok(true) : no('ceremony_incomplete')
}

/** ENC-436 rule 6: two attempts with the same device id produce one device. */
export function registrationKey(deviceId: string): string {
  return `device:${deviceId}`
}

/** ENC-436 rule 5: a finished ceremony retries registration on the next start. */
export function retriesRegistration(marker: CeremonyMarker | null): boolean {
  return marker?.step === 'registered' || marker?.step === 'key-made'
}

/** ENC-436 rule 7: the marker clears only after the service confirms. */
export function clearsMarker(confirmed: boolean): boolean {
  return confirmed
}

/** ENC-436 rule 3: one message, and it offers the retry. */
export function incompleteMessage(): {
  template: 'privatevault.ceremony.incomplete'
  retryAction: true
} {
  return { template: 'privatevault.ceremony.incomplete', retryAction: true }
}
