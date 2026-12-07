import dynamic from 'next/dynamic'

const WidgetSettingsPanel = dynamic(() =>
  import('@/components/WidgetSettingsPanel').then((m) => m.WidgetSettingsPanel),
)

export default function HomeWidgetSettingsPage() {
  return <WidgetSettingsPanel />
}
