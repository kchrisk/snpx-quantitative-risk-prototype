import { Suspense } from 'react'
import { ResultDetailView } from './result-detail-view'

export default function ResultDetailPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-400">正在加载结果详情…</div>}>
      <ResultDetailView />
    </Suspense>
  )
}
