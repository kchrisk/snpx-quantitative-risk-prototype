import { Suspense } from 'react'
import { CluesView } from './clues-view'

export default function CluesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-400">正在加载异常行为线索…</div>}>
      <CluesView />
    </Suspense>
  )
}
