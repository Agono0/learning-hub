// Route shim — the implementation lives in the runtime-neutral handler (@/server/handlers/tags/[id]/route).
export { GET, PATCH, DELETE } from '@/server/handlers/tags/[id]/route'

export const runtime = 'nodejs'
