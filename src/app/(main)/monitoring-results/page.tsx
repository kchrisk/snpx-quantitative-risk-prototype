import { Suspense } from 'react'
import { MonitoringResultsView } from './monitoring-results-view'

export default function MonitoringResultsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-400">正在加载风险监测结果…</div>}>
      <MonitoringResultsView />
    </Suspense>
  )
}
