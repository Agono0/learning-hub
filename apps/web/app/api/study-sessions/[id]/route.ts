// Route shim — the implementation lives in the runtime-neutral handler (@/server/handlers/study-sessions/[id]/route).
export { DELETE, PATCH } from '@/server/handlers/study-sessions/[id]/route'

export const runtime = 'nodejs'
