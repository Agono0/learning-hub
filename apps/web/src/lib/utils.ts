/**
 * shadcn-style `cn` for copy-in components (React Bits, Magic UI, Motion Primitives expect
 * `@/lib/utils`). It delegates to the app's own `cx` so copied components and kit components
 * resolve classes the same way.
 */
export { cx as cn } from '@/ui/cx'
