'use client'

import { useCallback, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { X } from 'lucide-react'
import { parseListParams, updateParam, removeParams } from '@/lib/search-params'
import {
  RISK_DOMAINS,
  RESULT_JUDGEMENTS,
  RESULT_DESTINATIONS,
  DATA_STATUSES,
  TIME_RANGES,
  RESULT_SORTS,
  getTimeRangeBounds,
} from '@/config/filter-options'
import { getResults, getResultStats, getScenarioById } from '@/mocks/selectors'

const judgementColors: Record<string, string> = {
  达到线索生成条件: 'bg-orange-100 text-orange-800',
  关注结果: 'bg-yellow-100 text-yellow-800',
  留存结果: 'bg-gray-100 text-gray-600',
  试算命中: 'bg-purple-100 text-purple-800',
}
const destinationColors: Record<string, string> = {
  已生成异常行为线索: 'bg-blue-100 text-blue-800',
  持续关注中: 'bg-yellow-100 text-yellow-800',
  待查看: 'bg-gray-100 text-gray-600',
  已查看并留存: 'bg-gray-50 text-gray-500',
  试算无正式去向: 'bg-purple-50 text-purple-600',
  数据修正后已更新: 'bg-cyan-100 text-cyan-800',
}

export function MonitoringResultsView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useMemo(() => parseListParams(searchParams), [searchParams])

  const resultType = params.resultType ?? 'formal'
  const isFormal = resultType === 'formal'
  const timeRange = params.timeRange ?? '近7天'
  const bounds = getTimeRangeBounds(timeRange)

  const setParam = useCallback(
    (key: string, value?: string | null) => {
      router.replace(`/monitoring-results${updateParam(searchParams, key, value)}`, { scroll: false })
    },
    [router, searchParams],
  )

  const switchTab = (mode: 'formal' | 'trial') => {
    // 切换页签时清除不适用参数
    if (mode === 'trial') {
      const next = removeParams(searchParams, ['judgement', 'destination', 'dataStatus', 'riskDomain', 'entityId'])
      router.replace(`/monitoring-results?${next.replace(/^\?/, '')}&resultType=trial`, { scroll: false })
    } else {
      router.replace('/monitoring-results?resultType=formal', { scroll: false })
    }
  }

  const filter = useMemo(() => {
    const base = {
      resultNature: isFormal ? ('正式结果' as const) : ('试算结果' as const),
      scenarioId: params.scenarioId,
      judgement: params.judgement,
      destination: params.destination,
      riskDomain: params.riskDomain,
      dataStatus: params.dataStatus,
      monitorObject: params.monitorObject,
      keyword: params.keyword,
      dateFrom: bounds.from,
      dateTo: bounds.to,
    }
    return base
  }, [isFormal, params.scenarioId, params.judgement, params.destination, params.riskDomain, params.dataStatus, params.monitorObject, params.keyword, bounds.from, bounds.to])

  const results = useMemo(() => {
    let list = getResults(filter)
    if (params.trialVersion) {
      list = list.filter(r => r.trialMeta?.ruleId === params.trialVersion)
    }
    return list
  }, [filter, params.trialVersion])
  const stats = useMemo(() => getResultStats(filter), [filter])

  // 试算版本列表
  const trialVersions = useMemo(() => {
    const trialAll = getResults({ resultNature: '试算结果' })
    const ids = new Set(trialAll.map(r => r.trialMeta?.ruleId).filter(Boolean) as string[])
    return Array.from(ids).sort()
  }, [])

  const sorted = useMemo(() => {
    const list = [...results]
    switch (params.sort) {
      case 'scenario':
        list.sort((a, b) => a.scenarioId.localeCompare(b.scenarioId) || b.formationTime.localeCompare(a.formationTime))
        break
      case 'judgement':
        list.sort((a, b) => a.judgement.localeCompare(b.judgement) || b.formationTime.localeCompare(a.formationTime))
        break
      case 'destination':
        list.sort((a, b) => a.destination.localeCompare(b.destination) || b.formationTime.localeCompare(a.formationTime))
        break
      default:
        list.sort((a, b) => b.formationTime.localeCompare(a.formationTime))
    }
    return list
  }, [results, params.sort])

  const sourceScenario = params.scenarioId ? getScenarioById(params.scenarioId) : undefined
  const emptyMessage = isFormal
    ? '当前筛选范围内暂无需展示的风险监测结果。'
    : '当前筛选范围内暂无试算结果。'

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">风险监测结果</h1>
        <p className="text-sm text-gray-500 mt-0.5">查看风险监测场景运行后形成的具体事实及当前去向</p>
      </div>

      {/* 页签（URL 控制） */}
      <div className="flex gap-0 border-b">
        <button
          onClick={() => switchTab('formal')}
          className={`px-4 py-2 text-sm font-medium border-b-2 ${isFormal ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}
        >
          正式结果
        </button>
        <button
          onClick={() => switchTab('trial')}
          className={`px-4 py-2 text-sm font-medium border-b-2 ${!isFormal ? 'border-purple-600 text-purple-600' : 'border-transparent text-gray-500'}`}
        >
          试算结果
        </button>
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

      {!isFormal && (
        <div className="bg-purple-50 border border-purple-200 rounded-lg px-4 py-2.5 text-sm text-purple-800">
          以下内容依据待核准规则或试算参数形成，仅用于业务评审，不生成正式异常行为线索。
        </div>
      )}

      {/* 来源上下文 */}
      {sourceScenario && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 text-sm text-blue-800 flex items-center gap-2">
          <span>
            当前正在查看：
            <Link href={`/scenarios/${sourceScenario.id}`} className="font-medium underline">
              {sourceScenario.id} {sourceScenario.name}
            </Link>
          </span>
          <button
            onClick={() => {
              const next = removeParams(searchParams, ['scenarioId', 'from'])
              router.replace(`/monitoring-results?${next.replace(/^\?/, '')}`, { scroll: false })
            }}
            className="ml-auto inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
          >
            <X className="h-3 w-3" /> 清除场景筛选
          </button>
        </div>
      )}

      {/* 顶部统计（随筛选变化） */}
      {isFormal ? (
        <div className="grid grid-cols-5 gap-4">
          <StatCard label="结果总数" value={`${stats.total}条`} />
          <StatCard label="新增结果" value={`${stats.todayCount}条`} />
          <StatCard label="达到线索条件" value={`${stats.reachCondition}条`} tone="orange" />
          <StatCard label="关注结果" value={`${stats.followUp}条`} tone="yellow" />
          <StatCard label="涉及主体" value={`${stats.entities}家`} />
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-4">
          <StatCard label="试算结果" value={`${stats.total}条`} tone="purple" />
          <StatCard label="试算命中" value={`${stats.trialHit}条`} tone="purple" />
          <StatCard label="试算版本" value={`${trialVersions.length}个`} />
          <StatCard label="涉及主体" value={`${stats.entities}家`} />
        </div>
      )}

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2 text-xs flex-wrap">
            {isFormal ? (
              <>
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
                <label className="text-gray-500">场景</label>
                <select
                  className="border rounded px-2 py-1"
                  value={params.scenarioId ?? ''}
                  onChange={e => setParam('scenarioId', e.target.value || null)}
                >
                  <option value="">全部</option>
                  {getResults({ resultNature: '正式结果' })
                    .map(r => r.scenarioId)
                    .filter((v, i, a) => a.indexOf(v) === i)
                    .sort()
                    .map(id => (
                      <option key={id} value={id}>{id} {getScenarioById(id)?.name}</option>
                    ))}
                </select>
                <label className="text-gray-500">判断结果</label>
                <select
                  className="border rounded px-2 py-1"
                  value={params.judgement ?? ''}
                  onChange={e => setParam('judgement', e.target.value || null)}
                >
                  <option value="">全部</option>
                  {RESULT_JUDGEMENTS.filter(j => j !== '试算命中').map(j => (
                    <option key={j} value={j}>{j}</option>
                  ))}
                </select>
                <label className="text-gray-500">当前去向</label>
                <select
                  className="border rounded px-2 py-1"
                  value={params.destination ?? ''}
                  onChange={e => setParam('destination', e.target.value || null)}
                >
                  <option value="">全部</option>
                  {RESULT_DESTINATIONS.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <label className="text-gray-500">数据状态</label>
                <select
                  className="border rounded px-2 py-1"
                  value={params.dataStatus ?? ''}
                  onChange={e => setParam('dataStatus', e.target.value || null)}
                >
                  <option value="">全部</option>
                  {DATA_STATUSES.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </>
            ) : (
              <>
                <label className="text-gray-500">场景</label>
                <select
                  className="border rounded px-2 py-1"
                  value={params.scenarioId ?? ''}
                  onChange={e => setParam('scenarioId', e.target.value || null)}
                >
                  <option value="">全部</option>
                  {getResults({ resultNature: '试算结果' })
                    .map(r => r.scenarioId)
                    .filter((v, i, a) => a.indexOf(v) === i)
                    .sort()
                    .map(id => (
                      <option key={id} value={id}>{id} {getScenarioById(id)?.name}</option>
                    ))}
                </select>
                <label className="text-gray-500">试算版本</label>
                <select
                  className="border rounded px-2 py-1"
                  value={params.trialVersion ?? ''}
                  onChange={e => setParam('trialVersion', e.target.value || null)}
                >
                  <option value="">全部</option>
                  {trialVersions.map(v => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
                <label className="text-gray-500">候选判断</label>
                <select
                  className="border rounded px-2 py-1"
                  value={params.judgement ?? ''}
                  onChange={e => setParam('judgement', e.target.value || null)}
                >
                  <option value="">全部</option>
                  <option value="试算命中">试算命中</option>
                </select>
              </>
            )}
            <label className="text-gray-500 ml-2">排序</label>
            <select
              className="border rounded px-2 py-1"
              value={params.sort ?? 'time'}
              onChange={e => setParam('sort', e.target.value)}
            >
              {RESULT_SORTS.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <div className="ml-auto flex items-center gap-1">
              {isFormal && (
                <>
                  <label className="text-gray-500">监测对象</label>
                  <input
                    className="border rounded px-2 py-1 text-xs w-32"
                    placeholder="主体或对象"
                    defaultValue={params.monitorObject ?? ''}
                    onKeyDown={e => {
                      if (e.key === 'Enter') setParam('monitorObject', (e.target as HTMLInputElement).value || null)
                    }}
                  />
                </>
              )}
              <label className="text-gray-500">搜索</label>
              <input
                className="border rounded px-2 py-1 text-xs w-36"
                placeholder="主体或结果内容"
                defaultValue={params.keyword ?? ''}
                onKeyDown={e => {
                  if (e.key === 'Enter') setParam('keyword', (e.target as HTMLInputElement).value || null)
                }}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {sorted.length === 0 ? (
            <p className="text-sm text-gray-500 py-6 text-center">{emptyMessage}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>形成时间</TableHead>
                  <TableHead className="w-[220px]">场景 / 对象</TableHead>
                  <TableHead>事实摘要</TableHead>
                  <TableHead>判断结果</TableHead>
                  <TableHead>数据状态</TableHead>
                  <TableHead>当前去向</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map(r => (
                  <TableRow key={r.id} className="cursor-pointer hover:bg-gray-50">
                    <TableCell className="text-xs whitespace-nowrap">{r.formationTime.slice(5, 16).replace('T', ' ')}</TableCell>
                    <TableCell>
                      <Link href={`/scenarios/${r.scenarioId}`} className="text-xs font-medium text-blue-700 hover:underline block">
                        {r.scenarioName}
                      </Link>
                      <Link href={r.entityId ? `/market-entities/${r.entityId}` : '#'} className="text-[10px] text-gray-400 hover:underline">
                        {r.monitorObject}
                      </Link>
                    </TableCell>
                    <TableCell className="text-xs max-w-[320px]">{r.factSummary}</TableCell>
                    <TableCell>
                      <Badge className={`text-[10px] ${judgementColors[r.judgement]}`}>{r.judgement}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-gray-500">{r.dataStatus}</TableCell>
                    <TableCell className="text-xs">
                      {r.associatedClueId ? (
                        <Link href={`/clues/${r.associatedClueId}`} className={`text-[10px] px-2 py-0.5 rounded ${destinationColors[r.destination]}`}>
                          {r.destination}
                        </Link>
                      ) : (
                        <span className={`text-[10px] px-2 py-0.5 rounded ${destinationColors[r.destination] ?? 'text-gray-400'}`}>
                          {r.destination}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link href={`/monitoring-results/${r.id}`} className="text-xs text-blue-600 hover:underline">
                        查看 ›
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <p className="text-xs text-gray-400 mt-2">共 {sorted.length} 项。</p>
        </CardContent>
      </Card>
    </div>
  )
}

function StatCard({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'orange' | 'yellow' | 'purple' }) {
  const tones: Record<string, string> = {
    default: 'text-gray-900',
    orange: 'text-orange-700',
    yellow: 'text-yellow-700',
    purple: 'text-purple-700',
  }
  return (
    <div className="bg-white rounded-lg border p-3 text-center">
      <div className={`text-2xl font-bold ${tones[tone]}`}>{value}</div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  )
}
