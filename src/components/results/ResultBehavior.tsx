'use client'

import type { MonitoringResult } from '@/domains/types'
import { DeviationTrendChart, PriceTrendChart } from './ResultCharts'

/**
 * 场景专属行为过程组件：根据 result.behaviorData.kind 选择对应展示，
 * 不复制整套详情页。仅解释监测事实，不包含认定与处置结论。
 */
export function ResultBehavior({ result }: { result: MonitoringResult }) {
  const b = result.behaviorData
  if (!b) {
    return (
      <p className="text-sm text-gray-500">
        本结果未配置场景专属行为过程展示，可结合上方关键事实与规则核对理解。
      </p>
    )
  }

  if (b.kind === '事件序列') {
    return (
      <div className="space-y-4">
        <div className="space-y-3">
          {b.timeline.map((e, i) => (
            <div key={i} className="flex items-start gap-3">
              <span className="text-xs font-medium text-gray-900 w-14 shrink-0 pt-0.5">{e.time}</span>
              <div className="w-2 h-2 rounded-full bg-blue-400 mt-1 shrink-0" />
              <div className="text-sm text-gray-600">
                {e.event}
                {e.detail && <span className="text-xs text-gray-400 ml-2">{e.detail}</span>}
              </div>
              {i < b.timeline.length - 1 && <div className="w-px h-6 bg-gray-200 ml-[3px] hidden" />}
            </div>
          ))}
        </div>
        {b.closingTime && (
          <p className="text-xs text-gray-500">关门时间位置：{b.closingTime}（上述事件均发生在关门时间之前）</p>
        )}
        {b.priceSeries && (
          <PriceTrendChart
            series={b.priceSeries}
            unit={b.priceSeries[0].unit}
            title="申报价格随时间变化"
            summary={`共发生 ${b.timeline.filter(t => t.event.includes('撤回')).length} 次撤回，最大调价 ${result.keyFacts['最大调价幅度'] ?? ''}。`}
          />
        )}
      </div>
    )
  }

  if (b.kind === '主体对比') {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4 text-xs text-gray-600 flex-wrap">
          <span>平均提交时间差：<span className="font-medium text-gray-900">{b.timeDiff}</span></span>
          <span>电量差：<span className="font-medium text-gray-900">{b.quantityDiff}</span></span>
          <span>代理/关联关系：<span className="font-medium text-gray-900">{b.relation}</span></span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b text-left text-gray-500">
                <th className="pb-2">报价段</th>
                <th className="pb-2">{b.leftLabel}</th>
                <th className="pb-2">{b.rightLabel}</th>
                <th className="pb-2">价差</th>
              </tr>
            </thead>
            <tbody>
              {b.segments.map(s => (
                <tr key={s.seg} className="border-b">
                  <td className="py-1.5">{s.seg}</td>
                  <td className="py-1.5">{s.left}</td>
                  <td className="py-1.5">{s.right}</td>
                  <td className="py-1.5 text-gray-500">{s.diff}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-gray-500">
          摘要：{b.leftLabel} 与 {b.rightLabel} 十段报价价格高度相似，{b.timeDiff}，电量曲线{b.quantityDiff}。已备案代理关系待核实，仅作为解释参考。
        </p>
      </div>
    )
  }

  if (b.kind === '持续趋势') {
    const series = b.series.map(p => ({ label: p.date, subject: p.subject, market: p.market }))
    return (
      <DeviationTrendChart
        series={series}
        unit={b.unit}
        title="主体成交价与同场市场均价趋势"
        summary={`偏离方向：${b.direction}；偏离幅度：${b.deviation}；连续偏离天数：${result.keyFacts['连续偏离天数'] ?? '—'}。`}
      />
    )
  }

  if (b.kind === '访问安全') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3 text-sm">
          <div className="bg-gray-50 rounded p-3 text-center">
            <div className="text-lg font-bold text-gray-900">{b.frequency}</div>
            <div className="text-xs text-gray-500">访问频率</div>
          </div>
          <div className="bg-gray-50 rounded p-3 text-center">
            <div className="text-lg font-bold text-red-700">{b.unauthorizedCount}次</div>
            <div className="text-xs text-gray-500">越权请求</div>
          </div>
          <div className="bg-gray-50 rounded p-3 text-center">
            <div className="text-lg font-bold text-orange-700">{b.taskMatch}</div>
            <div className="text-xs text-gray-500">授权任务匹配</div>
          </div>
        </div>
        <div className="space-y-3">
          {b.accessTimeline.map((e, i) => (
            <div key={i} className="flex items-start gap-3">
              <span className="text-xs font-medium text-gray-900 w-20 shrink-0 pt-0.5">{e.time}</span>
              <div className="w-2 h-2 rounded-full bg-red-400 mt-1 shrink-0" />
              <div className="text-sm text-gray-600">
                {e.event}
                {e.detail && <span className="text-xs text-gray-400 ml-2">{e.detail}</span>}
              </div>
            </div>
          ))}
        </div>
        <div className="bg-orange-50 border border-orange-200 rounded p-3">
          <p className="text-xs font-medium text-orange-800">临时系统保护措施</p>
          <ul className="list-disc list-inside text-xs text-orange-700 mt-1 space-y-0.5">
            {b.tempProtection.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
          <p className="text-xs text-orange-600 mt-1">
            临时保护措施不等于异常行为认定，也不等于正式分类处置决定。
          </p>
        </div>
      </div>
    )
  }

  return null
}
