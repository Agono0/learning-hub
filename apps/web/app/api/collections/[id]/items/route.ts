// Route shim — the implementation lives in the runtime-neutral handler (@/server/handlers/collections/[id]/items/route).
export { POST, PATCH, DELETE } from '@/server/handlers/collections/[id]/items/route'

export const runtime = 'nodejs'
