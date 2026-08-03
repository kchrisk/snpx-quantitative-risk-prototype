'use client'

import { useCallback, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { parseListParams, updateParam, type ListParams } from '@/lib/search-params'
import {
  ENTITY_TYPES,
  PARTICIPATION_STATUSES,
  TIME_RANGES,
  type TimeRange,
} from '@/config/filter-options'
import {
  getEntityRows,
  sortFocusEntities,
  sortAllEntitiesByName,
  getEntityMonitorSummary,
} from '@/mocks/selectors-round2'
import { getScenarioById, getEntitiesByFilter } from '@/mocks/selectors'
import { StatusBanner } from '@/components/common/StatusBanner'

const FOCUS_VIEWS: { value: string; label: string }[] = [
  { value: 'all', label: '全部重点主体' },
  { value: 'active-clues', label: '存在在办线索' },
  { value: 'multi-scenario', label: '多场景涉及' },
  { value: 'formal-warning', label: '正式预警' },
  { value: 'deadline', label: '临期超期' },
  { value: 'reverify', label: '数据更新待复核' },
]

const ALL_VIEWS: { value: string; label: string }[] = [
  { value: 'all', label: '全部主体' },
  { value: 'recent-activity', label: '近期有市场活动' },
  { value: 'recent-results', label: '近期有正式结果' },
  { value: 'active-clues', label: '当前有在办线索' },
  { value: 'no-matters', label: '暂无相关事项' },
]

export function MarketEntitiesView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useMemo(() => parseListParams(searchParams), [searchParams])

  const tab: 'focus' | 'all' = params.tab === 'all' ? 'all' : 'focus'
  const timeRange: TimeRange = params.timeRange === '近30天' ? '近30天' : '近7天'

  const setParam = useCallback(
    (key: string, value?: string | null) => {
      router.replace(`/market-entities${updateParam(searchParams, key, value)}`, { scroll: false })
    },
    [router, searchParams],
  )

  const switchTab = (t: 'focus' | 'all') => {
    const next = new URLSearchParams(searchParams)
    next.set('tab', t)
    next.delete('view')
    router.replace(`/market-entities?${next.toString()}`, { scroll: false })
  }

  const view = (params.view ?? 'all') as string

  const rows = useMemo(() => {
    const base = getEntityRows(tab, view, {
      range: timeRange,
      keyword: params.keyword,
      entityType: params.entityType,
      marketStatus: params.participationStatus,
      scenarioId: params.scenarioId,
    })
    return tab === 'focus' ? sortFocusEntities(base) : sortAllEntitiesByName(base)
  }, [tab, view, timeRange, params.keyword, params.entityType, params.participationStatus, params.scenarioId])

  const summary = useMemo(() => getEntityMonitorSummary(timeRange), [timeRange])

  let banner: { text: string; tone: 'danger' | 'warning' | 'info'; href?: string; linkText?: string } | null = null
  if (tab === 'focus') {
    const withOverdue = rows.filter(r => r.activeOverdueClueCount > 0)
    const withSevere = rows.filter(r => r.hasFormalWarning && r.activeClueStages.some(s => s !== '已办结'))
    if (withOverdue.length > 0) {
      banner = { text: `当前有${withOverdue.length}家主体涉及已超期异常行为线索。`, tone: 'danger', href: '/market-entities?tab=focus&view=deadline', linkText: '查看相关主体' }
    } else if (withSevere.length > 0) {
      banner = { text: `当前有${withSevere.length}家主体涉及正式严重预警线索，事项仍处于事实核实阶段。`, tone: 'warning', href: '/market-entities?tab=focus&view=formal-warning', linkText: '查看相关主体' }
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">重点主体监测</h1>
        <p className="text-sm text-gray-500 mt-0.5">从主体角度查看近期监测结果、异常行为线索和多场景涉及情况</p>
      </div>

      {/* 主页签 */}
      <div className="flex gap-0 border-b">
        <button
          onClick={() => switchTab('focus')}
          className={`px-4 py-2 text-sm font-medium border-b-2 ${tab === 'focus' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}
        >
          重点关注主体 {summary.focusCount}
        </button>
        <button
          onClick={() => switchTab('all')}
          className={`px-4 py-2 text-sm font-medium border-b-2 ${tab === 'all' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}
        >
          全部市场主体 {summary.total}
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

      {/* 顶部主体监测概况：一行简洁概况 */}
      <div className="bg-white rounded-lg border p-4 text-sm text-gray-700">
        市场主体总数：<span className="font-bold">{summary.total}家</span>
        ｜近期形成正式结果：<span className="font-bold">{summary.withFormalResults}家</span>
        ｜存在在办线索：<span className="font-bold text-orange-700">{summary.withActiveClues}家</span>
        ｜涉及多个场景：<span className="font-bold">{summary.withMultiScenarios}家</span>
        ｜存在临期或超期事项：<span className="font-bold">{summary.withDeadlineMatters}家</span>
        <p className="text-[10px] text-gray-400 mt-1">
          以上数量反映主体近期涉及监测和办理的情况，不代表主体风险评级或异常行为认定。“重点关注主体”是查询视图，不是新的主体类型。
        </p>
      </div>

      {/* 状态提示 */}
      {banner && <StatusBanner text={banner.text} tone={banner.tone} href={banner.href} linkText={banner.linkText} />}

      {/* 常用业务视图 */}
      <div className="flex items-center gap-1.5 flex-wrap text-xs">
        {tab === 'focus'
          ? FOCUS_VIEWS.map(v => (
              <button
                key={v.value}
                onClick={() => setParam('view', v.value)}
                className={`rounded-full px-3 py-1 border ${view === v.value ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
              >
                {v.label}
              </button>
            ))
          : ALL_VIEWS.map(v => (
              <button
                key={v.value}
                onClick={() => setParam('view', v.value)}
                className={`rounded-full px-3 py-1 border ${view === v.value ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
              >
                {v.label}
              </button>
            ))}
      </div>

      <div className="bg-white rounded-lg border p-3 space-y-3">
        {/* 查询条件 */}
        <div className="flex items-center gap-2 text-xs flex-wrap">
          <label className="text-gray-500">主体类型</label>
          <select
            className="border rounded px-2 py-1"
            value={params.entityType ?? ''}
            onChange={e => setParam('entityType', e.target.value || null)}
          >
            <option value="">全部</option>
            {ENTITY_TYPES.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <label className="text-gray-500">市场参与状态</label>
          <select
            className="border rounded px-2 py-1"
            value={params.participationStatus ?? ''}
            onChange={e => setParam('participationStatus', e.target.value || null)}
          >
            <option value="">全部</option>
            {PARTICIPATION_STATUSES.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <label className="text-gray-500">风险场景</label>
          <select
            className="border rounded px-2 py-1"
            value={params.scenarioId ?? ''}
            onChange={e => setParam('scenarioId', e.target.value || null)}
          >
            <option value="">全部</option>
            {scenarioOptions(timeRange).map(id => (
              <option key={id} value={id}>{id} {getScenarioById(id)?.name}</option>
            ))}
          </select>
          <label className="text-gray-500">关键词</label>
          <input
            className="border rounded px-2 py-1 text-xs w-48"
            placeholder="主体名称、信用代码或注册编号"
            defaultValue={params.keyword ?? ''}
            onKeyDown={e => {
              if (e.key === 'Enter') setParam('keyword', (e.target as HTMLInputElement).value || null)
            }}
          />
          <button
            className="border rounded px-2 py-1 hover:bg-gray-100"
            onClick={() => {
              const input = document.querySelector<HTMLInputElement>('input[placeholder="主体名称、信用代码或注册编号"]')
              setParam('keyword', input?.value || null)
            }}
          >
            查询
          </button>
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
            <button onClick={() => router.replace(`/market-entities?tab=${tab}`, { scroll: false })} className="text-blue-600 hover:underline">
              清除全部
            </button>
          </div>
        )}
      </div>

      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[200px]">市场主体</TableHead>
              <TableHead>近期市场活动</TableHead>
              <TableHead>风险监测结果</TableHead>
              <TableHead>异常行为线索</TableHead>
              <TableHead>场景涉及</TableHead>
              <TableHead className="max-w-[180px]">当前关注事项</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-sm text-gray-500 py-8">
                  {tab === 'focus'
                    ? '当前统计范围内暂无需要优先查看的市场主体。'
                    : '当前条件下未找到相关市场主体。'}
                  {tab === 'focus' && (
                    <button onClick={() => switchTab('all')} className="text-blue-600 hover:underline ml-2">查看全部市场主体</button>
                  )}
                </TableCell>
              </TableRow>
            )}
            {rows.map(e => (
              <TableRow key={e.id} className="align-top">
                <TableCell>
                  <Link href={entityDetailHref(e.id, tab, searchParams)} className="text-sm font-medium text-blue-700 hover:underline block">
                    {e.name}
                  </Link>
                  <div className="text-[10px] text-gray-400 mt-0.5">
                    {e.type}
                    <Badge className={`ml-1 text-[9px] ${e.marketStatus === '正常参与' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                      {e.marketStatus}
                    </Badge>
                  </div>
                </TableCell>
                <TableCell className="text-xs text-gray-600 max-w-[150px]">
                  <div className="line-clamp-2">{e.activityText}</div>
                </TableCell>
                <TableCell className="text-xs">
                  {e.recentResultCount > 0 ? (
                    <Link href={`/monitoring-results?entityId=${e.id}&resultType=formal&timeRange=${timeRange}`} className="text-blue-700 hover:underline block">
                      正式结果{e.recentResultCount}条
                    </Link>
                  ) : (
                    <span className="text-gray-300">当前范围内暂无正式结果</span>
                  )}
                  {e.reachConditionCount > 0 && (
                    <div className="text-[10px] text-orange-600 mt-0.5">其中{e.reachConditionCount}条达到线索条件</div>
                  )}
                </TableCell>
                <TableCell className="text-xs">
                  {e.activeClueCount > 0 ? (
                    <>
                      <Link href={`/clues?entityId=${e.id}&tab=active`} className={`${e.activeOverdueClueCount > 0 ? 'text-red-600' : 'text-orange-600'} hover:underline block`}>
                        在办{e.activeClueCount}条
                      </Link>
                      <div className="text-[10px] text-gray-400 mt-0.5">{e.activeClueStages.join('、')}</div>
                      {e.activeOverdueClueCount > 0 && <div className="text-[10px] text-red-500">含{e.activeOverdueClueCount}条已超期</div>}
                    </>
                  ) : (
                    <span className="text-gray-300">当前无在办线索</span>
                  )}
                </TableCell>
                <TableCell className="text-xs">
                  {e.involvedScenarioCount > 0 ? (
                    <span className="text-gray-700">{e.involvedScenarioCount}个场景</span>
                  ) : (
                    <span className="text-gray-300">—</span>
                  )}
                </TableCell>
                <TableCell className="text-xs text-gray-600 max-w-[180px]">
                  <span className="line-clamp-2">{e.focusReason}</span>
                </TableCell>
                <TableCell className="text-right">
                  <Link href={entityDetailHref(e.id, tab, searchParams)} className="text-xs text-blue-600 hover:underline whitespace-nowrap">
                    查看主体详情 →
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="text-xs text-gray-400 px-4 py-2">
          共 {rows.length} 项。主体列表不显示风险评分或高、中、低风险等级；「重点主体」仅表示业务上需要优先查看。
        </p>
      </div>
    </div>
  )
}

/** 主体详情链接：携带来源与列表上下文；来源列表页签通过 backTab 保留，详情页签固定为 overview */
function entityDetailHref(id: string, listTab: 'focus' | 'all', searchParams: URLSearchParams): string {
  const next = new URLSearchParams(searchParams)
  next.set('from', 'market-entities')
  next.set('backTab', listTab)
  next.set('tab', 'overview')
  const s = next.toString()
  return `/market-entities/${id}${s ? `?${s}` : ''}`
}

function scenarioOptions(timeRange: TimeRange): string[] {
  const ids = new Set<string>()
  for (const e of getEntitiesByFilter({ timeRange })) {
    for (const sid of e.involvedScenarioIds) ids.add(sid)
  }
  return Array.from(ids).sort()
}

function activeFilterTags(params: ListParams) {
  return [
    ...(params.entityType ? [{ key: 'entityType', label: `类型：${params.entityType}` }] : []),
    ...(params.participationStatus ? [{ key: 'participationStatus', label: `状态：${params.participationStatus}` }] : []),
    ...(params.scenarioId ? [{ key: 'scenarioId', label: `场景：${params.scenarioId}` }] : []),
    ...(params.view ? [{ key: 'view', label: `视图：${params.view}` }] : []),
    ...(params.keyword ? [{ key: 'keyword', label: `关键词：${params.keyword}` }] : []),
  ]
}
