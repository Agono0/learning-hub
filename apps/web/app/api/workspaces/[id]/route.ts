// Route shim: the implementation lives in the runtime-neutral handler.
export { PATCH, DELETE, POST } from '@/server/handlers/workspaces/[id]/route'

export const runtime = 'nodejs'
