'use client'

import { useMemo, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ContextBackLink } from '@/components/common/ContextBackLink'
import { PrimaryNextAction } from '@/components/common/detail/PrimaryNextAction'
import { parseListParams, updateParam, buildListQuery, type ListParams } from '@/lib/search-params'
import { TIME_RANGES, type TimeRange } from '@/config/filter-options'
import type { EntityRelationStatus } from '@/domains/types'
import {
  getEntityById,
  getEntityProfile,
  getEntityScenarioDistribution,
  getResults,
  getClues,
  getEntityAccounts,
  getEntityRelations,
  getEntityMaterials,
  getEntityImportantRecords,
  getEntityDailyBehavior,
  getEntityBehaviorSummary,
  getRelatedEntities,
  getEntityPersistenceFacts,
} from '@/mocks/selectors'
import { getEntityDetailView } from '@/mocks'
import { cn } from '@/lib/utils'

type EntityTab = 'overview' | 'market-behavior' | 'monitoring' | 'clues' | 'relationships' | 'records'

const TABS: { key: EntityTab; label: string }[] = [
  { key: 'overview', label: '主体概览' },
  { key: 'market-behavior', label: '市场行为' },
  { key: 'monitoring', label: '风险监测' },
  { key: 'clues', label: '异常行为线索' },
  { key: 'relationships', label: '关联关系' },
  { key: 'records', label: '资料与记录' },
]

function formatDate(iso?: string): string {
  if (!iso) return '—'
  return iso.slice(0, 10)
}

function formatShort(iso?: string): string {
  if (!iso) return '—'
  const d = iso.slice(5, 10).replace('-', '月').replace(/^0/, '')
  return `${d}日 ${iso.slice(11, 16)}`
}

// 从主体详情进入结果/线索详情时携带来源上下文，返回时回到主体详情对应页签
function resultDetailHref(resultId: string, sourceTab: EntityTab, backTab: string): string {
  return `/monitoring-results/${resultId}${buildListQuery({ from: 'market-entities', tab: sourceTab, backTab })}`
}
function clueDetailHref(clueId: string, sourceTab: EntityTab, backTab: string): string {
  return `/clues/${clueId}${buildListQuery({ from: 'market-entities', tab: sourceTab, backTab })}`
}

const dataStatusColors: Record<string, string> = {
  数据完整: 'bg-green-100 text-green-800',
  部分数据受影响: 'bg-yellow-100 text-yellow-800',
  关键数据缺失: 'bg-red-100 text-red-800',
}

const marketStatusColors: Record<string, string> = {
  正常参与: 'bg-green-100 text-green-800',
  暂停: 'bg-yellow-100 text-yellow-800',
  退出: 'bg-gray-100 text-gray-600',
}

const recognitionColors: Record<string, string> = {
  认定为异常行为: 'bg-red-100 text-red-800',
  不认定为异常行为: 'bg-green-100 text-green-800',
  暂无法认定: 'bg-yellow-100 text-yellow-800',
  尚未认定: 'bg-gray-100 text-gray-600',
}

const attentionTone: Record<string, string> = {
  超期线索: 'border-red-300 bg-red-50 text-red-800',
  临期线索: 'border-orange-300 bg-orange-50 text-orange-800',
  在办线索: 'border-yellow-300 bg-yellow-50 text-yellow-800',
  达到线索条件: 'border-orange-300 bg-orange-50 text-orange-800',
  多场景结果: 'border-yellow-300 bg-yellow-50 text-yellow-800',
  行为变化: 'border-blue-300 bg-blue-50 text-blue-800',
  暂无: 'border-gray-200 bg-gray-50 text-gray-600',
}

const TAB_DESCRIPTIONS: Record<EntityTab, string> = {
  overview: '查看主体身份、当前总体情况和近期重要事项',
  'market-behavior': '查看申报、成交、访问等市场活动',
  monitoring: '查看正式结果、试算结果和涉及场景',
  clues: '查看线索核实、认定和处置情况',
  relationships: '查看人员、账号、设备、网络和主体关系',
  records: '查看主体材料和历史重要记录',
}

export function EntityDetailView() {
  const { entityId } = useParams<{ entityId: string }>()
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useMemo(() => parseListParams(searchParams), [searchParams])

  const entity = getEntityById(entityId)
  const [injectedHighlight, setInjectedHighlight] = useState<string | undefined>(undefined)
  const highlightId = params.highlightId ?? injectedHighlight

  const range: TimeRange = (params.timeRange as TimeRange) ?? '近7天'
  const tab = (params.tab as EntityTab | undefined) ?? 'overview'

  // 返回上下文：从不同来源进入时返回对应页面并保留来源列表状态
  const backHref =
    params.from === 'clues' ? '/clues'
    : params.from === 'task-board' ? '/task-board'
    : params.from === 'monitoring-results' ? '/monitoring-results'
    : '/market-entities'
  const backSource =
    params.from === 'clues' ? '线索工作台'
    : params.from === 'task-board' ? '业务办理看板'
    : params.from === 'monitoring-results' ? '风险监测结果'
    : '重点主体监测'
  // 来源列表的页签（重点主体监测 tab=focus/all）与详情页自身页签（overview/…）分开放置
  const backParams: Partial<ListParams> = {
    ...params,
    tab: (params.backTab ?? params.tab) as ListParams['tab'],
    backTab: undefined,
  }

  const setParam = useMemo(
    () => (key: string, value?: string | null) => {
      router.replace(`/market-entities/${entityId}${updateParam(searchParams, key, value)}`, { scroll: false })
    },
    [router, searchParams, entityId],
  )

  const switchTab = (t: EntityTab) => setParam('tab', t)

  // Hooks 必须在条件返回之前无条件调用
  const profile = useMemo(() => (entity ? getEntityProfile(entity.id, range) : undefined), [entity, range])
  const view = useMemo(() => (entity ? getEntityDetailView(entity.id, range) : undefined), [entity, range])

  if (!entity || !profile || !view) {
    return (
      <div className="space-y-5">
        <ContextBackLink href={backHref} source={backSource} backParams={backParams} />
        <p className="text-sm text-gray-500 py-10 text-center">未找到该市场主体（{entityId}）。</p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <ContextBackLink href={backHref} source={backSource} backParams={backParams} />
          <span>›</span>
          <span className="text-gray-600">{entity.name}</span>
        </div>
        <span className="text-xs text-gray-400">
          来源：{backSource}
          {params.timeRange ? `／${params.timeRange}` : ''}
        </span>
      </div>

      {/* 主体身份区（所有页签共用） */}
      <div className="bg-white rounded-lg border p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold text-gray-900">{entity.name}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 mt-1">
              <span>主体编号：{entity.id}</span>
              <span>主体类型：{entity.type}</span>
              <span>主要市场身份：{entity.markets.join('、') || '—'}</span>
              <span>注册地区：{entity.region}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-400 mt-1">
              <span>市场注册编号：{entity.registrationNumber}</span>
              <span>首次注册：{entity.registrationDate}</span>
              <span>信息更新至：{formatDate(entity.infoUpdateTime)}</span>
            </div>
            {entity.nameHistory && entity.nameHistory.length > 0 && (
              <div className="text-xs text-gray-400 mt-1">
                曾用名：{entity.nameHistory.map(h => `${h.name}（${h.changeTime}变更）`).join('；')}，主体标识 {entity.id} 保持不变。
              </div>
            )}
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <Badge className={cn('text-[11px]', marketStatusColors[entity.marketStatus])}>
              市场参与状态：{entity.marketStatus}
            </Badge>
            <Badge className={cn('text-[10px]', dataStatusColors[entity.dataStatus])}>
              数据状态：{entity.dataStatus}
            </Badge>
            <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
              <span>统计范围</span>
              <select
                className="border rounded px-2 py-1"
                value={range}
                onChange={e => setParam('timeRange', e.target.value)}
              >
                {TIME_RANGES.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            {view.primaryAction.href && (
              <PrimaryNextAction
                label={view.primaryAction.label}
                href={view.primaryAction.href.startsWith('#') ? `/market-entities/${entity.id}?tab=market-behavior` : view.primaryAction.href}
                tone={view.core.activeClueCount > 0 ? 'orange' : 'blue'}
                className="mt-2"
              />
            )}
          </div>
        </div>

        {/* 当前关注摘要（客观事实，不构成评级） */}
        <div className="mt-4 bg-blue-50 border border-blue-100 rounded p-3">
          <p className="text-xs font-medium text-blue-800">当前关注摘要</p>
          <p className="text-sm text-blue-900 mt-0.5">{view.attentionSummary}</p>
          <p className="text-xs text-blue-700 mt-1">以上为近期监测和办理事实，不代表主体风险评级或异常行为认定。</p>
        </div>

        {/* 第一屏核心数字（5项，时间口径清楚） */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-4">
          <MetricBlock label={`近${range === '近30天' ? 30 : 7}天市场活动`} value={`${profile.recentTradeActivityCount}次`} />
          <MetricBlock label="近期正式结果" value={`${view.core.recentFormalResults}条`} />
          <MetricBlock label="达到线索条件" value={`${view.core.reachConditionCount}条`} tone={view.core.reachConditionCount > 0 ? 'orange' : 'default'} />
          <MetricBlock label="在办线索" value={`${view.core.activeClueCount}条`} tone={view.core.activeClueCount > 0 ? 'orange' : 'default'} />
          <MetricBlock label="涉及风险场景" value={`${view.core.involvedScenarioCount}个`} />
        </div>
        {view.core.trialCount > 0 && (
          <p className="text-xs text-purple-700 mt-2">另有 {view.core.trialCount} 条试算结果，不进入正式统计。</p>
        )}
        {view.core.overdueClueCount > 0 && (
          <p className="text-xs text-red-600 mt-1">其中 {view.core.overdueClueCount} 条在办线索已超期。</p>
        )}

        {/* 当前最重要事项 */}
        {view.topAttention && (
          <div className={cn('mt-3 border rounded p-3', attentionTone[view.topAttention.type] ?? 'border-gray-200 bg-gray-50')}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="text-sm font-medium">当前最重要事项</span>
                <p className="text-xs mt-0.5">{view.topAttention.text}</p>
              </div>
              {view.topAttention.linkHref ? (
                <Link href={view.topAttention.linkHref} className="text-xs text-blue-700 hover:underline shrink-0">
                  查看详情 →
                </Link>
              ) : (
                <span className="text-xs text-gray-400 shrink-0">可在下方页签中查看</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 页签（URL 保存） */}
      <div className="border-b">
        <div className="flex gap-0 border-b">
          {TABS.map(t => (
            <button
              key={t.key}
              onClick={() => switchTab(t.key)}
              className={cn(
                'px-4 py-2 text-sm border-b-2',
                tab === t.key ? 'border-blue-600 text-blue-600 font-medium' : 'border-transparent text-gray-500',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-400 py-2 px-4">{TAB_DESCRIPTIONS[tab]}</p>
      </div>

      {tab === 'overview' && <OverviewTab entityId={entity.id} range={range} onOpenTab={switchTab} backTab={params.backTab ?? 'focus'} />}
      {tab === 'market-behavior' && <MarketBehaviorTab entityId={entity.id} range={range} />}
      {tab === 'monitoring' && (
        <MonitoringTab entityId={entity.id} range={range} highlightId={highlightId} onClearHighlight={() => setInjectedHighlight(undefined)} backTab={params.backTab ?? 'focus'} />
      )}
      {tab === 'clues' && <CluesTab entityId={entity.id} highlightId={highlightId} onClearHighlight={() => setInjectedHighlight(undefined)} backTab={params.backTab ?? 'focus'} />}
      {tab === 'relationships' && <RelationshipsTab entityId={entity.id} backTab={params.backTab ?? 'focus'} />}
      {tab === 'records' && <RecordsTab entityId={entity.id} backTab={params.backTab ?? 'focus'} />}
    </div>
  )
}

function MetricBlock({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'orange' }) {
  return (
    <div className="bg-gray-50 rounded-lg p-3 text-center">
      <div className={cn('text-lg font-bold', tone === 'orange' ? 'text-orange-700' : 'text-gray-900')}>{value}</div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  )
}

// ============================================================
// 主体概览页签
// ============================================================
function OverviewTab({ entityId, range, onOpenTab, backTab }: { entityId: string; range: TimeRange; onOpenTab: (t: EntityTab) => void; backTab: string }) {
  const entity = getEntityById(entityId)!
  const profile = getEntityProfile(entityId, range)
  const distribution = getEntityScenarioDistribution(entityId, range)
  const accounts = getEntityAccounts(entityId)
  const relations = getEntityRelations(entityId)
  const related = getRelatedEntities(entityId)
  const activeClues = getClues({ entityId, tab: 'active' })
  const closedClues = getClues({ entityId, tab: 'closed' })

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader><CardTitle className="text-base">基本信息</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <Field label="主体类型" value={entity.type} />
          <Field label="注册地区" value={entity.region} />
          <Field label="法定代表人或负责人" value={entity.legalRepresentative ?? entity.contactPerson ?? '—'} />
          <Field label="联系人" value={entity.contactPerson ?? '—'} />
          <Field label="注册时间" value={entity.registrationDate} />
          <Field label="市场参与状态" value={entity.marketStatus + (entity.marketStatusEffectiveTime ? `（自${entity.marketStatusEffectiveTime}）` : '')} />
          <Field label="参与市场" value={entity.markets.join('、') || '—'} />
          <Field label="最近更新时间" value={formatDate(entity.infoUpdateTime)} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">市场参与概览</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <Field label="近{range === '近30天' ? 30 : 7}天交易活动" value={`${profile.recentTradeActivityCount}次`} />
          <Field label="最近申报" value={formatShort(profile.lastSubmissionTime)} />
          <Field label="最近成交或出清" value={formatShort(profile.lastTradeResultTime)} />
          <Field label="最近系统访问" value={formatShort(profile.lastSystemAccessTime)} />
          <Field label="当前有效账号" value={`${profile.activeAccountCount}个`} />
          <Field label="关联资源单元或关系" value={`${profile.relationCount}项`} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">近期行为变化</CardTitle></CardHeader>
        <CardContent>
          {profile.behaviorChanges.length > 0 ? (
            <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
              {profile.behaviorChanges.slice(0, 5).map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500">近{range === '近30天' ? 30 : 7}天未发现与自身历史相比的明显行为变化。</p>
          )}
          <p className="text-xs text-gray-400 mt-2">行为变化用于帮助理解主体近期情况，不直接构成异常行为认定。</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">风险监测概览</CardTitle>
          <button onClick={() => onOpenTab('monitoring')} className="text-xs text-blue-600 hover:underline">查看全部监测结果 →</button>
        </CardHeader>
        <CardContent>
          {distribution.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>风险监测场景</TableHead>
                  <TableHead className="text-right">结果数</TableHead>
                  <TableHead>最近结果</TableHead>
                  <TableHead>当前去向</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {distribution.map(s => (
                  <TableRow key={s.scenarioId}>
                    <TableCell className="text-xs">
                      <Link href={`/scenarios/${s.scenarioId}`} className="text-blue-700 hover:underline">{s.scenarioName}</Link>
                    </TableCell>
                    <TableCell className="text-right text-sm">{s.resultCount}条</TableCell>
                    <TableCell className="text-xs">{formatDate(s.latestTime)}</TableCell>
                    <TableCell className="text-xs">{s.destination}{s.generatedClueCount > 0 ? `（${s.generatedClueCount}条已生成线索）` : ''}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-gray-500">近{range === '近30天' ? 30 : 7}天暂无需展示的风险监测结果。</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">异常行为线索概览</CardTitle>
          <button onClick={() => onOpenTab('clues')} className="text-xs text-blue-600 hover:underline">查看全部线索 →</button>
        </CardHeader>
        <CardContent className="space-y-2">
          {activeClues.length > 0 ? (
            activeClues.map(c => (
              <div key={c.id} className="text-sm text-gray-700">
                <Link href={clueDetailHref(c.id, 'overview', backTab)} className="text-blue-700 hover:underline font-medium">{c.id}</Link>
                <span className="text-gray-400">｜{c.stage}</span>
                <span className="text-gray-400">｜负责人 {c.assignee}</span>
                <span className={c.deadlineStatus === '已超期' ? 'text-red-600' : c.deadlineStatus === '临期' ? 'text-orange-600' : 'text-gray-400'}>
                  ｜{c.deadline}到期
                </span>
                <div className="text-xs text-gray-500 mt-0.5">{c.latestProgress}</div>
              </div>
            ))
          ) : (
            <p className="text-sm text-gray-500">当前无在办异常行为线索。</p>
          )}
          {closedClues.length > 0 && (
            <div className="pt-2 border-t text-sm text-gray-600">
              历史已办结线索 {closedClues.length} 条：
              {closedClues.map(c => (
                <span key={c.id} className="text-xs text-gray-500 ml-1">
                  {c.id}｜{c.recognitionResult}；
                </span>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">关联关系概览</CardTitle>
          <button onClick={() => onOpenTab('relationships')} className="text-xs text-blue-600 hover:underline">查看关联关系 →</button>
        </CardHeader>
        <CardContent className="text-sm text-gray-600 flex gap-4 flex-wrap">
          <span>交易账号 {accounts.length}个</span>
          <span>|</span>
          <span>关联关系 {relations.length}项</span>
          <span>|</span>
          <span>相关主体 {related.length}家</span>
          <span>|</span>
          <span>{relations.some(r => r.needsVerification) ? <span className="text-yellow-700">存在待核实关系</span> : '关系均已完成备案或确认'}</span>
        </CardContent>
      </Card>

      {entity.importantDataNote && (
        <Card>
          <CardHeader><CardTitle className="text-base">数据状态说明</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-yellow-800">{entity.importantDataNote}</p>
            <Link href={`/data-operations?entityId=${entity.id}`} className="text-xs text-blue-600 hover:underline mt-1 inline-block">查看有关数据问题 →</Link>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <span className="text-gray-400 shrink-0">{label}：</span>
      <span className="text-gray-800">{value}</span>
    </div>
  )
}

// ============================================================
// 市场行为页签
// ============================================================
function MarketBehaviorTab({ entityId, range }: { entityId: string; range: TimeRange }) {
  const daily = getEntityDailyBehavior(entityId, range)
  const summary = getEntityBehaviorSummary(entityId, range)
  const nearClosing = getEntityDailyBehavior(entityId, range).length > 0
  const chartData = daily

  const priceData = useMemo(() => {
    // 成交价 vs 同场市场均价：优先使用 R3-S01 持续趋势结果
    const trend = getResults({ entityId, resultNature: '正式结果', scenarioId: 'R3-S01' }).find(r => r.behaviorData?.kind === '持续趋势')
    if (trend?.behaviorData?.kind === '持续趋势') {
      return { kind: 'trend' as const, series: trend.behaviorData.series, unit: trend.behaviorData.unit }
    }
    return null
  }, [entityId])

  const accessData = chartData.filter(d => d.access > 0)

  const hasSubmission = summary.submitCount + summary.modifyCount + summary.withdrawCount > 0
  const hasTrade = summary.tradeCount > 0
  const hasAccess = accessData.length > 0 || summary.accessCount > 0

  return (
    <div className="space-y-5">
      {hasSubmission && (
        <Card>
          <CardHeader><CardTitle className="text-base">交易申报行为</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-sm">
              <SmallStat label="申报次数" value={`${summary.submitCount}次`} />
              <SmallStat label="修改次数" value={`${summary.modifyCount}次`} />
              <SmallStat label="撤回次数" value={`${summary.withdrawCount}次`} />
            </div>
            <div className="text-xs text-gray-600 space-y-1">
              <div>申报电量合计：{summary.submissionQuantity}兆瓦时</div>
              <div>申报时段：{daily.length > 0 ? `${range}内共${daily.length}个交易日有申报记录` : '—'}</div>
              <div>临近关门操作（14:00—15:00）：{nearClosing ? '存在申报/修改/撤回记录' : '未发现'}</div>
            </div>
            <ChartBlock
              title="每日申报操作次数"
              unit="次"
              summary={`近${range === '近30天' ? 30 : 7}天申报${summary.submitCount}次、修改${summary.modifyCount}次、撤回${summary.withdrawCount}次。`}
            >
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="submit" name="申报" fill="#3b82f6" />
                  <Bar dataKey="modify" name="修改" fill="#f59e0b" />
                  <Bar dataKey="withdraw" name="撤回" fill="#ef4444" />
                </BarChart>
              </ResponsiveContainer>
            </ChartBlock>
          </CardContent>
        </Card>
      )}

      {hasTrade && (
        <Card>
          <CardHeader><CardTitle className="text-base">成交与出清情况</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-sm">
              <SmallStat label="成交次数" value={`${summary.tradeCount}次`} />
              <SmallStat label="成交电量合计" value={`${summary.tradeQuantity}兆瓦时`} />
              <SmallStat label="成交均价" value={summary.avgPrice != null ? `${summary.avgPrice}元/MWh` : '—'} />
            </div>
            <div className="text-xs text-gray-600 space-y-1">
              {summary.topCounterparties.length > 0 && (
                <div>主要交易对手：{summary.topCounterparties.slice(0, 3).map(([n, c]) => `${n}（${c}次）`).join('、')}</div>
              )}
              <div>买卖方向：以卖出（发电侧）为主</div>
              <p className="text-gray-400">同场市场比较用于解释主体成交情况，不直接判断异常。</p>
            </div>
            {priceData?.kind === 'trend' ? (
              <ChartBlock
                title="成交均价与同场市场均价对比"
                unit="元/MWh"
                summary={`主体成交均价${priceData.series[priceData.series.length - 1]?.subject}元/MWh，同场市场均价${priceData.series[priceData.series.length - 1]?.market}元/MWh。`}
              >
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={priceData.series}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis domain={['auto', 'auto']} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="subject" name="主体成交均价" stroke="#ef4444" />
                    <Line type="monotone" dataKey="market" name="同场市场均价" stroke="#3b82f6" />
                  </LineChart>
                </ResponsiveContainer>
              </ChartBlock>
            ) : (
              <ChartBlock title="每日成交记录数" unit="次" summary={`近${range === '近30天' ? 30 : 7}天共${summary.tradeCount}条成交或出清记录。`}>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="trade" name="成交/出清" fill="#10b981" />
                  </BarChart>
                </ResponsiveContainer>
              </ChartBlock>
            )}
          </CardContent>
        </Card>
      )}

      {hasAccess && (
        <Card>
          <CardHeader><CardTitle className="text-base">系统访问行为</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-sm">
              <SmallStat label="系统访问次数" value={`${summary.accessCount}次`} />
              <SmallStat label="异常或失败请求" value={`${summary.failCount}次`} />
              <SmallStat label="越权或异常请求" value={`${summary.unauthorizedCount}次`} />
            </div>
            <div className="text-xs text-gray-600 space-y-1">
              <div>登录账号 / 凭证：{getEntityAccounts(entityId).map(a => a.accountCode).join('、') || '—'}</div>
              <div>授权自动化任务：{getEntityAccounts(entityId).flatMap(a => a.authorizedTasks).join('、') || '无'}</div>
              <p className="text-gray-400">系统访问行为用于说明主体使用系统的方式，不直接构成异常认定。</p>
            </div>
            <ChartBlock title="每日系统访问次数" unit="次" summary={`近${range === '近30天' ? 30 : 7}天共${summary.accessCount}次系统访问记录。`}>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="access" name="系统访问" fill="#8b5cf6" />
                </BarChart>
              </ResponsiveContainer>
            </ChartBlock>
          </CardContent>
        </Card>
      )}

      {!hasSubmission && !hasTrade && !hasAccess && (
        <p className="text-sm text-gray-500 py-6 text-center">近{range === '近30天' ? 30 : 7}天暂无申报、成交或系统访问记录。</p>
      )}

      <p className="text-xs text-gray-400">
        原始逐条业务记录可在
        <Link href={`/monitoring-data?tab=submission&entityId=${entityId}&timeRange=${range}`} className="text-blue-600 hover:underline mx-1">监测数据</Link>
        中查看。
      </p>
    </div>
  )
}

function SmallStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-50 rounded p-2 text-center">
      <div className="text-sm font-medium text-gray-800">{value}</div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  )
}

function ChartBlock({ title, unit, summary, children }: { title: string; unit: string; summary: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <h4 className="text-xs font-medium text-gray-600">{title}（单位：{unit}）</h4>
      </div>
      <div className="mt-1">{children}</div>
      <p className="text-[11px] text-gray-400 mt-1">{summary}</p>
    </div>
  )
}

// ============================================================
// 风险监测页签
// ============================================================
function MonitoringTab({ entityId, range, highlightId, onClearHighlight, backTab }: { entityId: string; range: TimeRange; highlightId?: string; onClearHighlight: () => void; backTab: string }) {
  const [mode, setMode] = useState<'formal' | 'trial'>('formal')
  const distribution = getEntityScenarioDistribution(entityId, range)
  const persistenceFacts = getEntityPersistenceFacts(entityId, range)
  const bounds = useMemo(() => {
    const b = range === '近30天' ? { from: '2026-07-04', to: '2026-08-02' } : { from: '2026-07-27', to: '2026-08-02' }
    return b
  }, [range])

  const formalList = getResults({ entityId, resultNature: '正式结果', dateFrom: `${bounds.from}T00:00:00+08:00`, dateTo: `${bounds.to}T23:59:59+08:00` })
  const trialList = getResults({ entityId, resultNature: '试算结果' })

  const list = mode === 'formal' ? formalList : trialList

  return (
    <div className="space-y-5">
      {/* 正式|试算 */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setMode('formal')}
          className={cn('px-3 py-1.5 text-sm border rounded', mode === 'formal' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600')}
        >
          正式结果
        </button>
        <button
          onClick={() => setMode('trial')}
          className={cn('px-3 py-1.5 text-sm border rounded', mode === 'trial' ? 'bg-purple-600 text-white' : 'bg-white text-gray-600')}
        >
          试算结果
        </button>
        {mode === 'trial' && (
          <span className="text-xs text-purple-700">试算结果不计入正式风险监测结果和异常行为线索统计。</span>
        )}
      </div>

      {mode === 'formal' && (
        <>
          <Card>
            <CardHeader><CardTitle className="text-base">场景分布</CardTitle></CardHeader>
            <CardContent>
              {distribution.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>风险监测场景</TableHead>
                      <TableHead className="text-right">结果数量</TableHead>
                      <TableHead>最近结果</TableHead>
                      <TableHead>当前情况</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {distribution.map(s => (
                      <TableRow key={s.scenarioId}>
                        <TableCell className="text-xs">
                          <Link href={`/scenarios/${s.scenarioId}`} className="text-blue-700 hover:underline">{s.scenarioName}</Link>
                        </TableCell>
                        <TableCell className="text-right text-sm">{s.resultCount}条</TableCell>
                        <TableCell className="text-xs">{formatDate(s.latestTime)}</TableCell>
                        <TableCell className="text-xs">{s.destination}{s.generatedClueCount > 0 ? `（${s.generatedClueCount}条已生成线索）` : ''}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-sm text-gray-500">近{range === '近30天' ? 30 : 7}天未形成正式风险监测结果。</p>
              )}
              <p className="text-xs text-gray-400 mt-2">不得将场景数量直接换算为主体风险级别。</p>
            </CardContent>
          </Card>

          {persistenceFacts.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">持续性、重复性与跨场景情况</CardTitle></CardHeader>
              <CardContent>
                <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                  {persistenceFacts.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
                <p className="text-xs text-gray-400 mt-2">以上为对已有结果的事实汇总，不自动形成新的风险监测结果或异常行为线索。</p>
              </CardContent>
            </Card>
          )}
        </>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{mode === 'formal' ? '风险监测结果列表' : '试算结果列表'}</CardTitle>
        </CardHeader>
        <CardContent>
          {list.length === 0 ? (
            <p className="text-sm text-gray-500 py-4 text-center">
              {mode === 'formal' ? '当前时间范围内暂无正式结果。' : '当前主体暂无试算结果。'}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>形成时间</TableHead>
                  <TableHead>场景</TableHead>
                  <TableHead>事实摘要</TableHead>
                  <TableHead>判断结果</TableHead>
                  <TableHead>当前去向</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map(r => (
                  <TableRow key={r.id} className={cn('hover:bg-gray-50', highlightId === r.id && 'bg-blue-50')}>
                    <TableCell className="text-xs whitespace-nowrap">{formatDate(r.formationTime)} {r.formationTime.slice(11, 16)}</TableCell>
                    <TableCell className="text-xs">
                      <Link href={`/scenarios/${r.scenarioId}`} className="text-blue-700 hover:underline">{r.scenarioName}</Link>
                    </TableCell>
                    <TableCell className="text-xs max-w-[340px]">{r.factSummary}</TableCell>
                    <TableCell>
                      <Badge className={cn('text-[10px]', r.judgement === '达到线索生成条件' ? 'bg-orange-100 text-orange-800' : r.judgement === '关注结果' ? 'bg-yellow-100 text-yellow-800' : r.judgement === '试算命中' ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-600')}>
                        {r.judgement}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">{r.destination}</TableCell>
                    <TableCell className="text-right">
                      <Link href={resultDetailHref(r.id, 'monitoring', backTab)} className="text-xs text-blue-600 hover:underline">
                        查看 ›
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {highlightId && onClearHighlight && (
            <button onClick={onClearHighlight} className="text-xs text-gray-400 hover:text-gray-600 mt-2">清除定位</button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// 异常行为线索页签
// ============================================================
function CluesTab({ entityId, highlightId, onClearHighlight, backTab }: { entityId: string; highlightId?: string; onClearHighlight: () => void; backTab: string }) {
  const active = getClues({ entityId, tab: 'active' })
  const closed = getClues({ entityId, tab: 'closed' })

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle className="text-base">在办线索（{active.length}条）</CardTitle></CardHeader>
        <CardContent>
          {active.length === 0 ? (
            <p className="text-sm text-gray-500">当前无在办异常行为线索。</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>线索编号</TableHead>
                  <TableHead>场景</TableHead>
                  <TableHead>事实摘要</TableHead>
                  <TableHead>来源</TableHead>
                  <TableHead>等级/阶段</TableHead>
                  <TableHead>办理阶段</TableHead>
                  <TableHead>负责人</TableHead>
                  <TableHead>期限</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {active.map(c => (
                  <TableRow key={c.id} className={cn('hover:bg-gray-50', highlightId === c.id && 'bg-blue-50')}>
                    <TableCell>
                      <Link href={clueDetailHref(c.id, 'clues', backTab)} className="text-xs font-medium text-blue-700 hover:underline block">{c.id}</Link>
                      <span className={cn('text-[10px]', c.deadlineStatus === '已超期' ? 'text-red-600' : c.deadlineStatus === '临期' ? 'text-orange-600' : 'text-gray-400')}>
                        {c.deadlineStatus}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs">{c.scenarioName}</TableCell>
                    <TableCell className="text-xs max-w-[260px]">{c.factSummary}</TableCell>
                    <TableCell className="text-xs">{c.source}</TableCell>
                    <TableCell className="text-xs">{c.monitoringLevel}</TableCell>
                    <TableCell className="text-xs">{c.stage}</TableCell>
                    <TableCell className="text-xs">{c.assignee}</TableCell>
                    <TableCell className="text-xs">{c.deadline}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {highlightId && onClearHighlight && (
            <button onClick={onClearHighlight} className="text-xs text-gray-400 hover:text-gray-600 mt-2">清除定位</button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">已办结线索（{closed.length}条）</CardTitle></CardHeader>
        <CardContent>
          {closed.length === 0 ? (
            <p className="text-sm text-gray-500">暂无历史已办结线索。</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>线索编号</TableHead>
                  <TableHead>形成时间</TableHead>
                  <TableHead>认定结果</TableHead>
                  <TableHead>处置结果摘要</TableHead>
                  <TableHead>办结时间</TableHead>
                  <TableHead>是否继续观察</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {closed.map(c => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <Link href={clueDetailHref(c.id, 'clues', backTab)} className="text-xs font-medium text-blue-700 hover:underline block">{c.id}</Link>
                    </TableCell>
                    <TableCell className="text-xs">{formatDate(c.formationTime)}</TableCell>
                    <TableCell>
                      <Badge className={cn('text-[10px]', recognitionColors[c.recognitionResult])}>{c.recognitionResult}</Badge>
                    </TableCell>
                    <TableCell className="text-xs max-w-[260px]">
                      {c.recognitionResult === '认定为异常行为' ? c.disposal?.measures.join('、') || '完成整改' : '无正式处置'}
                    </TableCell>
                    <TableCell className="text-xs">{formatDate(c.deadline)}</TableCell>
                    <TableCell className="text-xs">{c.recognitionResult === '认定为异常行为' ? '是（按整改要求跟踪）' : '否'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <p className="text-xs text-gray-400 mt-2">
            历史已办结线索用于帮助理解主体情况，不自动推断当前线索必然成立或需要从重处置；每条新线索仍需独立核实和认定。
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// 关联关系页签
// ============================================================
function RelationshipsTab({ entityId, backTab }: { entityId: string; backTab: string }) {
  const accounts = getEntityAccounts(entityId)
  const relations = getEntityRelations(entityId)
  const related = getRelatedEntities(entityId)
  const [selectedRelationId, setSelectedRelationId] = useState<string | null>(null)

  // 统一关系项形状：账号与通用关系都归约为 RelationItem
  interface RelationItem {
    id: string
    kind: string
    name: string
    targetId: string
    status: EntityRelationStatus
    source: string
    effectiveTime: string
    expiryTime?: string
    filingStatus: string
    associatedResultIds: string[]
    needsVerification: boolean
    note?: string
  }

  const accountItems: RelationItem[] = accounts.map(a => ({
    id: a.id,
    kind: '主体—账号',
    name: a.accountCode,
    targetId: a.id,
    status: a.relationStatus,
    source: a.sourceSystem,
    effectiveTime: a.effectiveTime,
    expiryTime: a.expiryTime,
    filingStatus: a.relationStatus === '已备案' || a.relationStatus === '已确认' ? a.relationStatus : '未备案',
    associatedResultIds: [],
    needsVerification: a.relationStatus === '待核实' || a.relationStatus === '存在争议',
    note: `${a.accountType}｜操作人员：${a.operatorName}｜权限：${a.permissionScope}`,
  }))

  const relationGroups: { kind: string; label: string; items: RelationItem[] }[] = [
    { kind: '主体—账号', label: '主体—账号', items: accountItems },
  ]

  const relatedByKind: { kind: string; items: RelationItem[] }[] = Array.from(new Set(relations.map(r => r.kind)))
    .map(kind => ({
      kind,
      items: relations.filter(r => r.kind === kind).map(r => ({
        id: r.id,
        kind: r.kind,
        name: r.targetName,
        targetId: r.targetId,
        status: r.status,
        source: r.source,
        effectiveTime: r.effectiveTime,
        expiryTime: r.expiryTime,
        filingStatus: r.filingStatus,
        associatedResultIds: r.associatedResultIds,
        needsVerification: r.needsVerification,
        note: r.note,
      })),
    }))
    .sort((a, b) => a.kind.localeCompare(b.kind))

  const allItems = [...relationGroups.flatMap(g => g.items), ...relatedByKind.flatMap(g => g.items)]
  const selectedRelation = selectedRelationId == null ? null : allItems.find(i => i.id === selectedRelationId) ?? null

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader><CardTitle className="text-base">关系展示</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-6">
            <div>
              {/* 简洁节点关系展示 */}
              <div className="flex items-center justify-center py-4">
                <div className="flex items-center gap-4">
                  <div className="flex flex-col gap-2 items-center">
                    <div className="border border-blue-200 bg-blue-50 rounded-lg px-3 py-2 text-center">
                      <div className="text-xs font-medium text-blue-800">交易账号 {accounts.length}个</div>
                      <div className="text-[10px] text-gray-400">{accounts.map(a => a.accountCode).slice(0, 3).join('、')}</div>
                    </div>
                    <div className="border border-gray-200 bg-gray-50 rounded-lg px-3 py-2 text-center">
                      <div className="text-xs font-medium text-gray-800">其他主体 {related.length}家</div>
                      <div className="text-[10px] text-gray-400">{related.slice(0, 3).map(r => r.name).join('、')}</div>
                    </div>
                  </div>
                  <div className="border-2 border-gray-300 bg-white rounded-xl px-4 py-3 text-center shadow-sm">
                    <div className="text-sm font-bold text-gray-900">{getEntityById(entityId)?.name}</div>
                    <div className="text-[10px] text-gray-400">{getEntityById(entityId)?.type}</div>
                    <div className="text-[10px] text-gray-400 mt-1">{relations.length}项关系</div>
                  </div>
                  <div className="flex flex-col gap-2 items-center">
                    <div className="border border-purple-200 bg-purple-50 rounded-lg px-3 py-2 text-center">
                      <div className="text-xs font-medium text-purple-800">人员 {relations.filter(r => r.kind === '主体—人员').length}名</div>
                    </div>
                    <div className="border border-gray-200 bg-gray-50 rounded-lg px-3 py-2 text-center">
                      <div className="text-xs font-medium text-gray-800">设备/网络 {relations.filter(r => r.kind === '主体—设备' || r.kind === '主体—网络地址').length}项</div>
                    </div>
                  </div>
                </div>
              </div>
              <p className="text-xs text-gray-400 text-center">
                关系展示仅说明可核验的业务或技术联系，不自动表示串通、共谋或违规。
              </p>
            </div>

            <div>
              <h4 className="text-xs font-medium text-gray-600 mb-2">按类型查看</h4>
              {relationGroups.map(g => (
                <div key={g.kind} className="mb-2">
                  <div className="text-xs font-medium text-gray-700">{g.label}（{g.items.length}）</div>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {g.items.map(it => (
                      <button
                        key={it.id}
                        onClick={() => setSelectedRelationId(it.id)}
                        className={cn(
                          'text-[10px] px-2 py-0.5 rounded border',
                          selectedRelationId === it.id ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-gray-600 hover:border-blue-200',
                        )}
                      >
                        {it.name}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              {relatedByKind.map(g => (
                <div key={g.kind} className="mb-2">
                  <div className="text-xs font-medium text-gray-700">{g.kind}（{g.items.length}）</div>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {g.items.map(r => (
                      <button
                        key={r.id}
                        onClick={() => setSelectedRelationId(r.id)}
                        className={cn(
                          'text-[10px] px-2 py-0.5 rounded border',
                          selectedRelationId === r.id ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-gray-600 hover:border-blue-200',
                        )}
                      >
                        {r.name}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 关系详情 */}
      {selectedRelation && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-base">关系详情</CardTitle>
            <button onClick={() => setSelectedRelationId(null)} className="text-xs text-gray-400 hover:text-gray-600">关闭</button>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <Field label="关系类型" value={selectedRelation.kind} />
            <Field label="关系对象" value={selectedRelation.name} />
            <Field label="关系来源" value={selectedRelation.source} />
            <Field label="生效时间" value={selectedRelation.effectiveTime} />
            <Field label="失效时间" value={selectedRelation.expiryTime ?? '—'} />
            <Field label="备案情况" value={selectedRelation.filingStatus} />
            <Field label="关系状态" value={selectedRelation.status} />
            <Field label="是否需要核实" value={selectedRelation.needsVerification ? '是' : '否'} />
            {selectedRelation.note && (
              <div className="col-span-2 text-xs text-gray-500">{selectedRelation.note}</div>
            )}
            {selectedRelation.associatedResultIds.length > 0 && (
              <div className="col-span-2 text-xs text-gray-600">
                关联风险监测结果：
                {selectedRelation.associatedResultIds.map(id => (
                  <Link key={id} href={resultDetailHref(id, 'relationships', backTab)} className="text-blue-600 hover:underline ml-1">{id}</Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* R2-S03 主体组合 */}
      {entityId === 'ENT-0001' || entityId === 'ENT-0002' ? (
        <Card>
          <CardHeader><CardTitle className="text-base">多主体组合情况（R2-S03 场景）</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm text-gray-600">
            <p>
              主体甲：<Link href="/market-entities/ENT-0001" className="text-blue-700 hover:underline">陕西示范能源一公司</Link>；
              主体乙：<Link href="/market-entities/ENT-0002" className="text-blue-700 hover:underline">陕西示范能源二公司</Link>。
              两主体为相互独立的市场主体，存在共同交易活动。
            </p>
            <ul className="list-disc list-inside text-xs text-gray-600 space-y-1 mt-1">
              <li>十段报价价格高度相似：平均价差 0.8%（待核准口径试算）。</li>
              <li>提交时间高度同步：平均提交时间差 3 秒。</li>
              <li>电量曲线高度相似。</li>
              <li>已备案股权关联（持股35%）；共同代理关系是否确认：<Badge className="text-[10px] bg-yellow-100 text-yellow-800">待核实</Badge></li>
            </ul>
            <p className="text-xs text-gray-400 mt-2">本页展示两个独立主体及其可核验联系，不创建虚拟的“主体组合档案”。</p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}

// ============================================================
// 资料与记录页签
// ============================================================
function RecordsTab({ entityId, backTab }: { entityId: string; backTab: string }) {
  const materials = getEntityMaterials(entityId)
  const importantRecords = getEntityImportantRecords(entityId)

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader><CardTitle className="text-base">主体资料（{materials.length}份）</CardTitle></CardHeader>
        <CardContent>
          {materials.length === 0 ? (
            <p className="text-sm text-gray-500">暂无主体资料。</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>文件名称</TableHead>
                  <TableHead>资料类型</TableHead>
                  <TableHead>来源</TableHead>
                  <TableHead>生效时间</TableHead>
                  <TableHead>失效时间</TableHead>
                  <TableHead>当前是否有效</TableHead>
                  <TableHead>上传时间</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {materials.map(m => (
                  <TableRow key={m.id}>
                    <TableCell className="text-xs">
                      <span className="text-gray-800">{m.fileName}</span>
                      {m.version > 1 && <span className="text-[10px] text-gray-400 ml-1">v{m.version}</span>}
                    </TableCell>
                    <TableCell className="text-xs">{m.materialType}</TableCell>
                    <TableCell className="text-xs">{m.source}</TableCell>
                    <TableCell className="text-xs">{m.effectiveTime}</TableCell>
                    <TableCell className="text-xs">{m.expiryTime ?? '—'}</TableCell>
                    <TableCell>
                      <Badge className={cn('text-[10px]', m.isCurrentValid ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500')}>
                        {m.isCurrentValid ? '当前有效' : '历史版本'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">{m.uploadTime}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <p className="text-xs text-gray-400 mt-2">历史资料保留存档，不被当前资料覆盖。</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">主体重要记录（{importantRecords.length}条）</CardTitle></CardHeader>
        <CardContent>
          {importantRecords.length === 0 ? (
            <p className="text-sm text-gray-500">暂无主体重要记录。</p>
          ) : (
            <ul className="space-y-2">
              {importantRecords.map(r => (
                <li key={r.id} className="flex gap-3 text-sm">
                  <span className="text-gray-400 shrink-0 w-[88px]">{r.time}</span>
                  <div>
                    <Badge className="text-[10px] bg-gray-100 text-gray-600 mr-2">{r.recordType}</Badge>
                    <span className="text-gray-700">{r.summary}</span>
                    {r.relatedId && (
                      <Link href={r.recordType.includes('线索') ? `/clues/${r.relatedId}` : resultDetailHref(r.relatedId, 'records', backTab)} className="text-blue-600 hover:underline ml-1 text-xs">
                        {r.relatedId}
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
