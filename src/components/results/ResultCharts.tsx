'use client'

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'

/**
 * 图表仅用于解释监测事实，所有图表均带中文标题、单位、图例和文字摘要；
 * 不使用风险评分，不使用颜色替代状态文字。
 */

export interface TrendPoint {
  label: string
  subject: number
  market?: number
}

export function DeviationTrendChart({
  series,
  unit,
  title,
  summary,
}: {
  series: TrendPoint[]
  unit: string
  title: string
  summary: string
}) {
  return (
    <div>
      <p className="text-sm font-medium text-gray-800 mb-1">{title}</p>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} unit={unit} />
            <Tooltip formatter={(value: number) => `${value} ${unit}`} />
            <Legend />
            <Line type="monotone" dataKey="subject" name="主体成交价" stroke="#2563eb" strokeWidth={2} dot={{ r: 2 }} />
            {series.some(p => p.market != null) && (
              <Line type="monotone" dataKey="market" name="同场市场均价" stroke="#f59e0b" strokeWidth={2} dot={{ r: 2 }} />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-gray-500 mt-1">图例：{series.some(p => p.market != null) ? '主体成交价 / 同场市场均价' : '主体成交价'}（单位：{unit}）</p>
      <p className="text-xs text-gray-500 mt-1">摘要：{summary}</p>
    </div>
  )
}

export function PriceTrendChart({
  series,
  unit,
  title,
  summary,
}: {
  series: { time: string; price: number; unit: string }[]
  unit: string
  title: string
  summary: string
}) {
  return (
    <div>
      <p className="text-sm font-medium text-gray-800 mb-1">{title}</p>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="time" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} unit={unit} domain={['auto', 'auto']} />
            <Tooltip formatter={(value: number) => `${value} ${unit}`} />
            <Legend />
            <Line type="stepAfter" dataKey="price" name="申报价格" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-gray-500 mt-1">图例：申报价格随时间变化（单位：{unit}）</p>
      <p className="text-xs text-gray-500 mt-1">摘要：{summary}</p>
    </div>
  )
}
