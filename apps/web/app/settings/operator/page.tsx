import { OperatorConsole } from '@/components/OperatorConsole'

/**
 * Settings > Operator console. The screen itself is a client component: it reads the catalogue from
 * `/api/operator/actions` and runs one action at a time, so nothing about which actions exist is
 * baked into this route.
 */
export default function OperatorConsolePage() {
  return <OperatorConsole />
}
