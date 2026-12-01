/**
 * Airplane mode with local radios (spec 26, DISC-064).
 *
 * Airplane mode is not the same as offline. A phone in airplane mode with Wi-Fi
 * switched back on is a perfectly good sync network, and one with only
 * Bluetooth on can still pair and move small change sets (LSYN-043).
 *
 * The rule that matters for the user: the app asks for a local radio, never for
 * the internet, and never asks anyone to leave airplane mode (rule 4). Local
 * sync needs no internet at any step, so "offline" here means no local radio,
 * not no internet.
 */

/** The two local transports a session can use. */
export type LocalRadio = 'lan' | 'ble'

export interface RadioSignals {
  airplaneMode: boolean
  wifiEnabled: boolean
  bluetoothEnabled: boolean
}

/** What the Nearby sheet asks for when nothing can carry a session. */
export type RadioAsk = 'enable-wifi-or-bluetooth'

export interface LocalRadioState {
  /** Usable transports, most capable first. */
  transports: LocalRadio[]
  /** A session can start now. */
  canSync: boolean
  /** The one thing to ask the user for, or null. */
  ask: RadioAsk | null
  /** Local sync never needs the internet (rules 1 and 3). */
  needsInternet: false
}

/**
 * Reads the radio switches. Airplane mode itself does not gate anything: only
 * the radios that are actually on decide what can carry a session.
 */
export function readLocalRadioState(signals: RadioSignals): LocalRadioState {
  const transports: LocalRadio[] = []
  if (signals.wifiEnabled) transports.push('lan')
  if (signals.bluetoothEnabled) transports.push('ble')
  return {
    transports,
    canSync: transports.length > 0,
    ask: transports.length > 0 ? null : 'enable-wifi-or-bluetooth',
    needsInternet: false,
  }
}

/** True when the sheet shows its offline state: no radio can carry a session. */
export function isLocallyOffline(state: LocalRadioState): boolean {
  return !state.canSync
}
