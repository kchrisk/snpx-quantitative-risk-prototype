import { Suspense } from 'react'
import { MarketEntitiesView } from './market-entities-view'

export default function MarketEntitiesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-400">正在加载市场主体画像…</div>}>
      <MarketEntitiesView />
    </Suspense>
  )
}
