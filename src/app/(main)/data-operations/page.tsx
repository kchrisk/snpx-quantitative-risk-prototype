'use client'

import { Suspense, useState, useMemo, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { parseListParams, updateParam } from '@/lib/search-params'
import { getEntityById, getScenarioById, getClueById } from '@/mocks/selectors'
import {
  getCurrentDataIssues,
  getHistoricalDataIssues,
  getDataIssueStats,
  sortDataIssuesByBusinessImpact,
  getIssueAffectedScenarios,
  getIssueAffectedResults,
  getIssueAffectedClues,
  getIssueImpactChain,
  getIssueCompletionChecklist,
} from '@/mocks'
import {
  IMPACT_LEVELS,
  ISSUE_STATUSES,
  DATA_CATEGORIES,
  TIME_RANGES,
} from '@/config/filter-options'
import type { DataIssue, IssueStatus } from '@/domains/types'
import { ChevronRight, Info, Database, FlaskConical, AlertTriangle, CheckCircle2 } from 'lucide-react'

/** 业务可理解的问题类型标签 */
const DATA_ISSUE_TYPE_LABELS: Record<string, string> = {
  '数据缺失': '数据缺失',
  '数据延迟': '数据延迟',
  '数据不完整': '字段不完整',
  '数据冲突': '数据不一致',
  '关系未关联': '关联关系缺失',
  '计算失败': '计算任务未完成',
  '规则运行异常': '计算任务异常',
  '数据修正': '数据已修正',
}
const typeColors: Record<string, string> = {
  数据缺失: 'bg-red-100 text-red-800',
  数据延迟: 'bg-yellow-100 text-yellow-800',
  数据不完整: 'bg-yellow-100 text-yellow-800',
  数据冲突: 'bg-purple-100 text-purple-800',
  关系未关联: 'bg-orange-100 text-orange-800',
  计算失败: 'bg-red-100 text-red-800',
  规则运行异常: 'bg-purple-100 text-purple-800',
  数据修正: 'bg-blue-100 text-blue-800',
}
const impactColors: Record<string, string> = {
  暂不可监测: 'bg-red-100 text-red-800',
  部分受影响: 'bg-yellow-100 text-yellow-800',
  '不影响正式判断': 'bg-green-100 text-green-800',
  待确认影响: 'bg-orange-100 text-orange-800',
}
const statusColors: Record<string, string> = {
  待确认: 'bg-blue-100 text-blue-800',
  处理中: 'bg-yellow-100 text-yellow-800',
  数据已恢复: 'bg-orange-100 text-orange-800',
  重新计算中: 'bg-purple-100 text-purple-800',
  待业务复核: 'bg-purple-100 text-purple-800',
  已完成: 'bg-green-100 text-green-800',
  待处理: 'bg-blue-100 text-blue-800',
  待确认影响: 'bg-orange-100 text-orange-800',
  已恢复待重算: 'bg-orange-100 text-orange-800',
  重算中: 'bg-purple-100 text-purple-800',
}

/** 演示操作状态机：刷新后恢复确定性初始状态，不修改原始 fixture */
const nextDemoStep = (status: IssueStatus): { nextStatus: IssueStatus; label: string } | null => {
  switch (status) {
    case '待处理':
      return { nextStatus: '处理中', label: '开始处理' }
    case '处理中':
      return { nextStatus: '已恢复待重算', label: '更新处理进展（数据已恢复）' }
    case '已恢复待重算':
      return { nextStatus: '重算中', label: '启动重新计算' }
    case '重算中':
      return { nextStatus: '待业务复核', label: '重算完成，提交业务复核' }
    case '待业务复核':
      return { nextStatus: '已完成', label: '确认影响处理完成' }
    default:
      return null
  }
}

function DataOperationsView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useMemo(() => parseListParams(searchParams), [searchParams])

  const tab: 'current' | 'history' = params.tab === 'history' ? 'history' : 'current'

  const setParam = useCallback(
    (key: string, value?: string | null) => {
      router.replace(`/data-operations${updateParam(searchParams, key, value)}`, { scroll: false })
    },
    [router, searchParams],
  )

  const issueQuery = useMemo(
    () => ({
      tab,
      type: params.issueType,
      impactLevel: params.impactLevel,
      status: params.processingStatus,
      affectedScenarioId: params.scenarioId,
      affectsClue: params.affectsClue,
      owner: params.owner,
      dataCategory: params.dataCategory,
      keyword: params.keyword,
      timeRange: params.timeRange,
    }),
    [tab, params],
  )

  // 来源上下文
  const entity = params.entityId ? getEntityById(params.entityId) : undefined
  const sourceScenario = params.scenarioId ? getScenarioById(params.scenarioId) : undefined

  // 问题详情定位：优先 issueId，其次 resultId/clueId（自动定位影响该对象的问题）
  const resolvedIssueId = useMemo(() => {
    if (params.issueId && getCurrentDataIssues({ tab }).some(d => d.id === params.issueId)) {
      return params.issueId
    }
    if (params.resultId) {
      const hit = getCurrentDataIssues({ tab }).find(d => d.affectedResultIds.includes(params.resultId!))
      if (hit) return hit.id
    }
    if (params.clueId) {
      const hit = getCurrentDataIssues({ tab }).find(d => d.affectedClueIds.includes(params.clueId!))
      if (hit) return hit.id
    }
    return null
  }, [params, tab])

  // 演示进度覆盖（刷新后恢复）
  const [demoState, setDemoState] = useState<Record<string, IssueStatus>>({})

  const currentIssues = useMemo(() => {
    const list = getCurrentDataIssues(issueQuery)
    return sortDataIssuesByBusinessImpact(list)
  }, [issueQuery])

  const historyIssues = useMemo(() => getHistoricalDataIssues(issueQuery), [issueQuery])

  const stats = useMemo(() => getDataIssueStats(issueQuery), [issueQuery])

  const issues = tab === 'current' ? currentIssues : historyIssues

  const effectiveStatus = (issue: DataIssue): IssueStatus => demoState[issue.id] ?? issue.status

  const selectedIssue =
    (resolvedIssueId
      ? issues.find(d => d.id === resolvedIssueId)
      : undefined) ??
    (tab === 'current' ? currentIssues[0] : undefined)

  const handleDemo = (issueId: string) => {
    const issue = issues.find(d => d.id === issueId)
    if (!issue) return
    const status = effectiveStatus(issue)
    const next = nextDemoStep(status)
    if (next) {
      setDemoState(prev => ({ ...prev, [issueId]: next.nextStatus }))
    }
  }

  const resetDemo = () => setDemoState({})

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">数据运行监测</h1>
          <p className="text-sm text-gray-500 mt-0.5">查看影响风险监测的数据问题、受影响场景及重算复核进展</p>
        </div>
        <button
          onClick={resetDemo}
          className="text-xs text-gray-500 border rounded px-2 py-1 hover:bg-gray-100"
          title="刷新页面同样会恢复确定性初始状态"
        >
          重置演示状态
        </button>
      </div>

      {/* 来源上下文 */}
      {entity && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 text-sm text-blue-800 flex items-center gap-2">
          <span>从市场主体进入：正在查看与</span>
          <Link href={`/market-entities/${entity.id}?tab=overview`} className="font-medium underline mx-1">{entity.name}</Link>
          <span>有关的数据问题。</span>
          <Link href={`/market-entities/${entity.id}?tab=overview`} className="ml-auto text-xs text-blue-600 hover:underline">返回主体详情</Link>
        </div>
      )}
      {sourceScenario && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 text-sm text-blue-800 flex items-center gap-2">
          <span>当前查看</span>
          <Link href={`/scenarios/${sourceScenario.id}`} className="font-medium underline">{sourceScenario.name}</Link>
          <span>暂不可监测的原因。</span>
          <Link href={`/scenarios/${sourceScenario.id}`} className="ml-auto text-xs text-blue-600 hover:underline">返回场景详情</Link>
        </div>
      )}

      {/* 当前数据运行状态 */}
      {tab === 'current' && (
        <div className={`rounded-lg px-4 py-3 text-sm ${stats.unmonitorableScenarioCount > 0 ? 'bg-red-50 border border-red-200 text-red-800' : stats.currentTotal > 0 ? 'bg-yellow-50 border border-yellow-200 text-yellow-800' : 'bg-green-50 border border-green-200 text-green-800'}`}>
          <div className="flex items-center gap-2">
            {stats.unmonitorableScenarioCount > 0 ? <AlertTriangle className="h-4 w-4" /> : stats.currentTotal > 0 ? <Info className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            <span>
              {stats.unmonitorableScenarioCount > 0
                ? `当前有 ${stats.unmonitorableScenarioCount} 个场景暂不可监测，${stats.pendingRecalcResultCount} 条结果待重新计算，${stats.pendingReverifyClueCount} 条线索待业务复核。`
                : stats.currentTotal > 0
                  ? `当前有 ${stats.currentTotal} 项数据问题，影响 ${stats.partialScenarioCount} 个场景的部分比较分析；正式规则判断仍可完成。`
                  : '当前风险监测所需数据均正常，暂无影响正式监测的数据问题。'}
            </span>
          </div>
        </div>
      )}

      {/* 4 个核心数字 */}
      {tab === 'current' && (
        <div className="grid grid-cols-4 gap-3">
          <button onClick={() => setParam('tab', 'current')} className="bg-white rounded-lg border p-3 text-left hover:border-blue-300 transition-colors">
            <div className="text-2xl font-bold text-gray-900">{stats.currentTotal}项</div>
            <div className="text-xs text-gray-500">当前数据问题</div>
            <div className="text-[10px] text-gray-400 mt-0.5">
              处理中{stats.currentTotal - (stats.pendingRecalcResultCount > 0 ? 1 : 0)}｜待确认{stats.pendingRecalcResultCount > 0 ? 1 : 0}
            </div>
          </button>
          <button onClick={() => setParam('view', 'scenarios')} className="bg-white rounded-lg border p-3 text-left hover:border-blue-300 transition-colors">
            <div className="text-2xl font-bold text-gray-900">{stats.partialScenarioCount + stats.unmonitorableScenarioCount}个</div>
            <div className="text-xs text-gray-500">受影响场景</div>
            <div className="text-[10px] text-gray-400 mt-0.5">
              部分受影响{stats.partialScenarioCount}｜暂不可监测{stats.unmonitorableScenarioCount}
            </div>
          </button>
          <button onClick={() => setParam('view', 'recalc')} className="bg-white rounded-lg border p-3 text-left hover:border-blue-300 transition-colors">
            <div className="text-2xl font-bold text-gray-900">{stats.pendingRecalcResultCount}条结果</div>
            <div className="text-xs text-gray-500">待重新计算</div>
            <div className="text-[10px] text-gray-400 mt-0.5">
              涉及{currentIssues.filter(i => i.affectedResultIds.length > 0).length}个场景
            </div>
          </button>
          <button onClick={() => setParam('view', 'recalc')} className="bg-white rounded-lg border p-3 text-left hover:border-blue-300 transition-colors">
            <div className="text-2xl font-bold text-gray-900">{stats.pendingReverifyClueCount}条线索</div>
            <div className="text-xs text-gray-500">待业务复核</div>
            <div className="text-[10px] text-gray-400 mt-0.5">
              数据修正后重新核实
            </div>
          </button>
        </div>
      )}
      {tab === 'history' && (
        <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-2.5 text-sm text-green-800">
          历史问题为已完成全流程（数据恢复 → 影响范围确认 → 结果重算 → 线索检查或重新核实 → 业务复核）的问题。共 {historyIssues.length} 项已完成问题。
        </div>
      )}

      {/* 页签：数据问题 | 受影响场景 | 重算与复核 */}
      <div className="flex gap-0 border-b">
        {[
          { slug: 'current', label: '数据问题' },
          { slug: 'scenarios', label: '受影响场景' },
          { slug: 'recalc', label: '重算与复核' },
        ].map(t => (
          <button
            key={t.slug}
            onClick={() => {
              if (t.slug === 'current') setParam('tab', 'current')
              else setParam('view', t.slug)
            }}
            className={`px-4 py-2 text-sm border-b-2 ${(t.slug === 'current' ? tab === 'current' : params.view === t.slug) ? 'border-blue-600 text-blue-600 font-medium' : 'border-transparent text-gray-500'}`}
          >
            {t.label}
          </button>
        ))}
        <button
          onClick={() => setParam('tab', 'history')}
          className={`px-4 py-2 text-sm border-b-2 ml-auto ${tab === 'history' ? 'border-blue-600 text-blue-600 font-medium' : 'border-transparent text-gray-500'}`}
        >
          已完成
        </button>
      </div>

      {/* 数据问题视图的筛选 */}
      <Card>
        <CardContent className="py-2">
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <span>时间范围</span>
            <select className="border rounded px-1 py-0.5" value={params.timeRange ?? ''} onChange={e => setParam('timeRange', e.target.value || null)}>
              <option value="">全部</option>
              {TIME_RANGES.map(r => <option key={r} value={r}>近{r === '近7天' ? '7天' : '30天'}</option>)}
            </select>
            <span>数据类别</span>
            <select className="border rounded px-1 py-0.5" value={params.dataCategory ?? ''} onChange={e => setParam('dataCategory', e.target.value || null)}>
              <option value="">全部</option>
              {DATA_CATEGORIES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <span>问题状态</span>
            <select className="border rounded px-1 py-0.5" value={params.processingStatus ?? ''} onChange={e => setParam('processingStatus', e.target.value || null)}>
              <option value="">全部</option>
              {ISSUE_STATUSES.filter(s => (tab === 'history' ? s === '已完成' : s !== '已完成')).map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <span>影响程度</span>
            <select className="border rounded px-1 py-0.5" value={params.impactLevel ?? ''} onChange={e => setParam('impactLevel', e.target.value || null)}>
              <option value="">全部</option>
              {IMPACT_LEVELS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <span className="ml-auto">搜索</span>
            <input
              className="border rounded px-1 py-0.5 text-xs w-48"
              placeholder="问题编号、场景、主体名称"
              defaultValue={params.keyword ?? ''}
              onKeyDown={e => { if (e.key === 'Enter') setParam('keyword', (e.target as HTMLInputElement).value || null) }}
            />
            {(params.keyword || params.issueType || params.impactLevel || params.processingStatus || params.dataCategory) && (
              <button
                onClick={() => {
                  const q = new URLSearchParams(searchParams)
                  const keys = ['issueType', 'impactLevel', 'processingStatus', 'scenarioId', 'affectsClue', 'dataCategory', 'owner', 'keyword', 'timeRange']
                  for (const k of keys) q.delete(k)
                  const s = q.toString()
                  router.replace(`/data-operations${s ? `?${s}` : ''}`, { scroll: false })
                }}
                className="text-blue-600 hover:underline"
              >
                清除筛选
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 当前重点数据问题 */}
      {tab === 'current' && currentIssues.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-700">当前重点数据问题</h3>
          {currentIssues.slice(0, 5).map(issue => {
            const status = effectiveStatus(issue)
            return (
              <Card key={issue.id} className="cursor-pointer hover:border-blue-300 transition-colors" onClick={() => setParam('issueId', issue.id)}>
                <CardContent className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-gray-900">{issue.id}</span>
                        <span className="text-sm text-gray-700">{issue.summary}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-xs text-gray-500 flex-wrap">
                        <Badge className={`text-[10px] ${typeColors[issue.type] ?? 'bg-gray-100 text-gray-600'}`}>{DATA_ISSUE_TYPE_LABELS[issue.type] ?? issue.type}</Badge>
                        <span>｜影响：{issue.affectedScenarioIds.length}个场景</span>
                        {issue.affectedResultIds.length > 0 && <span>｜{issue.affectedResultIds.length}条结果</span>}
                        {issue.affectedClueIds.length > 0 && <span className="text-red-600">｜{issue.affectedClueIds.length}条线索</span>}
                        <span>｜状态：<Badge className={`text-[10px] ${statusColors[status] ?? 'bg-gray-100 text-gray-600'}`}>{status}</Badge></span>
                        <span className="text-gray-400">｜下一步：{status === '待处理' || status === '待确认影响' ? '确认影响范围' : status === '处理中' ? '数据恢复' : status === '已恢复待重算' ? '重新计算' : status === '重算中' ? '等待重算完成' : status === '待业务复核' ? '业务复核相关线索' : '已处理完成'}</span>
                      </div>
                    </div>
                    <span className="text-xs text-blue-600 hover:underline shrink-0">查看详情</span>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* 问题列表 */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold">{tab === 'current' ? '当前问题' : '历史问题'}</CardTitle>
            <span className="text-xs text-gray-400">默认按业务影响排序（影响在办线索 → 暂不可监测 → 影响已形成结果 → 部分受影响 → 仅影响辅助解释）</span>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>问题编号</TableHead>
                <TableHead>发现时间</TableHead>
                <TableHead>业务问题摘要</TableHead>
                <TableHead>类型</TableHead>
                <TableHead>影响程度</TableHead>
                <TableHead>影响场景</TableHead>
                <TableHead>影响范围</TableHead>
                <TableHead>处理状态</TableHead>
                <TableHead>责任人</TableHead>
                <TableHead>最新进展</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {issues.length === 0 && (
                <TableRow>
                  <TableCell colSpan={11}>
                    <div className="py-6 text-center text-sm text-gray-400">
                      {tab === 'current'
                        ? '当前未发现影响风险监测业务的数据或运行问题。'
                        : '当前条件下未找到已完成的历史数据问题。'}
                    </div>
                  </TableCell>
                </TableRow>
              )}
              {issues.map(issue => {
                const status = effectiveStatus(issue)
                return (
                  <TableRow
                    key={issue.id}
                    className={`cursor-pointer hover:bg-gray-50 ${selectedIssue?.id === issue.id ? 'bg-blue-50' : ''}`}
                    onClick={() => setParam('issueId', issue.id)}
                  >
                    <TableCell className="text-xs font-mono whitespace-nowrap">{issue.id}</TableCell>
                    <TableCell className="text-xs text-gray-500 whitespace-nowrap">{issue.discoveryTime.slice(0, 16).replace('T', ' ')}</TableCell>
                    <TableCell className="max-w-[220px]">
                      <span className="text-sm text-gray-900 line-clamp-2">{issue.summary}</span>
                      <div className="flex gap-1 mt-0.5">
                        <Badge className={`text-[10px] ${typeColors[issue.type]}`}>{issue.type}</Badge>
                        {issue.affectedClueIds.length > 0 && (
                          <Badge className="text-[10px] bg-red-50 text-red-600 border border-red-200">影响线索</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell><Badge className={`text-[10px] ${impactColors[issue.impactLevel]}`}>{issue.impactLevel}</Badge></TableCell>
                    <TableCell className="text-xs text-gray-700 max-w-[140px]">
                      {issue.affectedScenarioIds.map(sid => getScenarioById(sid)?.name ?? sid).join('、')}
                    </TableCell>
                    <TableCell className="text-xs text-gray-500 max-w-[120px]">
                      {issue.affectedTradeActivity ?? issue.dataCategory ?? '—'}
                    </TableCell>
                    <TableCell><Badge className={`text-[10px] ${statusColors[status]}`}>{status}</Badge></TableCell>
                    <TableCell className="text-xs text-gray-500">{issue.assignee}</TableCell>
                    <TableCell className="text-xs text-gray-500 max-w-[160px]">
                      <span className="line-clamp-2">{issue.latestProgress}</span>
                    </TableCell>
                    <TableCell>
                      <button className="text-xs text-blue-600 hover:underline whitespace-nowrap">查看详情</button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* 问题详情 */}
      {selectedIssue && <IssueDetail issue={selectedIssue} demoState={demoState} onDemo={handleDemo} />}
    </div>
  )
}

function IssueDetail({
  issue,
  demoState,
  onDemo,
}: {
  issue: DataIssue
  demoState: Record<string, IssueStatus>
  onDemo: (issueId: string) => void
}) {
  const status = demoState[issue.id] ?? issue.status
  const next = nextDemoStep(status)
  const chain = getIssueImpactChain(issue)
  const scenarios = getIssueAffectedScenarios(issue)
  const results = getIssueAffectedResults(issue)
  const clues = getIssueAffectedClues(issue)
  const checklist = getIssueCompletionChecklist(issue)

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">问题详情：{issue.id}</CardTitle>
          <Badge className="bg-amber-100 text-amber-800 border border-amber-200 text-[10px]">原型演示状态</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* 问题概览 */}
        <section>
          <h4 className="text-xs font-semibold text-gray-500 mb-2 border-b pb-1">问题概览</h4>
          <p className="text-sm font-medium text-gray-900">{issue.summary}</p>
          <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500 flex-wrap">
            <span>类型：<Badge className={`text-[10px] ${typeColors[issue.type]}`}>{issue.type}</Badge></span>
            <span>影响程度：<Badge className={`text-[10px] ${impactColors[issue.impactLevel]}`}>{issue.impactLevel}</Badge></span>
            <span>状态：<Badge className={`text-[10px] ${statusColors[status]}`}>{status}</Badge></span>
            <span>责任人：{issue.assignee}</span>
            <span>发现时间：{issue.discoveryTime.slice(0, 16).replace('T', ' ')}</span>
            {issue.expectedResolutionTime && <span>要求完成：{issue.expectedResolutionTime.slice(0, 16).replace('T', ' ')}</span>}
          </div>
          <p className="text-xs text-gray-600 mt-2 bg-gray-50 rounded px-3 py-2">
            结论：{issue.impactLevel === '暂不可监测' ? `当前问题导致相关场景暂不可监测。` : issue.impactLevel === '部分受影响' ? `当前问题导致部分监测判断不完整，但不影响已确认事实。` : `已发现数据变化，正在分析影响范围。`}
          </p>
        </section>

        {/* 影响分析：影响链 */}
        <section>
          <h4 className="text-xs font-semibold text-gray-500 mb-2 border-b pb-1">影响分析（数据问题 → 数据 → 判断 → 场景 → 结果 → 线索）</h4>
          <div className="flex items-center flex-wrap gap-1 text-xs">
            {chain.map((node, i) => (
              <span key={i} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="h-3 w-3 text-gray-300" />}
                {node.href ? (
                  <Link href={node.href} className="text-blue-600 hover:underline">{node.label}</Link>
                ) : (
                  <span className={node.type === 'issue' ? 'font-medium text-gray-900' : 'text-gray-600'}>{node.label}</span>
                )}
              </span>
            ))}
            {chain.length === 0 && <span className="text-gray-400">当前问题主要影响「尚未形成结果」的判断。</span>}
          </div>
        </section>

        {/* 影响与不影响 */}
        <section className="grid grid-cols-2 gap-4">
          <div className="border border-red-100 bg-red-50 rounded p-3">
            <h4 className="text-xs font-medium text-red-700 mb-1 flex items-center gap-1"><Info className="h-3 w-3" />影响什么</h4>
            <p className="text-xs text-red-700 leading-relaxed">{issue.impactDescription}</p>
          </div>
          <div className="border border-green-100 bg-green-50 rounded p-3">
            <h4 className="text-xs font-medium text-green-700 mb-1 flex items-center gap-1"><Database className="h-3 w-3" />不影响什么</h4>
            <p className="text-xs text-green-700 leading-relaxed">{issue.noImpactDescription}</p>
          </div>
        </section>

        {/* 影响范围 */}
        <section>
          <h4 className="text-xs font-semibold text-gray-500 mb-2 border-b pb-1">影响范围（当前已知范围）</h4>
          <div className="flex gap-4 flex-wrap text-xs text-gray-600">
            <span>时间：{issue.startTime.slice(0, 10)} 起{issue.endTime ? ` 至 ${issue.endTime.slice(0, 10)}` : '（持续中）'}</span>
            <span>｜交易活动：{issue.affectedTradeActivity ?? '—'}</span>
            <span>｜主体：{issue.affectedEntityCount}家</span>
            <span>｜场景：{issue.affectedScenarioIds.length}个</span>
            <span>｜待形成结果：{issue.pendingResultCount ?? 0}条</span>
            <span>｜已形成需重算结果：{issue.affectedResultIds.length}条</span>
            <span className={issue.affectedClueIds.length > 0 ? 'text-red-600' : ''}>｜在办线索：{issue.affectedClueIds.length}条</span>
          </div>
        </section>

        {/* 受影响场景 */}
        {scenarios.length > 0 && (
          <section>
            <h4 className="text-xs font-semibold text-gray-500 mb-2 border-b pb-1">对风险监测场景的影响</h4>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>场景</TableHead>
                  <TableHead>当前运行情况</TableHead>
                  <TableHead>受影响判断</TableHead>
                  <TableHead>仍可完成判断</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {scenarios.map(s => (
                  <TableRow key={s.scenarioId}>
                    <TableCell className="text-xs">
                      <Link href={`/scenarios/${s.scenarioId}`} className="text-blue-600 hover:underline">{s.scenarioId} {s.scenarioName}</Link>
                    </TableCell>
                    <TableCell><Badge className={`text-[10px] ${impactColors[s.runStatus] ?? 'bg-gray-100 text-gray-600'}`}>{s.runStatus}</Badge></TableCell>
                    <TableCell className="text-xs">{s.affectedJudgement}</TableCell>
                    <TableCell className="text-xs text-gray-500">{s.stillAvailable}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        )}

        {/* 受影响结果 */}
        {results.length > 0 && (
          <section>
            <h4 className="text-xs font-semibold text-gray-500 mb-2 border-b pb-1">对风险监测结果的影响</h4>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>结果编号</TableHead>
                  <TableHead>场景</TableHead>
                  <TableHead>原判断</TableHead>
                  <TableHead>影响类型</TableHead>
                  <TableHead>是否已重算</TableHead>
                  <TableHead>重算后判断</TableHead>
                  <TableHead>是否需要业务复核</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map(r => (
                  <TableRow key={r.resultId}>
                    <TableCell className="text-xs font-mono">
                      <Link href={`/monitoring-results/${r.resultId}`} className="text-blue-600 hover:underline">{r.resultId}</Link>
                    </TableCell>
                    <TableCell className="text-xs">{r.scenarioId}</TableCell>
                    <TableCell className="text-xs">{r.originalJudgement ?? '—'}</TableCell>
                    <TableCell className="text-xs max-w-[180px]">
                      <Badge className="text-[10px] bg-amber-100 text-amber-800">{r.impactType}</Badge>
                      <p className="text-gray-500 mt-0.5">{r.currentImpact}</p>
                    </TableCell>
                    <TableCell className="text-xs">{r.hasRecalculated ? '已重算' : <span className="text-orange-600">待重算</span>}</TableCell>
                    <TableCell className="text-xs">{r.recalculatedJudgement ?? '—'}</TableCell>
                    <TableCell className="text-xs">{r.needsBusinessReview ? <span className="text-orange-600">需要复核</span> : '无需'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        )}

        {/* 受影响线索 */}
        {clues.length > 0 && (
          <section>
            <h4 className="text-xs font-semibold text-gray-500 mb-2 border-b pb-1">对异常行为线索的影响</h4>
            <div className="border border-amber-200 bg-amber-50 rounded p-3 text-xs text-amber-800 space-y-2">
              {clues.map(c => {
                const clue = getClueById(c.clueId)
                return (
                  <div key={c.clueId} className="flex items-start justify-between gap-3">
                    <div>
                      <Link href={`/clues/${c.clueId}`} className="font-mono text-blue-600 hover:underline">{c.clueId}</Link>
                      <span className="ml-2 text-gray-600">办理阶段：{c.stage}</span>
                      <p className="text-gray-700 mt-0.5">受影响事实：{c.affectedFacts}</p>
                      {clue?.dataUpdateNotice && <p className="text-amber-900 mt-0.5">提示：{clue.dataUpdateNotice.text}</p>}
                    </div>
                    <div className="text-right shrink-0">
                      <Badge className="text-[10px] bg-red-50 text-red-700 border border-red-200">{c.processingStatus}</Badge>
                      {c.needsPause && <p className="text-[10px] text-red-600 mt-1">建议暂停当前判断</p>}
                    </div>
                  </div>
                )
              })}
              <p className="text-[10px] text-amber-700 border-t border-amber-200 pt-2">
                数据更新仅生成「需重新核实」待办，系统不会自动关闭线索、撤销认定、修改分类处置或删除历史核实记录。
              </p>
            </div>
          </section>
        )}

        {/* 处理过程 */}
        <section>
          <h4 className="text-xs font-semibold text-gray-500 mb-2 border-b pb-1">处理过程</h4>
          <ol className="space-y-1.5">
            {issue.processingHistory.map((h, i) => (
              <li key={i} className="flex gap-2 text-xs">
                <span className="text-gray-400 whitespace-nowrap">{h.time.slice(0, 16).replace('T', ' ')}</span>
                <span className="text-gray-500 whitespace-nowrap">{h.action}</span>
                <span className="text-gray-600">{h.result}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* 恢复与重新计算 / 业务复核 */}
        <section>
          <h4 className="text-xs font-semibold text-gray-500 mb-2 border-b pb-1">恢复与重新计算</h4>
          <div className="grid grid-cols-5 gap-2 text-center text-[10px]">
            <CheckCell label="数据恢复" done={checklist.dataRestored} />
            <CheckCell label="影响范围确认" done={checklist.impactConfirmed} />
            <CheckCell label="结果重算" done={checklist.recalcDone} />
            <CheckCell label="线索检查或重新核实" done={checklist.cluesChecked} />
            <CheckCell label="业务复核" done={checklist.businessReviewed} />
          </div>
          <p className="text-[10px] text-gray-400 mt-2">
            仅技术接口恢复不能视为完成；只有恢复、重算和业务复核均完成后问题才能进入「已完成」。
          </p>
        </section>

        {/* 重算结果对比（历史已完成问题展示） */}
        {issue.status === '已完成' && results.length > 0 && (
          <section>
            <h4 className="text-xs font-semibold text-gray-500 mb-2 border-b pb-1">重算结果</h4>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>结果编号</TableHead>
                  <TableHead>原判断</TableHead>
                  <TableHead>重算后判断</TableHead>
                  <TableHead>是否变化</TableHead>
                  <TableHead>业务复核</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map(r => (
                  <TableRow key={r.resultId}>
                    <TableCell className="text-xs font-mono">{r.resultId}</TableCell>
                    <TableCell className="text-xs">{r.originalJudgement ?? '—'}</TableCell>
                    <TableCell className="text-xs">{r.recalculatedJudgement ?? '—'}</TableCell>
                    <TableCell className="text-xs">{r.originalJudgement && r.recalculatedJudgement && r.originalJudgement !== r.recalculatedJudgement ? <span className="text-orange-600">已变化</span> : '未变化'}</TableCell>
                    <TableCell className="text-xs">{r.needsBusinessReview ? '已完成' : '无需'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        )}

        {/* 技术信息折叠区 */}
        {issue.technicalInfo && (
          <details className="border rounded text-xs">
            <summary className="px-3 py-2 cursor-pointer text-gray-500 font-medium hover:bg-gray-50">技术信息（来源接口、任务、错误代码等）</summary>
            <div className="px-3 py-2 space-y-1 bg-gray-50">
              {Object.entries(issue.technicalInfo).map(([k, v]) => (
                <div key={k} className="flex gap-2">
                  <span className="text-gray-500 w-28 shrink-0">{k}</span>
                  <span className="text-gray-700">{v}</span>
                </div>
              ))}
            </div>
          </details>
        )}

        {/* 演示操作 */}
        <section className="border-t pt-3">
          <div className="flex items-center gap-2">
            {next && (
              <button
                onClick={() => onDemo(issue.id)}
                className="px-3 py-1.5 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
              >
                {next.label}
              </button>
            )}
            {status === '已完成' && (
              <Badge className="bg-green-100 text-green-800 text-[10px]">该问题已按完整流程办理完成</Badge>
            )}
            <span className="text-[10px] text-gray-400 flex items-center gap-1">
              <FlaskConical className="h-3 w-3" /> 本地原型演示：不修改原始数据，刷新后恢复确定性初始状态
            </span>
          </div>
          <div className="flex gap-3 mt-2 text-xs">
            {issue.affectedScenarioIds.map(sid => (
              <Link key={sid} href={`/scenarios/${sid}`} className="text-blue-600 hover:underline">查看受影响场景</Link>
            ))}
            {issue.affectedResultIds.map(rid => (
              <Link key={rid} href={`/monitoring-results/${rid}`} className="text-blue-600 hover:underline">查看受影响结果</Link>
            ))}
            {issue.affectedClueIds.map(cid => (
              <Link key={cid} href={`/clues/${cid}`} className="text-blue-600 hover:underline">查看受影响线索</Link>
            ))}
            <Link href={`/monitoring-data?issueId=${issue.id}`} className="text-blue-600 hover:underline">查看相关监测数据</Link>
          </div>
        </section>
      </CardContent>
    </Card>
  )
}

function CheckCell({ label, done }: { label: string; done: boolean }) {
  return (
    <div className={`rounded border p-2 ${done ? 'bg-green-50 border-green-200 text-green-700' : 'bg-gray-50 border-gray-200 text-gray-400'}`}>
      <div className="text-sm font-bold">{done ? '✓' : '○'}</div>
      <div className="mt-0.5">{label}</div>
    </div>
  )
}

export default function DataOperationsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-400">正在加载数据运行监测…</div>}>
      <DataOperationsView />
    </Suspense>
  )
}
