'use client'

import { useCallback, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { parseListParams, updateParam, detailHrefWithContext, type ListParams } from '@/lib/search-params'
import {
  CLUE_STAGES,
  CLUE_SOURCES,
  MONITORING_LEVELS,
  DEADLINE_STATUSES,
  RECOGNITION_RESULTS,
} from '@/config/filter-options'
import { getClues, getClueStats, getScenarioById } from '@/mocks/selectors'
import {
  applyActiveClueView,
  applyClosedClueView,
  sortActiveCluesForWorkbench,
  sortClosedCluesByCloseTime,
  getActiveClueViewCounts,
  getClosedClueViewCounts,
  type ActiveClueView,
  type ClosedClueView,
} from '@/mocks/selectors-round2'
import { StatusBanner } from '@/components/common/StatusBanner'

const stageColors: Record<string, string> = {
  待核实: 'bg-blue-100 text-blue-800',
  核实中: 'bg-yellow-100 text-yellow-800',
  待认定: 'bg-orange-100 text-orange-800',
  已认定待处置: 'bg-purple-100 text-purple-800',
  处置中: 'bg-red-100 text-red-800',
  已办结: 'bg-gray-100 text-gray-600',
}
const levelColors: Record<string, string> = {
  严重: 'bg-red-100 text-red-800',
  重复发生: 'bg-orange-100 text-orange-800',
  提示函后再次发生: 'bg-orange-100 text-orange-800',
  一般: 'bg-yellow-100 text-yellow-800',
  首次发现: 'bg-blue-100 text-blue-800',
  待专业影响核查: 'bg-purple-100 text-purple-800',
  无: 'bg-gray-100 text-gray-600',
}

const ACTIVE_VIEWS: { value: ActiveClueView; label: string }[] = [
  { value: 'all', label: '全部在办' },
  { value: 'pending-verify', label: '待核实' },
  { value: 'verifying', label: '核实中' },
  { value: 'pending-recognition', label: '待认定' },
  { value: 'pending-disposal', label: '待处置' },
  { value: 'disposing', label: '处置中' },
  { value: 'nearing', label: '临期' },
  { value: 'overdue', label: '超期' },
]

const CLOSED_VIEWS: { value: ClosedClueView; label: string }[] = [
  { value: 'all', label: '全部已办结' },
  { value: 'recognized', label: '认定异常' },
  { value: 'not-recognized', label: '不认定异常' },
  { value: 'undetermined', label: '暂无法认定' },
  { value: 'disposed', label: '已完成处置' },
]

export function CluesView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useMemo(() => parseListParams(searchParams), [searchParams])
  const tab: 'active' | 'closed' = params.tab === 'closed' ? 'closed' : 'active'
  const isActive = tab === 'active'

  const setParam = useCallback(
    (key: string, value?: string | null) => {
      router.replace(`/clues${updateParam(searchParams, key, value)}`, { scroll: false })
    },
    [router, searchParams],
  )

  const switchTab = (t: 'active' | 'closed') => {
    const next = new URLSearchParams(searchParams)
    next.set('tab', t)
    next.delete('view')
    next.delete('clueStage')
    next.delete('deadlineStatus')
    next.delete('recognition')
    router.replace(`/clues?${next.toString()}`, { scroll: false })
  }

  const activeView = (params.view as ActiveClueView) ?? 'all'
  const closedView = (params.view as ClosedClueView) ?? 'all'

  const baseFilter = useMemo(
    () => ({
      tab,
      scenarioId: params.scenarioId,
      stage: params.clueStage,
      monitoringLevel: params.monitoringLevel,
      assignee: params.owner,
      deadlineStatus: params.deadlineStatus,
      source: params.source,
      recognitionResult: params.recognition,
      keyword: params.keyword,
    }),
    [tab, params.scenarioId, params.clueStage, params.monitoringLevel, params.owner, params.deadlineStatus, params.source, params.recognition, params.keyword],
  )

  const activeCounts = useMemo(() => getActiveClueViewCounts(), [])
  const closedCounts = useMemo(() => getClosedClueViewCounts(), [])

  const viewList = useMemo(() => {
    const base = getClues(baseFilter)
    if (isActive) return applyActiveClueView(base, activeView)
    return applyClosedClueView(base, closedView)
  }, [baseFilter, isActive, activeView, closedView])

  const sorted = useMemo(() => {
    if (isActive) return sortActiveCluesForWorkbench(viewList)
    return sortClosedCluesByCloseTime(viewList)
  }, [viewList, isActive])

  const stats = useMemo(() => getClueStats(baseFilter), [baseFilter])

  let banner: { text: string; tone: 'danger' | 'warning' | 'ok'; href?: string; linkText?: string } | null = null
  if (isActive && stats.overdue > 0) {
    banner = { text: `当前有${stats.overdue}条在办线索已经超期，建议优先查看。`, tone: 'danger', href: '/clues?tab=active&view=overdue', linkText: '查看超期线索' }
  } else if (isActive && getClues({ tab: 'active' }).some(c => c.dataUpdateNotice)) {
    const n = getClues({ tab: 'active' }).filter(c => c.dataUpdateNotice).length
    banner = { text: `${n}条线索因来源数据修正需要重新核实。`, tone: 'warning', href: '/clues?tab=active', linkText: '查看待复核线索' }
  } else if (isActive) {
    banner = { text: '当前在办线索均在办理期限内。', tone: 'ok' }
  }

  const emptyMessage = isActive
    ? '当前无在办异常行为线索。'
    : '当前无已办结线索。'

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">线索工作台</h1>
          <p className="text-sm text-gray-500 mt-0.5">查询异常行为线索并进入事实核实、认定、处置和归档</p>
        </div>
        <Link href="/warning-disposition" className="text-xs text-blue-600 hover:underline shrink-0">
          查看预警处置 →
        </Link>
      </div>

      {/* 在办/已办结页签 */}
      <div className="flex gap-0 border-b">
        <button
          onClick={() => switchTab('active')}
          className={`px-4 py-2 text-sm font-medium border-b-2 ${isActive ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}
        >
          在办线索 {activeCounts.all}
        </button>
        <button
          onClick={() => switchTab('closed')}
          className={`px-4 py-2 text-sm font-medium border-b-2 ${!isActive ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}
        >
          已办结线索 {closedCounts.all}
        </button>
      </div>

      {/* 状态提示 */}
      {banner && <StatusBanner text={banner.text} tone={banner.tone} href={banner.href} linkText={banner.linkText} />}

      {/* 常用业务视图 */}
      <div className="flex items-center gap-1.5 flex-wrap text-xs">
        {isActive
          ? ACTIVE_VIEWS.map(v => (
              <button
                key={v.value}
                onClick={() => setParam('view', v.value)}
                className={`rounded-full px-3 py-1 border ${activeView === v.value ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
              >
                {v.label} {countFor(v.value, activeCounts)}
              </button>
            ))
          : CLOSED_VIEWS.map(v => (
              <button
                key={v.value}
                onClick={() => setParam('view', v.value)}
                className={`rounded-full px-3 py-1 border ${closedView === v.value ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
              >
                {v.label} {countForClosed(v.value, closedCounts)}
              </button>
            ))}
      </div>

      <div className="bg-white rounded-lg border p-3 space-y-3">
        {/* 查询条件 */}
        <div className="flex items-center gap-2 text-xs flex-wrap">
          <label className="text-gray-500">风险场景</label>
          <select
            className="border rounded px-2 py-1"
            value={params.scenarioId ?? ''}
            onChange={e => setParam('scenarioId', e.target.value || null)}
          >
            <option value="">全部</option>
            {Array.from(new Set(getClues({ tab }).map(c => c.scenarioId))).sort().map(id => (
              <option key={id} value={id}>{id} {getScenarioById(id)?.name}</option>
            ))}
          </select>
          <label className="text-gray-500">涉及主体</label>
          <input
            className="border rounded px-2 py-1 text-xs w-32"
            placeholder="主体名称"
            defaultValue={params.keyword ?? ''}
            onKeyDown={e => {
              if (e.key === 'Enter') setParam('keyword', (e.target as HTMLInputElement).value || null)
            }}
          />
          <label className="text-gray-500">办理阶段</label>
          <select
            className="border rounded px-2 py-1"
            value={params.clueStage ?? ''}
            onChange={e => setParam('clueStage', e.target.value || null)}
          >
            <option value="">全部</option>
            {CLUE_STAGES.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <label className="text-gray-500">负责人</label>
          <select
            className="border rounded px-2 py-1"
            value={params.owner ?? ''}
            onChange={e => setParam('owner', e.target.value || null)}
          >
            <option value="">全部</option>
            {Array.from(new Set(getClues({ tab: 'active' }).map(c => c.assignee))).sort().map(a => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
          <label className="text-gray-500">关键词</label>
          <input
            className="border rounded px-2 py-1 text-xs w-36"
            placeholder="线索编号、主体或事实"
            defaultValue={params.keyword ?? ''}
            onKeyDown={e => {
              if (e.key === 'Enter') setParam('keyword', (e.target as HTMLInputElement).value || null)
            }}
          />
          <div className="relative">
            <details className="text-[10px] text-gray-400">
              <summary className="cursor-pointer">更多条件</summary>
              <div className="absolute z-10 mt-1 right-0 w-[420px] bg-white border rounded shadow p-3 grid grid-cols-2 gap-2">
              <div>
                <span className="text-gray-500 block mb-1">监测等级/场景阶段</span>
                <select className="border rounded px-2 py-1 w-full text-xs" value={params.monitoringLevel ?? ''} onChange={e => setParam('monitoringLevel', e.target.value || null)}>
                  <option value="">全部</option>
                  {MONITORING_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div>
                <span className="text-gray-500 block mb-1">办理期限</span>
                <select className="border rounded px-2 py-1 w-full text-xs" value={params.deadlineStatus ?? ''} onChange={e => setParam('deadlineStatus', e.target.value || null)}>
                  <option value="">全部</option>
                  {DEADLINE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <span className="text-gray-500 block mb-1">线索来源</span>
                <select className="border rounded px-2 py-1 w-full text-xs" value={params.source ?? ''} onChange={e => setParam('source', e.target.value || null)}>
                  <option value="">全部</option>
                  {CLUE_SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              {!isActive && (
                <div>
                  <span className="text-gray-500 block mb-1">认定结果</span>
                  <select className="border rounded px-2 py-1 w-full text-xs" value={params.recognition ?? ''} onChange={e => setParam('recognition', e.target.value || null)}>
                    <option value="">全部</option>
                    {RECOGNITION_RESULTS.filter(r => r !== '尚未认定').map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              )}
            </div>
            </details>
          </div>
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
              onClick={() => router.replace(`/clues?tab=${tab}`, { scroll: false })}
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
              <TableHead className="w-[230px]">线索</TableHead>
              <TableHead>涉及主体</TableHead>
              <TableHead>风险场景</TableHead>
              <TableHead>当前状态</TableHead>
              <TableHead>办理期限</TableHead>
              <TableHead>最新进展</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-sm text-gray-500 py-8">
                  {emptyMessage}
                  {isActive && (
                    <Link href="/clues?tab=closed" className="text-blue-600 hover:underline ml-2">查看已办结线索</Link>
                  )}
                </TableCell>
              </TableRow>
            )}
            {sorted.map(c => (
              <TableRow key={c.id} className="align-top">
                <TableCell>
                  <Link href={detailHrefWithContext('/clues', c.id, 'clues', searchParams)} className="text-sm font-medium text-blue-700 hover:underline block">
                    {c.id}
                  </Link>
                  <p className="text-xs text-gray-600 mt-0.5 line-clamp-2">{c.factSummary}</p>
                  <div className="text-[10px] text-gray-400 mt-0.5">来源：{c.source}</div>
                </TableCell>
                <TableCell className="text-xs">
                  {c.entityId ? (
                    <Link href={`/market-entities/${c.entityId}?from=clues`} className="text-gray-700 hover:text-blue-700 hover:underline">
                      {c.entityName}
                    </Link>
                  ) : c.entityName}
                </TableCell>
                <TableCell className="text-xs">
                  <Link href={`/scenarios/${c.scenarioId}`} className="text-blue-700 hover:underline block">{c.scenarioId}</Link>
                  <span className="text-[10px] text-gray-400 line-clamp-1">{c.scenarioName}</span>
                </TableCell>
                <TableCell className="text-xs">
                  <div>
                    <Badge className={`text-[10px] ${levelColors[c.monitoringLevel] ?? 'bg-gray-100 text-gray-600'}`}>{c.monitoringLevel}</Badge>
                  </div>
                  <div className="mt-0.5">
                    <Badge className={`text-[10px] ${stageColors[c.stage] ?? 'bg-gray-100 text-gray-600'}`}>{c.stage}</Badge>
                  </div>
                </TableCell>
                <TableCell className="text-xs">
                  <span className={c.deadlineStatus === '已超期' ? 'text-red-600 font-medium' : c.deadlineStatus === '临期' ? 'text-yellow-600 font-medium' : 'text-gray-600'}>
                    {deadlineText(c)}
                  </span>
                </TableCell>
                <TableCell className="text-xs text-gray-500 max-w-[200px]">
                  {c.dataUpdateNotice ? (
                    <span className="inline-flex items-center gap-1 text-orange-600 font-medium">
                      <span className="text-[10px] bg-orange-100 text-orange-800 rounded px-1.5 py-0.5">数据更新待复核</span>
                    </span>
                  ) : (
                    <span className="line-clamp-2">{c.latestProgress}</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Link href={detailHrefWithContext('/clues', c.id, 'clues', searchParams)} className="text-xs text-blue-600 hover:underline whitespace-nowrap">
                    查看详情 →
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="text-xs text-gray-400 px-4 py-2">
          共 {sorted.length} 项。监测等级/场景阶段与办理阶段、认定结果相互独立；每条最多展示一个重点提示，未认定线索不显示认定性结论。
        </p>
      </div>
    </div>
  )
}

function deadlineText(c: { deadline: string; deadlineStatus: string }): string {
  if (c.deadlineStatus === '已超期') return `已超期（${c.deadline}到期）`
  if (c.deadlineStatus === '临期') return `临期（${c.deadline}到期）`
  return `${c.deadline}到期`
}

function countFor(view: string, counts: ReturnType<typeof getActiveClueViewCounts>): string {
  const v = counts[view as keyof typeof counts]
  return typeof v === 'number' && view !== 'all' ? `（${v}）` : ''
}

function countForClosed(view: string, counts: ReturnType<typeof getClosedClueViewCounts>): string {
  const v = counts[view as keyof typeof counts]
  return typeof v === 'number' && view !== 'all' ? `（${v}）` : ''
}

function activeFilterTags(params: ListParams) {
  return [
    ...(params.scenarioId ? [{ key: 'scenarioId', label: `场景：${params.scenarioId}` }] : []),
    ...(params.clueStage ? [{ key: 'clueStage', label: `阶段：${params.clueStage}` }] : []),
    ...(params.monitoringLevel ? [{ key: 'monitoringLevel', label: `等级：${params.monitoringLevel}` }] : []),
    ...(params.owner ? [{ key: 'owner', label: `负责人：${params.owner}` }] : []),
    ...(params.deadlineStatus ? [{ key: 'deadlineStatus', label: `期限：${params.deadlineStatus}` }] : []),
    ...(params.source ? [{ key: 'source', label: `来源：${params.source}` }] : []),
    ...(params.recognition ? [{ key: 'recognition', label: `认定：${params.recognition}` }] : []),
    ...(params.keyword ? [{ key: 'keyword', label: `关键词：${params.keyword}` }] : []),
  ]
}
