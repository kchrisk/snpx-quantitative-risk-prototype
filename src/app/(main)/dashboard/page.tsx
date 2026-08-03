'use client'

import { Suspense, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { parseListParams, updateParam, buildListQuery } from '@/lib/search-params'
import { getDashboardView, type DashboardScope } from '@/mocks'
import { RISK_DOMAINS } from '@/config/filter-options'
import { CompactStatCard } from '@/components/common/CompactStatCard'
import { StatusBanner } from '@/components/common/StatusBanner'

const MONITOR_TIME_OPTIONS: { value: DashboardScope; label: string }[] = [
  { value: '最新完整监测日', label: '最新完整监测日' },
  { value: '今日', label: '今日' },
  { value: '近7天', label: '近7天' },
  { value: '近30天', label: '近30天' },
]

function DashboardView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useMemo(() => parseListParams(searchParams), [searchParams])
  const [analysisTab, setAnalysisTab] = useState<'trend' | 'scenario' | 'entity'>('trend')

  const scope: DashboardScope = (params.monitoringTime as DashboardScope) ?? '最新完整监测日'
  const riskDomain = params.riskDomain ?? undefined

  const view = useMemo(() => getDashboardView(scope, riskDomain), [scope, riskDomain])

  const setParam = (key: string, value?: string | null) => {
    router.replace(`/dashboard${updateParam(searchParams, key, value)}`, { scroll: false })
  }

  const drill = (href: string, extra?: Record<string, string>) => {
    const q = buildListQuery({
      ...extra,
      ...(scope === '近7天' || scope === '近30天' ? { timeRange: scope } : {}),
    })
    router.push(`${href}${q}`)
  }

  const h = view.health
  const c = view.core

  // 运行状态条：只展示一条，突出最重要的事实
  let statusTone: 'ok' | 'warning' | 'danger' = 'ok'
  let statusTitle = `监测运行正常｜${h.normal}个场景已完成本期监测`
  let statusNote = `数据更新至${view.dataUpdateInfo.businessDataTo.slice(11, 16)}`
  let statusHref = '/scenarios'
  let statusLinkText = '查看风险场景'
  if (h.unmonitorable > 0) {
    statusTone = 'danger'
    statusTitle = `监测存在缺口｜${h.unmonitorable}个场景暂不可监测`
    statusNote = `另有${h.affected}个场景部分受影响。本期相关正式结果尚未形成，不能据此判断未发现异常。`
    statusHref = '/data-operations'
    statusLinkText = '查看数据问题'
  } else if (h.affected > 0) {
    statusTone = 'warning'
    statusTitle = `监测部分受影响｜${h.normal}个场景正常，${h.affected}个场景受数据问题影响`
    statusNote = '当前监测结果可能不完整。'
    statusHref = '/scenarios?operationStatus=部分受影响'
    statusLinkText = '查看受影响场景'
  } else {
    statusTitle = `监测运行正常｜${h.normal}个场景已完成本期监测`
    statusNote = `数据更新至${view.dataUpdateInfo.businessDataTo.slice(11, 16)}`
  }

  const trendSummary = `${scope === '最新完整监测日' || scope === '今日' ? '近7天' : scope}共形成${view.trend.reduce((s, d) => s + d.results, 0)}条正式监测结果，其中${view.trend.reduce((s, d) => s + d.reachCondition, 0)}条达到线索生成条件。`

  return (
    <div className="space-y-5">
      {/* 页面标题与统计范围 */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-gray-900">风险监测驾驶舱</h1>
          <p className="text-sm text-gray-500 mt-0.5">查看当前监测运行、监测发现和重点事项</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-500 flex-wrap">
          <span>监测时间</span>
          <select
            className="border rounded px-2 py-1"
            value={scope}
            onChange={e => setParam('monitoringTime', e.target.value)}
          >
            {MONITOR_TIME_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <span>风险域</span>
          <select
            className="border rounded px-2 py-1"
            value={riskDomain ?? ''}
            onChange={e => setParam('riskDomain', e.target.value || null)}
          >
            <option value="">全部</option>
            {RISK_DOMAINS.filter(d => d !== '其他').map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <span className="text-gray-400">
            数据更新至：{view.dataUpdateInfo.businessDataTo.slice(11, 16)}｜最近完成计算：{view.dataUpdateInfo.lastScenarioCalc.slice(11, 16)}
          </span>
        </div>
      </div>

      {/* 单一监测运行状态条 */}
      <StatusBanner
        text={`${statusTitle}｜${statusNote}`}
        tone={statusTone}
        href={statusHref}
        linkText={statusLinkText}
      />

      {/* 四个核心数字 */}
      <div className="grid grid-cols-4 gap-4">
        <CompactStatCard
          label="正式监测结果"
          value={`${c.newFormalResults}条`}
          subtitle={`较上一周期${c.newFormalResultsChange >= 0 ? '增加' : '减少'}${Math.abs(c.newFormalResultsChange)}条。系统形成的监测事实，不等于异常行为认定。`}
          href="/monitoring-results"
          query={buildListQuery({ resultType: 'formal' })}
        />
        <CompactStatCard
          label="达到线索生成条件"
          value={`${c.reachConditionCount}条`}
          subtitle={`涉及${c.reachEntities}家主体、${c.reachScenarios}个场景。表示需要进入事实核实，不等于已经认定异常。`}
          tone="orange"
          href="/monitoring-results"
          query={buildListQuery({ resultType: 'formal', judgement: '达到线索生成条件' })}
        />
        <CompactStatCard
          label="在办线索"
          value={`${c.activeClues}条`}
          subtitle={`临期${c.nearingDeadline}条｜超期${c.overdue}条。包括事实核实、待认定和处置中的正式事项。`}
          href="/task-board"
        />
        <CompactStatCard
          label="近期涉及主体"
          value={`${c.involvedEntities}家`}
          subtitle={`其中${c.entitiesWithActiveClues}家存在在办线索。近期涉及正式结果或线索，不代表主体风险评级。`}
          href="/market-entities"
          query={buildListQuery({ tab: 'focus' })}
        />
      </div>

      {/* 当前重点关注 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">当前重点关注</CardTitle>
          <p className="text-xs text-gray-500">
            按业务优先级排序：暂不可监测场景 → 正式严重预警 → 超期/临期 → 数据更新待复核 → 新达到线索条件 → 多场景监测发现
          </p>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {view.attentionItems.map((item, i) => (
            <div key={`${item.key}-${i}`} className="flex items-start gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <span className="text-lg font-bold text-yellow-700 mt-0.5 w-5 shrink-0">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-900">
                  <span className="text-[10px] bg-yellow-100 text-yellow-800 rounded px-1.5 py-0.5 mr-2">{item.type}</span>
                  {item.text}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">{item.detail}</div>
              </div>
              <Link href={item.link} className="text-xs text-blue-600 hover:underline shrink-0 whitespace-nowrap mt-1">
                {item.linkText} →
              </Link>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* 监测分析 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">监测分析</CardTitle>
          <div className="flex items-center gap-1 text-xs">
            {[
              { key: 'trend', label: '结果趋势' },
              { key: 'scenario', label: '场景分布' },
              { key: 'entity', label: '主体分布' },
            ].map(t => (
              <button
                key={t.key}
                onClick={() => setAnalysisTab(t.key as typeof analysisTab)}
                className={`px-3 py-1.5 rounded border ${analysisTab === t.key ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          {analysisTab === 'trend' && (
            <>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={view.trend} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="results" name="正式监测结果" fill="#3b82f6" radius={[3, 3, 0, 0]} onClick={(d) => drill('/monitoring-results', { resultType: 'formal', dateFrom: String(d?.date).slice(0, 10), dateTo: String(d?.date).slice(0, 10) })} />
                    <Bar dataKey="reachCondition" name="达到线索条件" fill="#f59e0b" radius={[3, 3, 0, 0]} onClick={(d) => drill('/monitoring-results', { resultType: 'formal', judgement: '达到线索生成条件', dateFrom: String(d?.date).slice(0, 10), dateTo: String(d?.date).slice(0, 10) })} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-gray-500 mt-2">{trendSummary}点击柱形可下钻至对应日期的结果列表。</p>
            </>
          )}
          {analysisTab === 'scenario' && (
            <>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={view.distribution} layout="vertical" margin={{ top: 4, right: 16, left: 24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                    <YAxis type="category" dataKey="domain" width={130} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="resultCount" name="正式监测结果" fill="#3b82f6" radius={[0, 3, 3, 0]} onClick={(d) => drill('/monitoring-results', { resultType: 'formal', riskDomain: String(d?.domain) })} />
                    <Bar dataKey="clueCount" name="在办线索" fill="#f59e0b" radius={[0, 3, 3, 0]} onClick={(d) => drill('/clues', { tab: 'active', riskDomain: String(d?.domain) })} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                {view.distribution.length > 0
                  ? `${scope}正式监测结果主要集中在“${view.distribution[0].domain}”类场景。`
                  : '当前筛选条件下暂无分布数据。'}
                点击柱形可下钻查看该风险域结果或线索。
              </p>
            </>
          )}
          {analysisTab === 'entity' && (
            <div className="space-y-1.5">
              {view.recentEntities.length === 0 && (
                <p className="text-sm text-gray-400 py-6 text-center">当前筛选范围内暂无近期涉及主体。</p>
              )}
              {view.recentEntities.slice(0, 5).map(e => (
                <Link key={e.id} href={`/market-entities/${e.id}?from=dashboard`} className="block border rounded p-2.5 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-900">{e.name}</span>
                    <span className="text-[10px] text-gray-400">{e.type}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-[10px] text-gray-500">
                    <span>正式结果{e.resultCount}条</span>
                    <span>涉及{e.scenarios}个场景</span>
                    {e.clueCount > 0 && <span className="text-orange-600">在办线索{e.clueCount}条</span>}
                  </div>
                  <p className="text-[10px] text-gray-400 mt-0.5">{e.summary}</p>
                </Link>
              ))}
              <Link href="/market-entities?tab=focus" className="text-xs text-blue-600 hover:underline inline-block mt-1">
                查看重点主体 →
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 线索与预警办理概况 + 数据运行影响 */}
      <div className="grid grid-cols-2 gap-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">线索与预警办理概况</CardTitle>
            <Link href="/task-board" className="text-xs text-blue-600 hover:underline">查看业务办理看板</Link>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold text-gray-900">{c.activeClues}条</span>
              <span className="text-gray-500">在办异常行为线索</span>
              <span className="ml-auto text-gray-500">临期{c.nearingDeadline}｜超期{c.overdue}</span>
            </div>
            <div className="flex flex-wrap gap-2 text-gray-600">
              {view.clueStages.map(s => (
                <span key={s.label} className="border rounded px-2 py-0.5">{s.label} {s.count}</span>
              ))}
            </div>
            <div className="text-gray-500">
              正式预警：一般{view.levelInfo.general}｜严重{view.levelInfo.serious}
            </div>
            <div className="flex gap-3 pt-1">
              <Link href="/task-board" className="text-blue-600 hover:underline">查看业务办理看板</Link>
              <Link href="/warning-disposition" className="text-blue-600 hover:underline">查看预警处置</Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">数据运行影响</CardTitle>
            <Link href="/data-operations" className="text-xs text-blue-600 hover:underline">查看数据运行监测</Link>
          </CardHeader>
          <CardContent className="divide-y">
            {view.dataIssues.length === 0 && (
              <p className="text-sm text-gray-400 py-2">当前未发现影响风险监测业务的数据或运行问题。</p>
            )}
            {view.dataIssues.map(issue => (
              <Link key={issue.id} href={`/data-operations?issueId=${issue.id}`} className="flex items-center justify-between py-2 first:pt-0 hover:bg-gray-50">
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium text-gray-800">{issue.summary}</span>
                  <div className="text-xs text-gray-500 mt-0.5">
                    影响场景：{issue.affectedScenarios}｜待形成或待重算结果：{issue.pendingRecalc}条{issue.affectsClue ? '｜影响在办线索' : ''}
                  </div>
                </div>
                <span className="text-[10px] bg-gray-100 text-gray-600 rounded px-2 py-0.5 shrink-0 ml-2">{issue.status}</span>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      <p className="text-xs text-gray-400">
        当前统计基于您的数据查看范围；数据问题独立统计，不进入正式结果、在办线索和涉及主体数量。
      </p>
    </div>
  )
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-400">正在加载风险监测驾驶舱…</div>}>
      <DashboardView />
    </Suspense>
  )
}
