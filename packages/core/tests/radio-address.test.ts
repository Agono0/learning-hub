/**
 * Airplane mode with local radios (DISC-064) and address families (LSYN-063).
 */
import { describe, expect, it } from 'vitest'
import {
  addressFamily,
  isLocallyOffline,
  readLocalRadioState,
  sessionAddresses,
  type RadioSignals,
} from '../src'

const radios = (over: Partial<RadioSignals> = {}): RadioSignals => ({
  airplaneMode: false,
  wifiEnabled: true,
  bluetoothEnabled: false,
  ...over,
})

describe('airplane mode with local radios (DISC-064)', () => {
  it('syncs normally in airplane mode with Wi-Fi back on (rule 1)', () => {
    const state = readLocalRadioState(radios({ airplaneMode: true }))
    expect(state.canSync).toBe(true)
    expect(state.transports).toEqual(['lan'])
    expect(state.ask).toBeNull()
  })

  it('limits a Bluetooth-only device to the BLE transport (rule 2)', () => {
    const state = readLocalRadioState(
      radios({ airplaneMode: true, wifiEnabled: false, bluetoothEnabled: true }),
    )
    expect(state.transports).toEqual(['ble'])
    expect(state.canSync).toBe(true)
  })

  it('offers both transports when both radios are on, Wi-Fi first', () => {
    expect(readLocalRadioState(radios({ bluetoothEnabled: true })).transports).toEqual([
      'lan',
      'ble',
    ])
  })

  it('asks for a local radio, never for the internet (rules 3 and 4)', () => {
    const state = readLocalRadioState(
      radios({ airplaneMode: true, wifiEnabled: false, bluetoothEnabled: false }),
    )
    expect(state.canSync).toBe(false)
    expect(state.ask).toBe('enable-wifi-or-bluetooth')
    expect(state.needsInternet).toBe(false)
    expect(isLocallyOffline(state)).toBe(true)
  })
})

describe('address families (LSYN-063)', () => {
  it('reads IPv4, IPv6 and zoned link-local literals', () => {
    expect(addressFamily('192.168.1.4')).toBe('ipv4')
    expect(addressFamily('fe80::1')).toBe('ipv6')
    expect(addressFamily('fe80::1%en0')).toBe('ipv6')
    expect(addressFamily('fd12:3456::9')).toBe('ipv6')
  })

  it('refuses anything that is not a literal', () => {
    for (const value of [
      '',
      'localhost',
      '192.168.1',
      '192.168.1.999',
      'fe80::1%en0%en1',
      'gggg::1',
    ]) {
      expect(addressFamily(value)).toBeNull()
    }
  })

  it('builds a session URL per address, bracketing IPv6 (rule 3)', () => {
    const addresses = sessionAddresses({
      addresses: ['192.168.1.4', 'fe80::1%en0', 'fe80::1%en0', 'nonsense'],
      port: 7331,
    })
    expect(addresses).toEqual([
      { address: '192.168.1.4', family: 'ipv4', url: 'http://192.168.1.4:7331/' },
      { address: 'fe80::1%en0', family: 'ipv6', url: 'http://[fe80::1%en0]:7331/' },
    ])
  })

  it('works on an IPv6-only LAN and honours a preferred family', () => {
    const only = sessionAddresses({ addresses: ['fe80::2', 'fd00::3'], port: 80 })
    expect(only.map((a) => a.family)).toEqual(['ipv6', 'ipv6'])
    const preferred = sessionAddresses({
      addresses: ['fe80::2', '10.0.0.5'],
      port: 80,
      prefer: 'ipv6',
    })
    expect(preferred[0]!.family).toBe('ipv6')
  })
})
