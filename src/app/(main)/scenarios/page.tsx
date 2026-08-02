import { Suspense } from 'react'
import { ScenariosView } from './scenarios-view'

export default function ScenariosPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-400">正在加载风险监测场景…</div>}>
      <ScenariosView />
    </Suspense>
  )
}
