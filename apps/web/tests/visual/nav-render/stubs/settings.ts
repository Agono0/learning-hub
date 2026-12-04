export const useStoredSetting = () => (window as unknown as { __locale?: string }).__locale ?? 'en'
