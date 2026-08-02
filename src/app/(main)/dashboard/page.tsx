'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle } from 'lucide-react'
import Link from 'next/link'

// Deterministic prototype data
const DASHBOARD_DATA = {
  dataUpdateTime: '2026年8月2日 18:00',
  lastCalcTime: '2026-08-02 18:10',
  scenarioRunSummary: { total: 18, normal: 16, affected: 2, unmonitorable: 0 },
  newFormalResults: 42,
  newFormalResultsChange: 8,
  newClues: 5,
  newCluesSystem: 4,
  newCluesOther: 1,
  activeClues: 18,
  verifyingCount: 7,
  pendingVerify: 6,
  otherStage: 5,
  nearingDeadline: 4,
  overdue: 2,
  involvedEntities: 32,
  entitiesWithActiveClues: 8,
  entitiesMultiScenario: 6,
  attentionItems: [
    { id: 1, text: '2条异常行为线索已经超期', detail: '1条处于事实核实阶段，1条处于分类处置阶段', link: '/clues?deadlineStatus=overdue', linkText: '查看超期线索' },
    { id: 2, text: 'R6-S05新增1条严重预警线索', detail: '某接口凭证短时间高频访问并发生权限范围外请求，当前处于事实核实阶段', link: '/clues?monitoringLevel=严重', linkText: '查看线索' },
    { id: 3, text: 'R3-S01因市场均价延迟暂不可监测', detail: '现货市场成交均价延迟，8月2日相关价格偏离结果尚未形成', link: '/data-operations', linkText: '查看问题' },
    { id: 4, text: 'R2-S10近7天结果增加，涉及6家主体', detail: '共形成12条正式结果，其中2条已生成异常行为线索', link: '/scenarios/R2-S10', linkText: '查看场景' },
  ],
  scenarioDistribution: [
    { domain: '交易申报与达成', resultCount: 24, clueCount: 3, entityCount: 18 },
    { domain: '成交与出清', resultCount: 11, clueCount: 1, entityCount: 9 },
    { domain: '技术访问与系统安全', resultCount: 7, clueCount: 1, entityCount: 5 },
  ],
  priorityClues: [
    { id: 'XS-20260802-0003', entity: '陕西示范能源一公司', scenario: 'R2-S10', level: '一般', stage: '核实中', deadline: '2026-08-05', reason: '等待主体说明中' },
    { id: 'XS-20260728-0006', entity: 'API技术服务主体A', scenario: 'R6-S05', level: '严重', stage: '核实中', deadline: '2026-07-30', reason: '已超期3个工作日' },
    { id: 'XS-20260801-0011', entity: '陕西示范能源一公司、陕西示范能源二公司', scenario: 'R2-S03', level: '重复发生', stage: '待认定', deadline: '2026-08-03', reason: '即将到期' },
    { id: 'XS-20260730-0008', entity: '西北示范售电公司', scenario: 'R3-S08', level: '待影响核查', stage: '处置中', deadline: '2026-08-08', reason: '待完成整改' },
    { id: 'XS-20260725-0001', entity: '关中示范电力用户一', scenario: 'R2-S14', level: '无', stage: '待核实', deadline: '2026-08-10', reason: '新生成待分派' },
  ],
  recentEntities: [
    { name: '陕西示范能源一公司', type: '发电企业', resultCount: 3, scenarios: 2, clueCount: 1, summary: '近7天涉及关门前撤回和成交价格偏离2个场景' },
    { name: '西北示范售电公司', type: '售电公司', resultCount: 2, scenarios: 1, clueCount: 0, summary: '申报修改次数较自身近30日平均水平有所增加' },
    { name: 'API技术服务主体A', type: '技术服务主体', resultCount: 2, scenarios: 1, clueCount: 1, summary: '1条访问异常相关线索处于事实核实阶段' },
  ],
  dataIssues: [
    { summary: '现货市场均价延迟', impact: 'R3-S01暂不可监测，24条结果尚未形成', status: '处理中' },
    { summary: '历史成交记录修正', impact: '6条结果待重算，1条线索待复核', status: '重算中' },
    { summary: '12个账号未关联主体', impact: 'R2-S02、R6-S05部分受影响', status: '待处理' },
  ],
}

export default function DashboardPage() {
  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div>
        <h1 className="text-xl font-bold text-gray-900">风险监测驾驶舱</h1>
        <p className="text-sm text-gray-500 mt-0.5">汇总市场监测发现、异常行为线索、办理进展和监测运行情况</p>
      </div>

      {/* Scope & Time */}
      <div className="flex items-center gap-3 text-xs text-gray-500 flex-wrap">
        <span>业务数据更新至：{DASHBOARD_DATA.dataUpdateTime}</span>
        <span>｜</span>
        <span>最近一次场景计算：{DASHBOARD_DATA.lastCalcTime}</span>
        <span>｜</span>
        <span className="font-medium">统计范围：近7天</span>
      </div>

      {/* Monitoring Health */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 text-sm text-blue-800">
        {DASHBOARD_DATA.scenarioRunSummary.affected > 0 ? (
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            <span>
              当前{DASHBOARD_DATA.scenarioRunSummary.normal}个场景正常运行，{DASHBOARD_DATA.scenarioRunSummary.affected}个场景部分受影响。部分结果可能不完整。
            </span>
            <Link href="/data-operations" className="underline ml-2 text-blue-600">查看运行问题</Link>
          </div>
        ) : (
          <span>{DASHBOARD_DATA.scenarioRunSummary.total}个风险监测场景均正常运行，当前数据更新至18:00。</span>
        )}
      </div>

      {/* Summary Text */}
      <p className="text-sm text-gray-600 bg-white rounded-lg border px-4 py-2.5">
        近7天形成{DASHBOARD_DATA.newFormalResults}条正式风险监测结果，其中{DASHBOARD_DATA.newClues}条形成异常行为线索。
        当前{DASHBOARD_DATA.activeClues}条线索在办，{DASHBOARD_DATA.overdue}条已超期；R3-S01受数据延迟影响。
      </p>

      {/* Core Metrics */}
      <div className="grid grid-cols-5 gap-4">
        <MetricCard
          label="新增风险监测结果"
          value={`${DASHBOARD_DATA.newFormalResults}条`}
          subtitle={`较前7天增加${DASHBOARD_DATA.newFormalResultsChange}条；达到线索条件5条`}
          href="/monitoring-results"
        />
        <MetricCard
          label="新增异常行为线索"
          value={`${DASHBOARD_DATA.newClues}条`}
          subtitle={`系统监测：${DASHBOARD_DATA.newCluesSystem}条；监管转办：${DASHBOARD_DATA.newCluesOther}条`}
          href="/clues"
        />
        <MetricCard
          label="当前在办线索"
          value={`${DASHBOARD_DATA.activeClues}条`}
          subtitle={`待核实${DASHBOARD_DATA.pendingVerify}条｜核实中${DASHBOARD_DATA.verifyingCount}条`}
          href="/clues"
        />
        <MetricCard
          label="办理期限"
          value={`临期${DASHBOARD_DATA.nearingDeadline} 超期${DASHBOARD_DATA.overdue}`}
          subtitle="即将到期4条｜已超期2条"
          href="/clues?deadlineStatus=overdue"
          variant="warning"
        />
        <MetricCard
          label="涉及市场主体"
          value={`${DASHBOARD_DATA.involvedEntities}家`}
          subtitle={`存在在办线索${DASHBOARD_DATA.entitiesWithActiveClues}家｜多场景${DASHBOARD_DATA.entitiesMultiScenario}家`}
          href="/market-entities"
        />
      </div>

      {/* Attention Items */}
      <Card>
        <CardHeader><CardTitle className="text-base">当前需要关注</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {DASHBOARD_DATA.attentionItems.map((item) => (
            <div key={item.id} className="flex items-start gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <span className="text-lg font-bold text-yellow-700 mt-0.5 w-5 shrink-0">{item.id}</span>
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

      {/* Charts Row */}
      <div className="grid grid-cols-2 gap-5">
        {/* Trend */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">监测发现变化</CardTitle>
            <p className="text-xs text-gray-500">近7天正式风险监测结果与异常行为线索新增数量</p>
          </CardHeader>
          <CardContent>
            <div className="h-40 flex items-end gap-6 px-4">
              {[
                { day: '7/27', results: 4, clues: 0 },
                { day: '7/28', results: 5, clues: 1 },
                { day: '7/29', results: 3, clues: 0 },
                { day: '7/30', results: 6, clues: 1 },
                { day: '7/31', results: 7, clues: 1 },
                { day: '8/01', results: 5, clues: 0 },
                { day: '8/02', results: 12, clues: 2 },
              ].map((d) => (
                <div key={d.day} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full flex flex-col items-center gap-0.5">
                    <div className="w-full bg-blue-200 rounded-t" style={{ height: `${d.results * 8}px` }} title={`结果${d.results}`} />
                    <div className="w-full bg-orange-300 rounded-t" style={{ height: `${d.clues * 10}px` }} title={`线索${d.clues}`} />
                  </div>
                  <span className="text-[10px] text-gray-400">{d.day}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-center gap-4 mt-2 text-xs text-gray-500">
              <span className="flex items-center gap-1"><span className="w-3 h-2 bg-blue-200 inline-block" /> 正式结果 42条</span>
              <span className="flex items-center gap-1"><span className="w-3 h-2 bg-orange-300 inline-block" /> 新增线索 5条</span>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              近7天正式风险监测结果共{DASHBOARD_DATA.newFormalResults}条，8月2日数量最高；新增异常行为线索{DASHBOARD_DATA.newClues}条，主要来自R2-S10和R6-S05。
            </p>
          </CardContent>
        </Card>

        {/* Clue Status */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">异常行为线索办理情况</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { label: '待核实', count: 6, width: '40%', color: 'bg-blue-400' },
                { label: '核实中', count: 7, width: '47%', color: 'bg-blue-500' },
                { label: '待认定', count: 2, width: '13%', color: 'bg-yellow-500' },
                { label: '已认定待处置', count: 1, width: '7%', color: 'bg-orange-400' },
                { label: '处置中', count: 2, width: '13%', color: 'bg-orange-500' },
              ].map((s) => (
                <div key={s.label} className="flex items-center gap-3">
                  <span className="text-xs text-gray-600 w-20">{s.label}</span>
                  <div className="flex-1 h-5 bg-gray-100 rounded">
                    <div className={`h-full ${s.color} rounded`} style={{ width: s.width }} />
                  </div>
                  <span className="text-xs font-medium w-6">{s.count}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-4 mt-3 text-xs text-gray-500">
              <span>临期{DASHBOARD_DATA.nearingDeadline}条</span>
              <span>超期{DASHBOARD_DATA.overdue}条</span>
              <span>一般3条 <span className="text-gray-400">|</span> 严重1条（适用线索）</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Distribution Row */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">监测结果与线索分布</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {DASHBOARD_DATA.scenarioDistribution.map((d) => (
              <div key={d.domain} className="flex items-center gap-3">
                <span className="text-xs text-gray-600 w-28">{d.domain}</span>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-gray-400 w-8">结果{d.resultCount}</span>
                    <div className="flex-1 h-3 bg-gray-100 rounded">
                      <div className="h-full bg-blue-300 rounded" style={{ width: `${(d.resultCount / 24) * 100}%` }} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-gray-400 w-8">线索{d.clueCount}</span>
                    <div className="flex-1 h-3 bg-gray-100 rounded">
                      <div className="h-full bg-orange-300 rounded" style={{ width: `${(d.clueCount / 3) * 100}%` }} />
                    </div>
                  </div>
                </div>
                <span className="text-[10px] text-gray-400 w-16">涉及主体{d.entityCount}家</span>
              </div>
            ))}
          </div>
          <Link href="/scenarios" className="text-xs text-blue-600 hover:underline mt-3 inline-block">
            查看全部风险监测场景 →
          </Link>
        </CardContent>
      </Card>

      {/* Bottom Row */}
      <div className="grid grid-cols-2 gap-5">
        {/* Priority Clues */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">优先办理线索</CardTitle>
            <Link href="/clues" className="text-xs text-blue-600 hover:underline">查看全部</Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {DASHBOARD_DATA.priorityClues.map((c) => (
                <Link key={c.id} href={`/clues/${c.id}`} className="block p-2.5 border rounded hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-900">{c.id} {c.entity}</span>
                    <Badge variant="outline" className="text-[10px]">{c.stage}</Badge>
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-[10px] text-gray-500">
                    <span>{c.scenario}</span>
                    <span>|</span>
                    <span>{c.level}</span>
                    <span>|</span>
                    <span>{c.deadline}到期</span>
                  </div>
                  <p className="text-[10px] text-gray-400 mt-0.5">{c.reason}</p>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Entities */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">近期涉及主体</CardTitle>
            <Link href="/market-entities" className="text-xs text-blue-600 hover:underline">查看全部</Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {DASHBOARD_DATA.recentEntities.map((e, i) => (
                <Link key={i} href="/market-entities/ENT-0001" className="block p-2.5 border rounded hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-900">{e.name}</span>
                    <span className="text-[10px] text-gray-400">{e.type}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-[10px] text-gray-500">
                    <span>结果{e.resultCount}条</span>
                    <span>场景{e.scenarios}个</span>
                    {e.clueCount > 0 && <span className="text-orange-600">线索{e.clueCount}条</span>}
                  </div>
                  <p className="text-[10px] text-gray-400 mt-0.5">{e.summary}</p>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Data Issues */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">监测运行影响</CardTitle>
          <Link href="/data-operations" className="text-xs text-blue-600 hover:underline">查看数据运行监测</Link>
        </CardHeader>
        <CardContent>
          <div className="divide-y">
            {DASHBOARD_DATA.dataIssues.map((issue, i) => (
              <div key={i} className="flex items-center justify-between py-2 first:pt-0">
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium text-gray-800">{issue.summary}</span>
                  <span className="text-xs text-gray-500 ml-3">{issue.impact}</span>
                </div>
                <Badge variant="secondary" className="text-[10px] shrink-0 ml-2">{issue.status}</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function MetricCard({ label, value, subtitle, href, variant = 'normal' }: {
  label: string
  value: string
  subtitle: string
  href: string
  variant?: 'normal' | 'warning' | 'danger'
}) {
  const borders = { normal: 'border-gray-200', warning: 'border-yellow-400', danger: 'border-red-400' }
  return (
    <Link href={href} className={`bg-white rounded-lg border ${borders[variant]} p-4 hover:shadow-sm transition-shadow block`}>
      <div className="text-xs text-gray-500">{label}</div>
      <div className="text-2xl font-bold text-gray-900 mt-1">{value}</div>
      <div className="text-[10px] text-gray-400 mt-1">{subtitle}</div>
    </Link>
  )
}
