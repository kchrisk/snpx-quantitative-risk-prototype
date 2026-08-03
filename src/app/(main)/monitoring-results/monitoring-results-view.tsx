'use client'

import { useCallback, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { parseListParams, updateParam, removeParams, detailHrefWithContext, type ListParams } from '@/lib/search-params'
import {
  RISK_DOMAINS,
  RESULT_JUDGEMENTS,
  TIME_RANGES,
  getTimeRangeBounds,
} from '@/config/filter-options'
import { RISK_CATEGORIES, RISK_CATEGORY_LABELS } from '@/config/risk-categories'
import {
  getResults,
  getResultStats,
  getScenarioById,
} from '@/mocks/selectors'
import {
  applyFormalResultView,
  applyTrialResultView,
  sortFormalResultsForViewing,
  sortTrialResultsForViewing,
  type FormalResultView,
  type TrialResultView,
} from '@/mocks/selectors-round2'
import { StatusBanner } from '@/components/common/StatusBanner'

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

const FORMAL_VIEWS: { value: FormalResultView; label: string }[] = [
  { value: 'all', label: '全部正式结果' },
  { value: 'clue-condition', label: '达到线索条件' },
  { value: 'follow-up', label: '关注结果' },
  { value: 'unread', label: '待查看' },
  { value: 'continuing', label: '持续关注' },
  { value: 'data-update', label: '数据更新' },
]

const TRIAL_VIEWS: { value: TrialResultView; label: string }[] = [
  { value: 'all', label: '全部试算' },
  { value: 'trial-hit', label: '试算命中' },
  { value: 'pending-caliber', label: '待确认口径' },
  { value: 'data-insufficient', label: '数据不足' },
]

export function MonitoringResultsView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useMemo(() => parseListParams(searchParams), [searchParams])

  const resultType = params.resultType ?? 'formal'
  const isFormal = resultType === 'formal'
  const timeRange = params.timeRange ?? '近7天'
  const bounds = getTimeRangeBounds(timeRange)

  const category = RISK_CATEGORY_LABELS.includes(params.category ?? '') ? params.category : undefined
  const formalView = (params.view as FormalResultView) ?? 'all'
  const trialView = (params.view as TrialResultView) ?? 'all'

  const setParam = useCallback(
    (key: string, value?: string | null) => {
      router.replace(`/monitoring-results${updateParam(searchParams, key, value)}`, { scroll: false })
    },
    [router, searchParams],
  )

  const switchTab = (mode: 'formal' | 'trial') => {
    if (mode === 'trial') {
      const next = removeParams(searchParams, ['judgement', 'destination', 'dataStatus', 'riskDomain', 'entityId', 'view'])
      router.replace(`/monitoring-results?${next.replace(/^\?/, '')}&resultType=trial`, { scroll: false })
    } else {
      const next = removeParams(searchParams, ['judgement', 'destination', 'dataStatus', 'riskDomain', 'entityId', 'view'])
      router.replace(`/monitoring-results?${next.replace(/^\?/, '')}&resultType=formal`, { scroll: false })
    }
  }

  const baseFilter = useMemo(() => {
    const f = {
      resultNature: isFormal ? ('正式结果' as const) : ('试算结果' as const),
      scenarioId: params.scenarioId,
      riskDomain: params.riskDomain,
      judgement: params.judgement,
      destination: params.destination,
      dataStatus: params.dataStatus,
      monitorObject: params.monitorObject,
      keyword: params.keyword,
      dateFrom: bounds.from,
      dateTo: bounds.to,
    }
    return f
  }, [isFormal, params.scenarioId, params.riskDomain, params.judgement, params.destination, params.dataStatus, params.monitorObject, params.keyword, bounds.from, bounds.to])

  const allResults = useMemo(() => {
    let list = getResults(baseFilter)
    if (params.trialVersion) {
      list = list.filter(r => r.trialMeta?.ruleId === params.trialVersion)
    }
    // 六类分类：映射到该分类的批准场景集合
    if (category) {
      const cat = RISK_CATEGORIES.find(c => c.label === category)
      const sceneIds = cat?.scenarioIds ?? []
      list = list.filter(r => sceneIds.includes(r.scenarioId))
    }
    if (isFormal) return applyFormalResultView(list, formalView)
    return applyTrialResultView(list, trialView)
  }, [baseFilter, params.trialVersion, isFormal, formalView, trialView, category])

  const sorted = useMemo(() => {
    if (isFormal) return sortFormalResultsForViewing(allResults)
    return sortTrialResultsForViewing(allResults)
  }, [allResults, isFormal])

  const stats = useMemo(() => getResultStats(baseFilter), [baseFilter])

  // 数据更新待复核结果数（与当前常用视图无关）
  const dataUpdateCount = useMemo(() => {
    if (!isFormal) return 0
    return applyFormalResultView(getResults(baseFilter), 'data-update').length
  }, [baseFilter, isFormal])

  const sourceScenario = params.scenarioId ? getScenarioById(params.scenarioId) : undefined

  const emptyMessage = isFormal
    ? '当前范围内未形成需要展示的正式风险监测结果。如有场景受数据问题影响，请先查看场景运行和数据运行监测。'
    : '当前范围内尚未形成试算结果。'

  // 顶部状态提示：只展示一条主要提示
  let banner: { text: string; tone: 'info' | 'warning' | 'purple'; href?: string; linkText?: string } | null = null
  if (sourceScenario && sourceScenario.runStatus === '暂不可监测') {
    banner = {
      text: `${sourceScenario.id}当前暂不可监测，本期正式结果尚未形成。不能据此判断未发现异常。`,
      tone: 'warning',
      href: `/data-operations?scenarioId=${sourceScenario.id}`,
      linkText: '查看数据问题',
    }
  } else if (isFormal && dataUpdateCount > 0) {
    banner = {
      text: `当前有${dataUpdateCount}条正式结果因来源数据修正等待重新计算或业务复核。`,
      tone: 'warning',
      href: '/monitoring-results?resultType=formal&view=data-update',
      linkText: '查看数据更新结果',
    }
  } else if (!isFormal) {
    banner = {
      text: '当前展示待核准口径的试算结果，不生成正式异常行为线索，也不进入驾驶舱正式统计。',
      tone: 'purple',
      href: '/monitoring-results?resultType=trial',
      linkText: '查看试算说明',
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">风险监测结果</h1>
        <p className="text-sm text-gray-500 mt-0.5">查看系统形成的具体监测事实、判断结果和当前去向</p>
      </div>

      {/* 正式/试算页签 */}
      <div className="flex gap-0 border-b">
        <button
          onClick={() => switchTab('formal')}
          className={`px-4 py-2 text-sm font-medium border-b-2 ${isFormal ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}
        >
          正式结果 {isFormal ? `（${stats.total}）` : ''}
        </button>
        <button
          onClick={() => switchTab('trial')}
          className={`px-4 py-2 text-sm font-medium border-b-2 ${!isFormal ? 'border-purple-600 text-purple-600' : 'border-transparent text-gray-500'}`}
        >
          试算结果 {!isFormal ? `（${stats.total}）` : ''}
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

      {/* 顶部状态提示 */}
      {banner && <StatusBanner text={banner.text} tone={banner.tone} href={banner.href} linkText={banner.linkText} />}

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
            × 清除场景筛选
          </button>
        </div>
      )}

      {/* 六类风险识别快捷分类 */}
      <div className="flex items-center gap-1.5 flex-wrap text-xs">
        <button
          onClick={() => setParam('category', null)}
          className={`rounded-full px-3 py-1 border ${!category ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
        >
          全部结果
        </button>
        {RISK_CATEGORIES.map(c => (
          <button
            key={c.key}
            onClick={() => setParam('category', c.label)}
            className={`rounded-full px-3 py-1 border ${category === c.label ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* 常用业务视图 */}
      <div className="flex items-center gap-1.5 flex-wrap text-xs">
        {isFormal
          ? FORMAL_VIEWS.map(v => (
              <button
                key={v.value}
                onClick={() => setParam('view', v.value)}
                className={`rounded-full px-3 py-1 border ${formalView === v.value ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
              >
                {v.label}
              </button>
            ))
          : TRIAL_VIEWS.map(v => (
              <button
                key={v.value}
                onClick={() => setParam('view', v.value)}
                className={`rounded-full px-3 py-1 border ${trialView === v.value ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
              >
                {v.label}
              </button>
            ))}
      </div>

      <div className="bg-white rounded-lg border p-3 space-y-3">
        {/* 筛选条件 */}
        <div className="flex items-center gap-2 text-xs flex-wrap">
          <label className="text-gray-500">时间范围</label>
          <select
            className="border rounded px-2 py-1"
            value={timeRange}
            onChange={e => setParam('timeRange', e.target.value)}
          >
            {TIME_RANGES.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          {isFormal && (
            <>
              <label className="text-gray-500">风险域</label>
              <select
                className="border rounded px-2 py-1"
                value={params.riskDomain ?? ''}
                onChange={e => setParam('riskDomain', e.target.value || null)}
              >
                <option value="">全部</option>
                {RISK_DOMAINS.filter(d => d !== '其他').map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </>
          )}
          <label className="text-gray-500">风险场景</label>
          <select
            className="border rounded px-2 py-1"
            value={params.scenarioId ?? ''}
            onChange={e => setParam('scenarioId', e.target.value || null)}
          >
            <option value="">全部</option>
            {Array.from(new Set(getResults({ resultNature: isFormal ? '正式结果' : '试算结果' }).map(r => r.scenarioId))).sort().map(id => (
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
            {(isFormal ? RESULT_JUDGEMENTS.filter(j => j !== '试算命中') : ['试算命中']).map(j => (
              <option key={j} value={j}>{j}</option>
            ))}
          </select>
          <label className="text-gray-500">关键词</label>
          <input
            className="border rounded px-2 py-1 text-xs w-40"
            placeholder="结果编号、主体或事实"
            defaultValue={params.keyword ?? ''}
            onKeyDown={e => {
              if (e.key === 'Enter') setParam('keyword', (e.target as HTMLInputElement).value || null)
            }}
          />
        </div>

        {/* 已选条件标签 */}
        {activeFilterTags(params).length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            <span className="text-gray-500">已选：</span>
            {activeFilterTags(params).map(t => (
              <span key={t.key} className="inline-flex items-center gap-1 bg-blue-50 border border-blue-200 text-blue-800 rounded px-2 py-0.5">
                {t.label}
                <button onClick={() => setParam(t.key, null)} className="hover:text-blue-500">×</button>
              </span>
            ))}
            <button
              onClick={() => router.replace('/monitoring-results' + (isFormal ? '?resultType=formal' : '?resultType=trial'), { scroll: false })}
              className="text-blue-600 hover:underline"
            >
              清除全部
            </button>
          </div>
        )}
      </div>

      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>形成时间</TableHead>
              <TableHead className="w-[240px]">监测结果</TableHead>
              <TableHead>监测对象</TableHead>
              <TableHead>风险场景</TableHead>
              <TableHead>判断与去向</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-sm text-gray-500 py-8">
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
            {sorted.map(r => (
              <TableRow key={r.id} className="align-top">
                <TableCell className="text-xs whitespace-nowrap">{r.formationTime.slice(5, 16).replace('T', ' ')}</TableCell>
                <TableCell>
                  <span className="font-mono text-[10px] text-gray-400">{r.id}</span>
                  <p className="text-xs text-gray-700 mt-0.5 line-clamp-2">{r.factSummary}</p>
                </TableCell>
                <TableCell className="text-xs">
                  {r.entityId ? (
                    <Link href={`/market-entities/${r.entityId}?from=monitoring-results`} className="text-blue-700 hover:underline">
                      {r.monitorObject}
                    </Link>
                  ) : (
                    r.monitorObject
                  )}
                </TableCell>
                <TableCell className="text-xs">
                  <Link href={`/scenarios/${r.scenarioId}`} className="text-blue-700 hover:underline block">{r.scenarioId}</Link>
                  <span className="text-[10px] text-gray-400 line-clamp-1">{r.scenarioName}</span>
                </TableCell>
                <TableCell className="text-xs">
                  <div>
                    <Badge className={`text-[10px] ${judgementColors[r.judgement] ?? 'bg-gray-100 text-gray-600'}`}>{r.judgement}</Badge>
                  </div>
                  <div className="mt-0.5">
                    {r.associatedClueId ? (
                      <Link href={`/clues/${r.associatedClueId}?from=monitoring-results`} className={`text-[10px] px-2 py-0.5 rounded ${destinationColors[r.destination] ?? 'text-gray-400'}`}>
                        {r.destination}
                      </Link>
                    ) : (
                      <span className={`text-[10px] px-2 py-0.5 rounded ${destinationColors[r.destination] ?? 'text-gray-400'}`}>
                        {r.destination}
                      </span>
                    )}
                  </div>
                  {r.dataStatus !== '数据完整' && (
                    <div className="text-[10px] text-orange-600 mt-0.5">数据更新待复核</div>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Link href={detailHrefWithContext('/monitoring-results', r.id, 'monitoring-results', searchParams)} className="text-xs text-blue-600 hover:underline whitespace-nowrap">
                    查看详情 →
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="text-xs text-gray-400 px-4 py-2">
          共 {sorted.length} 项。判断与去向中的“已生成异常行为线索”表示当前已进入线索办理，不等于已认定异常行为；列表仅用于查看，办理在结果详情完成。
        </p>
      </div>
    </div>
  )
}

function activeFilterTags(params: ListParams) {
  return [
    ...(params.scenarioId ? [{ key: 'scenarioId', label: `场景：${params.scenarioId}` }] : []),
    ...(params.riskDomain ? [{ key: 'riskDomain', label: `风险域：${params.riskDomain}` }] : []),
    ...(params.judgement ? [{ key: 'judgement', label: `判断：${params.judgement}` }] : []),
    ...(params.destination ? [{ key: 'destination', label: `去向：${params.destination}` }] : []),
    ...(params.category ? [{ key: 'category', label: `业务分类：${params.category}` }] : []),
    ...(params.keyword ? [{ key: 'keyword', label: `关键词：${params.keyword}` }] : []),
  ]
}
