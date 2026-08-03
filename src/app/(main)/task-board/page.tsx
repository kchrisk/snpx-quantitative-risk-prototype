import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowRight, ClipboardList } from 'lucide-react'
import {
  getTaskBoardStats,
  getPriorityTaskItems,
  getStageDistribution,
  getDeadlineBreakdown,
  getReverifyClueCount,
  getCluePriorityReason,
  getWarningItems,
  getSceneHandlingDistribution,
  getEntityHandlingDistribution,
  getRecentHandlingProgress,
} from '@/mocks'
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb'
import { StatusBanner } from '@/components/common/StatusBanner'
import { CompactStatCard } from '@/components/common/CompactStatCard'

const stageColors: Record<string, string> = {
  待核实: 'bg-blue-100 text-blue-800',
  核实中: 'bg-yellow-100 text-yellow-800',
  待认定: 'bg-orange-100 text-orange-800',
  已认定待处置: 'bg-purple-100 text-purple-800',
  处置中: 'bg-red-100 text-red-800',
}

export default function TaskBoardPage() {
  const stats = getTaskBoardStats()
  const deadline = getDeadlineBreakdown()
  const reverifyCount = getReverifyClueCount()
  const priorityItems = getPriorityTaskItems(5)
  const stageDistribution = getStageDistribution()
  const warningItems = getWarningItems()
  const sceneDistribution = getSceneHandlingDistribution()
  const entityDistribution = getEntityHandlingDistribution()
  const recentProgress = getRecentHandlingProgress()

  let banner: { text: string; href: string; linkText: string; tone: 'ok' | 'warning' | 'danger' | 'info' }
  if (deadline.overdue > 0) {
    banner = {
      text: `当前有${deadline.overdue}条线索已经超期，分别处于不同办理阶段，需优先推进。`,
      href: '/clues?tab=active&deadlineStatus=已超期',
      linkText: '查看超期线索',
      tone: 'danger',
    }
  } else if (deadline.nearing > 0) {
    banner = {
      text: `当前有${deadline.nearing}条线索即将到期，请优先推进事实核实和待认定事项。`,
      href: '/clues?tab=active&deadlineStatus=临期',
      linkText: '查看临期线索',
      tone: 'warning',
    }
  } else if (reverifyCount > 0) {
    banner = {
      text: `${reverifyCount}条在办线索因来源数据更新需要重新核实。`,
      href: '/clues?tab=active',
      linkText: '查看待复核事项',
      tone: 'warning',
    }
  } else {
    banner = {
      text: `当前办理总体正常，${stats.inProgressCount}条线索在办，无超期事项。`,
      href: '/clues?tab=active',
      linkText: '查看全部在办线索',
      tone: 'ok',
    }
  }

  return (
    <div className="space-y-5">
      <PageBreadcrumb />

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">业务办理看板</h1>
          <p className="text-sm text-gray-500 mt-0.5">汇总异常行为线索从核实、认定到处置的总体办理情况，找到需要优先推进的事项</p>
        </div>
        <Link
          href="/clues?tab=active"
          className="inline-flex items-center gap-1.5 bg-blue-600 text-white text-sm px-4 py-2 rounded hover:bg-blue-700 shrink-0"
        >
          <ClipboardList className="h-4 w-4" />
          查看线索工作台
        </Link>
      </div>

      {/* 当前办理状态 */}
      <StatusBanner text={banner.text} tone={banner.tone} href={banner.href} linkText={banner.linkText} />

      {/* 四个核心数字 */}
      <div className="grid grid-cols-4 gap-4">
        <CompactStatCard
          label="当前在办线索"
          value={`${stats.inProgressCount}条`}
          subtitle={`待核实${stats.pendingVerifyCount}｜核实中${stats.inVerificationCount}｜其他阶段${otherStageText(stats)}`}
          href="/clues"
          query="?tab=active"
        />
        <CompactStatCard
          label="事实核实"
          value={`${stats.verifyingCount}条`}
          subtitle={`待核实${stats.pendingVerifyCount}｜核实中${stats.inVerificationCount}`}
          href="/clues"
          query="?tab=active"
        />
        <CompactStatCard
          label="待认定"
          value={`${stats.pendingRecognitionCount}条`}
          subtitle="已完成主要事实核实，等待形成认定意见"
          tone="orange"
          href="/clues"
          query="?tab=active&clueStage=待认定"
        />
        <CompactStatCard
          label="预警与处置"
          value={`${stats.warningDisposalCount}条`}
          subtitle={`已认定待处置${stats.pendingDisposalCount}条｜处置中${stats.inDisposalCount}条`}
          tone="purple"
          href="/warning-disposition"
        />
      </div>

      {/* 优先办理事项 */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">优先办理事项</CardTitle>
          <Link href="/clues?tab=active" className="text-xs text-blue-600 hover:underline">查看全部在办线索 →</Link>
        </CardHeader>
        <CardContent className="space-y-2">
          {priorityItems.length === 0 && (
            <p className="text-sm text-gray-400 py-4">当前无在办异常行为线索。</p>
          )}
          {priorityItems.map(item => (
            <Link
              key={item.id}
              href={`/clues/${item.id}?from=task-board`}
              className="block border rounded-lg p-3 hover:bg-gray-50"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-gray-900">
                  <span className="font-mono text-xs text-gray-500 mr-2">{item.id}</span>
                  {item.factSummary}
                </span>
                <Badge className={`text-[10px] shrink-0 ${stageColors[item.stage] ?? 'bg-gray-100 text-gray-600'}`}>{item.stage}</Badge>
              </div>
              <div className="flex items-center gap-2 mt-1.5 text-[10px] text-gray-500 flex-wrap">
                <span>主体：{item.entityName}</span>
                <span>|</span>
                <span>场景：{item.scenarioName}</span>
                <span>|</span>
                <span className={item.deadlineStatus === '已超期' ? 'text-red-600 font-medium' : item.deadlineStatus === '临期' ? 'text-yellow-600 font-medium' : ''}>
                  期限：{item.deadline}（{item.deadlineStatus}）
                </span>
                <span>|</span>
                <span className="text-orange-600 font-medium">{getCluePriorityReason(item)}</span>
              </div>
              <p className="text-[10px] text-gray-400 mt-1">{item.latestProgress}</p>
              <span className="text-xs text-blue-600 hover:underline mt-1 inline-flex items-center gap-1">
                查看详情 <ArrowRight className="h-3 w-3" />
              </span>
            </Link>
          ))}
        </CardContent>
      </Card>

      {/* 办理阶段、期限、预警与处置概况 */}
      <div className="grid grid-cols-3 gap-5">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">办理阶段概况</CardTitle>
            <p className="text-xs text-gray-500">在办存量，按办理阶段</p>
          </CardHeader>
          <CardContent className="space-y-2">
            {stageDistribution.length === 0 && <p className="text-sm text-gray-400">当前无在办线索。</p>}
            {stageDistribution.map(s => (
              <div key={s.stage} className="flex items-center gap-2 text-xs">
                <span className="w-16 text-gray-600">{s.stage}</span>
                <div className="flex-1 h-2 bg-gray-100 rounded overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded"
                    style={{ width: `${Math.max(8, (s.count / Math.max(1, stageDistribution[0].count)) * 100)}%` }}
                  />
                </div>
                <span className="w-8 text-right text-gray-700">{s.count}条</span>
              </div>
            ))}
            <p className="text-[10px] text-gray-400 pt-1">
              当前在办事项主要集中在{stageDistribution[0]?.stage ?? '—'}阶段，该分布只反映办理阶段，不代表认定转化率。
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">办理期限情况</CardTitle>
            <p className="text-xs text-gray-500">当前在办事项的到期情况</p>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex items-center justify-between border rounded p-2">
              <span className="text-gray-600">在办理期限内</span>
              <span className="font-medium">{deadline.normal}条</span>
            </div>
            <div className="flex items-center justify-between border rounded p-2">
              <span className="text-yellow-700">即将到期</span>
              <span className="font-medium">{deadline.nearing}条</span>
            </div>
            <div className="flex items-center justify-between border rounded p-2">
              <span className="text-red-700">已经超期</span>
              <span className="font-medium">{deadline.overdue}条</span>
            </div>
            {deadline.overdue === 0 && deadline.nearing === 0 && (
              <p className="text-xs text-gray-400">当前所有在办事项均在办理期限内。</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">预警与处置概况</CardTitle>
            <Link href="/warning-disposition" className="text-xs text-blue-600 hover:underline">查看预警处置 →</Link>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex items-center justify-between border rounded p-2">
              <span className="text-gray-600">正式一般预警</span>
              <span className="font-medium">{warningItems.filter(c => c.monitoringLevel === '一般').length}条</span>
            </div>
            <div className="flex items-center justify-between border rounded p-2">
              <span className="text-red-700">正式严重预警</span>
              <span className="font-medium">{warningItems.filter(c => c.monitoringLevel === '严重').length}条</span>
            </div>
            <div className="flex items-center justify-between border rounded p-2">
              <span className="text-gray-600">已认定待处置</span>
              <span className="font-medium">{stats.pendingDisposalCount}条</span>
            </div>
            <div className="flex items-center justify-between border rounded p-2">
              <span className="text-gray-600">处置执行中</span>
              <span className="font-medium">{stats.inDisposalCount}条</span>
            </div>
            <p className="text-[10px] text-gray-400">正式预警等级仅用于办理优先级排序，不等于异常行为认定。</p>
          </CardContent>
        </Card>
      </div>

      {/* 场景办理分布 + 主体办理分布 */}
      <div className="grid grid-cols-2 gap-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">场景办理分布</CardTitle>
            <Link href="/clues?tab=active" className="text-xs text-blue-600 hover:underline">查看全部线索 →</Link>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {sceneDistribution.length === 0 && <p className="text-sm text-gray-400">当前无在办线索。</p>}
            {sceneDistribution.map(s => (
              <Link key={s.scenarioId} href={`/clues?tab=active&scenarioId=${s.scenarioId}`} className="block border rounded p-2 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-800">{s.scenarioId}</span>
                  <span className="text-gray-500">在办{s.activeCount}条</span>
                </div>
                <div className="text-[10px] text-gray-400 mt-0.5">
                  {s.scenarioName}｜当前主要阶段：{s.primaryStage}
                  {s.overdueCount > 0 && <span className="text-red-600">｜超期{s.overdueCount}</span>}
                  {s.severeCount > 0 && <span className="text-red-600">｜严重预警{s.severeCount}</span>}
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">涉及主体办理情况</CardTitle>
            <Link href="/market-entities?tab=focus" className="text-xs text-blue-600 hover:underline">查看重点主体监测 →</Link>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {entityDistribution.length === 0 && <p className="text-sm text-gray-400">当前无需要突出展示的涉及主体。</p>}
            {entityDistribution.map(e => (
              <Link key={e.entityId} href={`/market-entities/${e.entityId}?from=task-board`} className="block border rounded p-2 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-800">{e.entityName}</span>
                  <span className="text-gray-500">在办{e.activeCount}条</span>
                </div>
                <div className="text-[10px] text-gray-400 mt-0.5">
                  涉及{e.scenarioCount}个场景｜期限：{e.deadlineNote}｜预警：{e.warningNote}
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* 最近办理进展 */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">最近办理进展</CardTitle>
          <Link href="/clues?tab=active" className="text-xs text-blue-600 hover:underline">查看全部线索进展 →</Link>
        </CardHeader>
        <CardContent className="divide-y">
          {recentProgress.length === 0 && <p className="text-sm text-gray-400 py-2">暂无办理进展记录。</p>}
          {recentProgress.map((p, i) => (
            <Link key={`${p.clueId}-${i}`} href={`/clues/${p.clueId}?from=task-board`} className="flex items-center gap-3 py-2 first:pt-0 hover:bg-gray-50">
              <span className="text-[10px] text-gray-400 shrink-0 w-20">{p.time}</span>
              <span className="font-mono text-[10px] text-gray-500 shrink-0">{p.clueId}</span>
              <span className="text-xs text-gray-600">{p.text}</span>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

function otherStageText(stats: ReturnType<typeof getTaskBoardStats>): string {
  const other = stats.inProgressCount - stats.pendingVerifyCount - stats.inVerificationCount
  return other < 0 ? '0' : `${other}`
}
