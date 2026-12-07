/**
 * The at-rest switch's caller side (spec 27 ENC-055 and ENC-062): key derivation and the
 * wrong-passphrase check stay here in the client; the route owns the setting, the job cursor and
 * the conversion walk. The derived key is zeroed before either flow returns.
 */
import {
  type AtRestJob,
  type AtRestMode,
  type AtRestParams,
} from '@learning-hub/core/private-vault/at-rest'
import { deriveAtRestKey, openAtRestKey } from '@learning-hub/core/private-vault/at-rest'
import { apiGet, apiSend } from './transport'

export interface AtRestState {
  mode: AtRestMode
  job: AtRestJob
  hasParams: boolean
  params: AtRestParams | null
}

export function readAtRestState(): Promise<AtRestState> {
  return apiGet<AtRestState>('/api/settings/at-rest')
}

/** The conversion loop after a start: batches until the route says the job left `running`. */
async function driveConversion(): Promise<AtRestState> {
  let state = await apiSend<AtRestState>('/api/settings/at-rest', 'POST', { action: 'convert' })
  while (state.job.state === 'running') {
    state = await apiSend<AtRestState>('/api/settings/at-rest', 'POST', { action: 'convert' })
  }
  return state
}

/** Turn at-rest on: derive the key, hand the route the KDF parameters, walk the conversion. */
export async function enableAtRest(passphrase: string): Promise<AtRestState> {
  const derived = await deriveAtRestKey(passphrase)
  try {
    await apiSend('/api/settings/at-rest', 'POST', { action: 'enable', params: derived.params })
    return await driveConversion()
  } finally {
    derived.key.fill(0)
  }
}

/**
 * Turn at-rest off. The passphrase is checked against the stored parameters first, so a wrong one
 * stops the run before a single table is touched.
 */
export async function disableAtRest(
  passphrase: string,
  params: AtRestParams,
): Promise<AtRestState> {
  const key = await openAtRestKey(passphrase, params)
  try {
    await apiSend('/api/settings/at-rest', 'POST', { action: 'disable' })
    return await driveConversion()
  } finally {
    key.fill(0)
  }
}

/** Pick a failed conversion up where its cursor stopped. */
export async function resumeAtRest(): Promise<AtRestState> {
  await apiSend('/api/settings/at-rest', 'POST', { action: 'resume' })
  return driveConversion()
}
