// Route shim — the implementation lives in the runtime-neutral handler (@/server/handlers/one-time/[id]/route).
export { GET, DELETE } from '@/server/handlers/one-time/[id]/route'

export const runtime = 'nodejs'
