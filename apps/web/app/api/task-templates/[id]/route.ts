// Route shim — the implementation lives in the runtime-neutral handler (@/server/handlers/task-templates/[id]/route).
export { GET, PATCH, DELETE } from '@/server/handlers/task-templates/[id]/route'

export const runtime = 'nodejs'
