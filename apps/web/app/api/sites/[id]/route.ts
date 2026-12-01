// Route shim — the implementation lives in the runtime-neutral handler (@/server/handlers/sites/[id]/route).
export { GET, PATCH, DELETE } from '@/server/handlers/sites/[id]/route'

export const runtime = 'nodejs'
