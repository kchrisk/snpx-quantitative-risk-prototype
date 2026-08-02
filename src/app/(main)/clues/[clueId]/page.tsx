import { Suspense } from 'react'
import { ClueDetailView } from './clue-detail-view'

export default function ClueDetailPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-400">正在加载线索详情…</div>}>
      <ClueDetailView />
    </Suspense>
  )
}
