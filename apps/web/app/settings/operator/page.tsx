import { OperatorConsole } from '@/components/OperatorConsole'
import { OperatorAreas } from '@/components/OperatorAreas'

/**
 * Settings > Operator console. The screen itself is a client component: it reads the catalogue from
 * `/api/operator/actions` and runs one action at a time, so nothing about which actions exist is
 * baked into this route. Under the action table, `OperatorAreas` renders the console's read-only
 * areas (backups, runbooks, retention, the service-key inventory and the rest of WS-2 and OPS-1)
 * from `/api/operator/areas`, and the break-glass panel from `/api/operator/grants`. Neither side
 * of the screen can show a secret value: the areas carry no field that could hold one, and a grant
 * refuses a secret read whatever the reason.
 */
export default function OperatorConsolePage() {
  return (
    <>
      <OperatorConsole />
      <OperatorAreas />
    </>
  )
}
