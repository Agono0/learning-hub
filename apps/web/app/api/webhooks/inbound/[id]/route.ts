// Route shim — the implementation lives in the runtime-neutral handler (@/server/handlers/webhooks/inbound/[id]/route).
export { PATCH, DELETE } from '@/server/handlers/webhooks/inbound/[id]/route'

export const runtime = 'nodejs'
