import { Suspense } from 'react'
import { ScenarioDetailView } from './scenario-detail-view'

export default async function ScenarioDetailPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-400">正在加载场景详情…</div>}>
      <ScenarioDetailView />
    </Suspense>
  )
}
