'use client'

import { Suspense, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle } from 'lucide-react'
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
import { getDashboardView } from '@/mocks'
import { TIME_RANGES, RISK_DOMAINS, type TimeRange } from '@/config/filter-options'

function DashboardView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useMemo(() => parseListParams(searchParams), [searchParams])

  const timeRange: TimeRange = params.timeRange === '近30天' ? '近30天' : '近7天'
  const riskDomain = params.riskDomain ?? undefined

  const view = useMemo(() => getDashboardView(timeRange, riskDomain), [timeRange, riskDomain])

  const setParam = (key: string, value?: string | null) => {
    router.replace(`/dashboard${updateParam(searchParams, key, value)}`, { scroll: false })
  }

  const drill = (href: string, extra?: Record<string, string>) => {
    const q = buildListQuery({ ...extra, timeRange })
    router.push(`${href}${q}`)
  }

  const h = view.health
  const c = view.core

  return (
    <div className="space-y-5">
      {/* 页面标题 */}
      <div>
        <h1 className="text-xl font-bold text-gray-900">风险监测驾驶舱</h1>
        <p className="text-sm text-gray-500 mt-0.5">汇总市场监测发现、异常行为线索、办理进展和监测运行情况</p>
      </div>

      {/* 全局筛选与数据更新时间 */}
      <div className="flex items-center gap-3 text-xs text-gray-500 flex-wrap">
        <span>时间范围</span>
        <select className="border rounded px-1.5 py-1" value={timeRange} onChange={e => setParam('timeRange', e.target.value)}>
          {TIME_RANGES.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <span>风险域</span>
        <select className="border rounded px-1.5 py-1" value={riskDomain ?? ''} onChange={e => setParam('riskDomain', e.target.value || null)}>
          <option value="">全部</option>
          {RISK_DOMAINS.filter(d => d !== '其他').map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <span className="ml-auto text-gray-400">业务数据更新至：{view.dataUpdateInfo.businessDataTo}</span>
        <span className="text-gray-400">｜访问日志更新至：{view.dataUpdateInfo.accessLogTo}</span>
        <span className="text-gray-400">｜最近一次场景计算：{view.dataUpdateInfo.lastScenarioCalc}</span>
        <span className="font-medium">统计范围：{view.dataUpdateInfo.timeRange}</span>
        <details className="text-[10px] text-gray-400">
          <summary className="cursor-pointer">查看统计口径</summary>
          <div className="absolute z-10 mt-1 w-[420px] bg-white border rounded shadow p-3 space-y-1">
            <p>· 新增风险监测结果：{timeRange}内新形成的正式有效结果（当前版本，试算不计入）。</p>
            <p>· 新增异常行为线索：{timeRange}内新形成的主承办线索，按系统监测/其他来源区分。</p>
            <p>· 当前在办线索：排除已办结与合并关闭的全部在办线索（存量）。</p>
            <p>· 涉及市场主体：对正式结果涉及主体去重；主体组合分别计入但不创建虚拟主体。</p>
            <p>· 数据问题独立统计，不进入结果和线索数量；受影响时相关数字标注“可能不完整”。</p>
          </div>
        </details>
      </div>

      {/* 监测运行提示：先说明监测是否可靠 */}
      <div className={`rounded-lg px-4 py-2.5 text-sm ${h.hasImpact ? 'bg-yellow-50 border border-yellow-200 text-yellow-800' : 'bg-green-50 border border-green-200 text-green-800'}`}>
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4" />
          <span>{h.note}</span>
          {h.hasImpact && (
            <Link href="/data-operations" className="underline ml-2 text-yellow-700">查看运行问题</Link>
          )}
        </div>
      </div>

      {/* 首页事实摘要：固定模板，只陈述事实 */}
      <p className="text-sm text-gray-600 bg-white rounded-lg border px-4 py-2.5">
        {view.factSummary}
      </p>

      {/* 五个核心数字 */}
      <div className="grid grid-cols-5 gap-4">
        <MetricCard
          label="新增风险监测结果"
          value={`${c.newFormalResults}条`}
          subtitle={`较${timeRange === '近7天' ? '前7天' : '前30天'}${c.newFormalResultsChange >= 0 ? '增加' : '减少'}${Math.abs(c.newFormalResultsChange)}条；达到线索条件${c.reachConditionCount}条｜关注结果${c.followUpCount}条`}
          href="/monitoring-results"
          extra={{ resultType: 'formal' }}
          onClick={drill}
          note={h.hasImpact ? '统计可能不完整' : undefined}
        />
        <MetricCard
          label="新增异常行为线索"
          value={`${c.newClues}条`}
          subtitle={`系统监测：${c.newCluesSystem}条｜其他来源：${c.newCluesOther}条`}
          href="/clues"
          extra={{ tab: 'active' }}
          onClick={drill}
        />
        <MetricCard
          label="当前在办线索"
          value={`${c.activeClues}条`}
          subtitle={`待核实${c.pendingVerify}条｜核实中${c.verifying}条｜其他阶段${c.otherStage}条`}
          href="/clues"
          extra={{ tab: 'active' }}
          onClick={drill}
        />
        <MetricCard
          label="临期和超期事项"
          value={`临期${c.nearingDeadline} 超期${c.overdue}`}
          subtitle={`即将到期${c.nearingDeadline}条｜已超期${c.overdue}条`}
          href="/clues"
          extra={{ tab: 'active', deadlineStatus: c.overdue > 0 ? '已超期' : '临期' }}
          onClick={drill}
          variant={c.overdue > 0 ? 'danger' : c.nearingDeadline > 0 ? 'warning' : 'normal'}
        />
        <MetricCard
          label="涉及市场主体"
          value={`${c.involvedEntities}家`}
          subtitle={`存在在办线索${c.entitiesWithActiveClues}家｜涉及多场景${c.entitiesWithMultiScenarios}家`}
          href="/market-entities"
          onClick={drill}
        />
      </div>

      {/* 当前需要关注 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">当前需要关注</CardTitle>
          <p className="text-xs text-gray-500">按办理优先级排序：超期 → 临期 → 正式严重预警 → 数据更新待重新核实 → 新生成未核实 → 暂不可监测</p>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {view.attentionItems.map((item, i) => (
            <div key={`${item.key}-${i}`} className="flex items-start gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <span className="text-lg font-bold text-yellow-700 mt-0.5 w-5 shrink-0">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-900">{item.text}</div>
                <div className="text-xs text-gray-500 mt-0.5">{item.detail}</div>
              </div>
              <Link href={item.link} className="text-xs text-blue-600 hover:underline shrink-0 whitespace-nowrap mt-1">
                {item.linkText} →
              </Link>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* 趋势 + 办理情况 */}
      <div className="grid grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">监测发现变化</CardTitle>
            <p className="text-xs text-gray-500">单位：条（{timeRange} 当期新增，不混合累计）</p>
          </CardHeader>
          <CardContent>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={view.trend} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="results" name="正式风险监测结果" fill="#3b82f6" radius={[3, 3, 0, 0]} onClick={(d) => drill('/monitoring-results', { resultType: 'formal', dateFrom: String(d?.date).slice(0, 10), dateTo: String(d?.date).slice(0, 10) })} />
                  <Bar dataKey="clues" name="新增异常行为线索" fill="#fb923c" radius={[3, 3, 0, 0]} onClick={(d) => drill('/clues', { tab: 'active', dateFrom: String(d?.date).slice(0, 10), dateTo: String(d?.date).slice(0, 10) })} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              {timeRange}正式风险监测结果共{c.newFormalResults}条，新增异常行为线索{c.newClues}条。点击柱形可下钻至对应日期。
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">异常行为线索办理情况</CardTitle>
            <p className="text-xs text-gray-500">单位：条（在办存量，按办理阶段分布）</p>
          </CardHeader>
          <CardContent>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={view.clueStages} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                  <YAxis type="category" dataKey="label" width={90} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="线索数" fill="#6366f1" radius={[0, 3, 3, 0]} onClick={(d) => drill('/clues', { tab: 'active', clueStage: String(d?.label) })} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-4 mt-2 text-xs text-gray-500">
              <span>办理期限：正常{view.deadlineInfo.normal}｜临期{view.deadlineInfo.nearing}｜超期{view.deadlineInfo.overdue}</span>
              <span>正式监测等级（适用线索{view.levelInfo.applicableTotal}条）：一般{view.levelInfo.general}｜严重{view.levelInfo.serious}</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              仅统计规则正式定义一般/严重等级的线索；其他线索按场景办理阶段管理，不纳入等级统计。
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 风险域与场景分布 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">监测结果与线索分布</CardTitle>
          <p className="text-xs text-gray-500">单位：条（{timeRange}正式结果与在办线索，按风险域）</p>
        </CardHeader>
        <CardContent>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={view.distribution} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                <YAxis type="category" dataKey="domain" width={120} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="resultCount" name="正式风险监测结果" fill="#3b82f6" radius={[0, 3, 3, 0]} onClick={(d) => drill('/monitoring-results', { resultType: 'formal', riskDomain: String(d?.domain) })} />
                <Bar dataKey="clueCount" name="在办线索" fill="#fb923c" radius={[0, 3, 3, 0]} onClick={(d) => drill('/clues', { tab: 'active', riskDomain: String(d?.domain) })} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            {view.distribution.length > 0
              ? `${timeRange}风险监测结果主要集中在“${view.distribution[0].domain}”类场景，占当前正式结果的大多数。点击柱形可下钻查看该风险域结果或线索。`
              : '当前筛选条件下暂无分布数据。'}
          </p>
          <Link href="/scenarios" className="text-xs text-blue-600 hover:underline mt-1 inline-block">查看全部风险监测场景 →</Link>
        </CardContent>
      </Card>

      {/* 优先办理线索 + 近期涉及主体 */}
      <div className="grid grid-cols-2 gap-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">优先办理线索</CardTitle>
            <Link href="/clues?tab=active" className="text-xs text-blue-600 hover:underline">查看全部</Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {view.priorityClues.map(cl => (
                <Link key={cl.id} href={`/clues/${cl.id}`} className="block p-2.5 border rounded hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-900">{cl.id} {cl.entity}</span>
                    <Badge variant="outline" className="text-[10px]">{cl.stage}</Badge>
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-[10px] text-gray-500 flex-wrap">
                    <span>{cl.scenario}</span>
                    <span>|</span>
                    <span>{cl.level}</span>
                    <span>|</span>
                    <span className={cl.deadlineStatus === '已超期' ? 'text-red-600 font-medium' : cl.deadlineStatus === '临期' ? 'text-yellow-600 font-medium' : ''}>{cl.deadline}到期</span>
                  </div>
                  <p className="text-[10px] text-gray-400 mt-0.5">{cl.reason}</p>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">近期涉及主体</CardTitle>
            <Link href="/market-entities" className="text-xs text-blue-600 hover:underline">查看全部</Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {view.recentEntities.map(e => (
                <Link key={e.id} href={`/market-entities/${e.id}`} className="block p-2.5 border rounded hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-900">{e.name}</span>
                    <span className="text-[10px] text-gray-400">{e.type}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-[10px] text-gray-500">
                    <span>结果{e.resultCount}条</span>
                    <span>场景{e.scenarios}个</span>
                    {e.clueCount > 0 && <span className="text-orange-600">在办线索{e.clueCount}条</span>}
                  </div>
                  <p className="text-[10px] text-gray-400 mt-0.5">{e.summary}</p>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 监测运行影响 */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">监测运行影响</CardTitle>
          <Link href="/data-operations" className="text-xs text-blue-600 hover:underline">查看数据运行监测</Link>
        </CardHeader>
        <CardContent>
          <div className="divide-y">
            {view.dataIssues.length === 0 && <p className="text-sm text-gray-400 py-2">当前未发现影响风险监测业务的数据或运行问题。</p>}
            {view.dataIssues.map(issue => (
              <Link key={issue.id} href={`/data-operations?issueId=${issue.id}`} className="flex items-center justify-between py-2 first:pt-0 hover:bg-gray-50">
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium text-gray-800">{issue.summary}</span>
                  <div className="text-xs text-gray-500 mt-0.5">
                    影响场景：{issue.affectedScenarios}｜待形成或待重算结果：{issue.pendingRecalc}条{issue.affectsClue ? '｜影响在办线索' : ''}
                  </div>
                </div>
                <Badge variant="secondary" className="text-[10px] shrink-0 ml-2">{issue.status}</Badge>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function MetricCard({
  label,
  value,
  subtitle,
  href,
  extra,
  onClick,
  variant = 'normal',
  note,
}: {
  label: string
  value: string
  subtitle: string
  href: string
  extra?: Record<string, string>
  onClick: (href: string, extra?: Record<string, string>) => void
  variant?: 'normal' | 'warning' | 'danger'
  note?: string
}) {
  const borders = { normal: 'border-gray-200', warning: 'border-yellow-400', danger: 'border-red-400' }
  return (
    <button
      onClick={() => onClick(href, extra)}
      className={`bg-white rounded-lg border ${borders[variant]} p-4 hover:shadow-sm transition-shadow block text-left w-full`}
    >
      <div className="flex items-center gap-1 text-xs text-gray-500">
        {label}
        {note && <Badge className="text-[9px] bg-amber-100 text-amber-800">统计可能不完整</Badge>}
      </div>
      <div className="text-2xl font-bold text-gray-900 mt-1">{value}</div>
      <div className="text-[10px] text-gray-400 mt-1">{subtitle}</div>
    </button>
  )
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-400">正在加载风险监测驾驶舱…</div>}>
      <DashboardView />
    </Suspense>
  )
}
