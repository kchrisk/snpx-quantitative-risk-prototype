'use client'

import { useCallback, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ArrowRight, ChevronRight } from 'lucide-react'
import { parseListParams, updateParam, buildListQuery } from '@/lib/search-params'
import { RISK_DOMAINS, RULE_STATUSES, RUN_STATUSES, TIME_RANGES, SCENARIO_SORTS, getTimeRangeBounds } from '@/config/filter-options'
import {
  getScenarios,
  sortScenariosByPriority,
  getScenarioStats,
  getResults,
  getClues,
} from '@/mocks/selectors'

const runStatusColors: Record<string, string> = {
  正常: 'bg-green-100 text-green-800',
  部分受影响: 'bg-yellow-100 text-yellow-800',
  暂不可监测: 'bg-red-100 text-red-800',
}
const ruleStatusColors: Record<string, string> = {
  已生效: 'bg-green-100 text-green-800',
  待核准: 'bg-yellow-100 text-yellow-800',
  未启用: 'bg-gray-100 text-gray-600',
}

export function ScenariosView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useMemo(() => parseListParams(searchParams), [searchParams])

  const timeRange = params.timeRange ?? '近7天'
  const bounds = getTimeRangeBounds(timeRange)

  const setParam = useCallback(
    (key: string, value?: string | null) => {
      router.replace(`/scenarios${updateParam(searchParams, key, value)}`, { scroll: false })
    },
    [router, searchParams],
  )

  const filter = {
    riskDomain: params.riskDomain,
    runStatus: params.operationStatus,
    ruleStatus: params.ruleStatus,
    keyword: params.keyword,
  }
  const baseScenarios = getScenarios(filter)
  const stats = getScenarioStats(filter)

  // 每个场景的正式/试算结果数与在办线索数
  const scenarioCounts = useMemo(() => {
    const map = new Map<string, { formal: number; trial: number; activeClues: number }>()
    for (const s of baseScenarios) {
      map.set(s.id, {
        formal: getResults({ scenarioId: s.id, resultNature: '正式结果', dateFrom: bounds.from, dateTo: bounds.to }).length,
        trial: getResults({ scenarioId: s.id, resultNature: '试算结果', dateFrom: bounds.from, dateTo: bounds.to }).length,
        activeClues: getClues({ scenarioId: s.id, tab: 'active' }).length,
      })
    }
    return map
  }, [baseScenarios, bounds.from, bounds.to])

  const sorted = useMemo(() => {
    const list = [...baseScenarios]
    if (params.sort === 'domain') {
      list.sort((a, b) => a.riskDomain.localeCompare(b.riskDomain) || a.id.localeCompare(b.id))
    } else if (params.sort === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name))
    } else {
      return sortScenariosByPriority(list)
    }
    return list
  }, [baseScenarios, params.sort])

  const affectedCount = stats.affected + stats.unmonitorable

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">风险监测场景</h1>
        <p className="text-sm text-gray-500 mt-0.5">了解系统监测什么，以及各场景当前是否正常运行</p>
      </div>

      {/* 顶部统计（随筛选变化） */}
      <div className="flex items-center gap-4">
        <StatChip label="场景总数" value={stats.total} />
        <StatChip label="正常运行" value={stats.normal} tone="green" />
        <StatChip label="部分受影响" value={stats.affected} tone="yellow" />
        <StatChip label="暂不可监测" value={stats.unmonitorable} tone="red" />
        <StatChip label="待核准" value={stats.pendingRule} tone="orange" />
        <div className="ml-auto flex items-center gap-2 text-xs text-gray-500">
          <span>统计范围</span>
          <select
            className="border rounded px-2 py-1"
            value={timeRange}
            onChange={e => setParam('timeRange', e.target.value)}
          >
            {TIME_RANGES.map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
      </div>

      {/* 受影响提示 */}
      {affectedCount > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-2 text-sm text-yellow-800">
          提示：当前有 {stats.affected} 个场景部分受影响、{stats.unmonitorable} 个场景暂不可监测，
          相关结果可能不完整。
          <Link href="/data-operations" className="underline ml-2">查看数据运行监测</Link>
        </div>
      )}

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <label className="text-gray-500">风险域</label>
            <select
              className="border rounded px-2 py-1"
              value={params.riskDomain ?? ''}
              onChange={e => setParam('riskDomain', e.target.value || null)}
            >
              <option value="">全部</option>
              {RISK_DOMAINS.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <label className="text-gray-500">运行情况</label>
            <select
              className="border rounded px-2 py-1"
              value={params.operationStatus ?? ''}
              onChange={e => setParam('operationStatus', e.target.value || null)}
            >
              <option value="">全部</option>
              {RUN_STATUSES.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <label className="text-gray-500">规则状态</label>
            <select
              className="border rounded px-2 py-1"
              value={params.ruleStatus ?? ''}
              onChange={e => setParam('ruleStatus', e.target.value || null)}
            >
              <option value="">全部</option>
              {RULE_STATUSES.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <label className="text-gray-500 ml-2">排序</label>
            <select
              className="border rounded px-2 py-1"
              value={params.sort ?? 'priority'}
              onChange={e => setParam('sort', e.target.value)}
            >
              {SCENARIO_SORTS.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <div className="ml-auto flex items-center gap-1">
              <label className="text-gray-500">搜索</label>
              <input
                className="border rounded px-2 py-1 text-xs w-44"
                placeholder="场景名称或编号"
                defaultValue={params.keyword ?? ''}
                onKeyDown={e => {
                  if (e.key === 'Enter') setParam('keyword', (e.target as HTMLInputElement).value || null)
                }}
              />
              <button
                className="border rounded px-2 py-1 hover:bg-gray-100"
                onClick={() => {
                  const input = document.querySelector<HTMLInputElement>('input[placeholder="场景名称或编号"]')
                  setParam('keyword', input?.value || null)
                }}
              >
                查询
              </button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {sorted.length === 0 ? (
            <p className="text-sm text-gray-500 py-6 text-center">当前筛选范围内暂无风险监测场景。</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[260px]">场景</TableHead>
                  <TableHead>风险域</TableHead>
                  <TableHead>监测对象</TableHead>
                  <TableHead>规则状态</TableHead>
                  <TableHead>运行情况</TableHead>
                  <TableHead className="text-right">正式结果</TableHead>
                  <TableHead className="text-right">试算结果</TableHead>
                  <TableHead className="text-right">在办线索</TableHead>
                  <TableHead className="text-right">数据更新至</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map(s => {
                  const counts = scenarioCounts.get(s.id)
                  const pending = s.ruleStatus === '待核准'
                  return (
                    <TableRow key={s.id} className="group">
                      <TableCell>
                        <Link
                          href={`/scenarios/${s.id}`}
                          className="text-sm font-medium text-blue-700 hover:underline inline-flex items-center gap-1"
                        >
                          {s.name} <ChevronRight className="h-3 w-3" />
                        </Link>
                        <div className="text-[10px] text-gray-400">{s.id}</div>
                      </TableCell>
                      <TableCell className="text-xs text-gray-600">{s.riskDomain}</TableCell>
                      <TableCell className="text-xs text-gray-600">{s.monitorTarget}</TableCell>
                      <TableCell>
                        <Badge className={`text-[10px] ${ruleStatusColors[s.ruleStatus]}`}>{s.ruleStatus}</Badge>
                      </TableCell>
                      <TableCell>
                        {(s.runStatus === '部分受影响' || s.runStatus === '暂不可监测') ? (
                          <Link
                            href={`/data-operations?scenarioId=${s.id}`}
                            className={`inline-flex items-center gap-0.5 text-[10px] px-2 py-0.5 rounded hover:opacity-80 ${runStatusColors[s.runStatus]}`}
                          >
                            {s.runStatus}
                            <ArrowRight className="h-2.5 w-2.5" />
                          </Link>
                        ) : (
                          <Badge className={`text-[10px] ${runStatusColors[s.runStatus]}`}>{s.runStatus}</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {pending ? (
                          <span className="text-xs text-gray-300">—</span>
                        ) : (
                          <Link
                            href={`/monitoring-results${buildListQuery({ resultType: 'formal', scenarioId: s.id })}`}
                            className="text-sm font-medium text-blue-600 hover:underline"
                          >
                            {counts?.formal ?? 0}
                          </Link>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {counts && counts.trial > 0 ? (
                          <Link
                            href={`/monitoring-results${buildListQuery({ resultType: 'trial', scenarioId: s.id })}`}
                            className="text-sm font-medium text-purple-600 hover:underline"
                          >
                            {counts.trial}
                          </Link>
                        ) : (
                          <span className="text-xs text-gray-300">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {!pending && counts && counts.activeClues > 0 ? (
                          <Link
                            href={`/clues${buildListQuery({ scenarioId: s.id, tab: 'active' })}`}
                            className="text-sm font-medium text-orange-600 hover:underline"
                          >
                            {counts.activeClues}
                          </Link>
                        ) : (
                          <span className="text-xs text-gray-300">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-gray-400 text-right">
                        {s.dataUpdateTime.slice(11, 16)}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
          <p className="text-xs text-gray-400 mt-2">
            共 {sorted.length} 项，按{sorted.length > 0 ? '查看优先顺序' : '—'}排列；排序用于安排查看顺序，不代表风险排名。
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

function StatChip({ label, value, tone = 'default' }: { label: string; value: number; tone?: 'default' | 'green' | 'yellow' | 'red' | 'orange' }) {
  const tones: Record<string, string> = {
    default: 'text-gray-900',
    green: 'text-green-700',
    yellow: 'text-yellow-600',
    red: 'text-red-600',
    orange: 'text-orange-600',
  }
  return (
    <div className="bg-white rounded-lg border p-3 text-center min-w-[80px]">
      <div className={`text-2xl font-bold ${tones[tone]}`}>{value}</div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  )
}
