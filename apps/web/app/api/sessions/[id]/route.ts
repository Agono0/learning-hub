// Route shim — the implementation lives in the runtime-neutral handler (@/server/handlers/sessions/[id]/route).
export { PATCH, DELETE } from '@/server/handlers/sessions/[id]/route'

export const runtime = 'nodejs'
