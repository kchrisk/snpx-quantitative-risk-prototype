import { Suspense } from 'react'
import { EntityDetailView } from './entity-detail-view'

export default function EntityDetailPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-400">正在加载主体详情…</div>}>
      <EntityDetailView />
    </Suspense>
  )
}
