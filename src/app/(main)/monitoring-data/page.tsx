import { Suspense } from 'react'
import { MonitoringDataView } from './monitoring-data-view'

export default function MonitoringDataPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-400">正在加载监测数据…</div>}>
      <MonitoringDataView />
    </Suspense>
  )
}
