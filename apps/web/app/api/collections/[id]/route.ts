// Route shim — the implementation lives in the runtime-neutral handler (@/server/handlers/collections/[id]/route).
export { GET, PATCH, DELETE } from '@/server/handlers/collections/[id]/route'

export const runtime = 'nodejs'
