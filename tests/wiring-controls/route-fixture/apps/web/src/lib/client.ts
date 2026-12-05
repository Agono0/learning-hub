export const req = (path: string) => fetch(`/api/${path}`)
export const scoped = (path: string) => fetch(`/api/scope/${path}`)
