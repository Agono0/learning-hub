/**
 * macOS and Linux discovery error states (spec 25-platform-specific PLAT-153).
 *
 * Two desktop failure modes: a macOS local-network denial (same silent OS-level stop as iOS,
 * with a Settings pane that moved between releases) and a Linux box with no running mDNS
 * responder, where nothing is wrong with the app at all.
 *
 * Both states degrade to manual pairing and neither is a dead end (rule 3). The app never
 * installs a system daemon itself; the Linux card points at the distro's package and stops there
 * (rule 4).
 */
import { APPLE_BANNER_INTERVAL_MS, MACOS_LOCAL_NETWORK_PANE } from './apple-errors'

export const DESKTOP_DISCOVERY_ERRORS = [
  'macos_local_network_denied',
  'linux_no_mdns_responder',
] as const

export type DesktopDiscoveryError = (typeof DESKTOP_DISCOVERY_ERRORS)[number]

/** The distributions the Linux card carries hints for, in display order. */
export const LINUX_HINT_DISTROS = ['debian', 'ubuntu', 'fedora', 'arch'] as const

export type LinuxDistro = (typeof LINUX_HINT_DISTROS)[number]

/** Per-distro install hints. Pointing only: the app never runs a package manager (rule 4). */
export const LINUX_MDNS_HINTS: Readonly<Record<LinuxDistro, readonly string[]>> = {
  debian: [
    'Install the mDNS responder: sudo apt install avahi-daemon',
    'Then start it: sudo systemctl enable --now avahi-daemon',
  ],
  ubuntu: [
    'Install the mDNS responder: sudo apt install avahi-daemon',
    'Then start it: sudo systemctl enable --now avahi-daemon',
  ],
  fedora: [
    'Install the mDNS responder: sudo dnf install avahi',
    'Then start it: sudo systemctl enable --now avahi-daemon',
  ],
  arch: [
    'Install the mDNS responder: sudo pacman -S avahi',
    'Then start it: sudo systemctl enable --now avahi-daemon',
  ],
}

export interface MacosDeniedBanner {
  show: boolean
  /** The Settings pane path for this release, so the copy can name where it lives (rule 1). */
  panePath: string
  copyKey: string
  manualPairingCode: true
}

/** The macOS denial banner, once a day at most, naming the pane path (rule 1). */
export function macosDeniedBanner(input: {
  lastShownAt?: number | null
  now: number
}): MacosDeniedBanner {
  const elapsed =
    input.lastShownAt === null || input.lastShownAt === undefined
      ? Infinity
      : input.now - input.lastShownAt
  return {
    show: elapsed >= APPLE_BANNER_INTERVAL_MS,
    panePath: MACOS_LOCAL_NETWORK_PANE.sonoma_and_later,
    copyKey: 'platform.desktop.macos_local_network_denied',
    manualPairingCode: true,
  }
}

export interface LinuxSetupCard {
  error: 'linux_no_mdns_responder'
  hints: { distro: LinuxDistro; steps: readonly string[] }[]
  /** The app never installs anything itself (rule 4). */
  installsDaemon: false
  manualPairingCode: true
  copyKey: string
}

/**
 * The Linux setup card (rule 2): hints for the top distributions only, plus the manual
 * pairing-code fallback that keeps sync working without a responder (rule 3).
 */
export function linuxSetupCard(distro?: LinuxDistro): LinuxSetupCard {
  const chosen = distro ? [distro] : [...LINUX_HINT_DISTROS]
  return {
    error: 'linux_no_mdns_responder',
    hints: chosen.map((name) => ({ distro: name, steps: LINUX_MDNS_HINTS[name] })),
    installsDaemon: false,
    manualPairingCode: true,
    copyKey: 'platform.desktop.linux_no_mdns_responder',
  }
}

/** Which desktop error (if any) a probe result maps to. */
export function desktopErrorFor(input: {
  platform: 'macos' | 'linux'
  localNetworkDenied?: boolean
  mdnsResponderRunning?: boolean
}): DesktopDiscoveryError | null {
  if (input.platform === 'macos')
    return input.localNetworkDenied ? 'macos_local_network_denied' : null
  return input.mdnsResponderRunning === false ? 'linux_no_mdns_responder' : null
}
