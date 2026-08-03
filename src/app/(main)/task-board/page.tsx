import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowRight, ClipboardList, ShieldAlert } from 'lucide-react'
import {
  getTaskBoardStats,
  getPriorityTaskItems,
  getStageDistribution,
  getDeadlineBreakdown,
  getReverifyClueCount,
  getCluePriorityReason,
  getWarningItems,
} from '@/mocks'
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb'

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

  let banner: { text: string; href: string; linkText: string }
  if (deadline.overdue > 0) {
    banner = {
      text: `当前有${deadline.overdue}条线索已经超期，需优先推进相关办理。`,
      href: '/clues?tab=active&deadlineStatus=已超期',
      linkText: '查看超期线索',
    }
  } else if (deadline.nearing > 0) {
    banner = {
      text: `当前有${deadline.nearing}条线索即将到期，请优先推进事实核实和待认定事项。`,
      href: '/clues?tab=active&deadlineStatus=临期',
      linkText: '查看临期线索',
    }
  } else if (reverifyCount > 0) {
    banner = {
      text: `${reverifyCount}条在办线索因来源数据更新需要重新核实。`,
      href: '/clues?tab=active',
      linkText: '查看待复核事项',
    }
  } else {
    banner = {
      text: `当前办理总体正常，${stats.inProgressCount}条线索在办，无超期事项。`,
      href: '/clues?tab=active',
      linkText: '查看全部在办线索',
    }
  }

  return (
    <div className="space-y-5">
      <PageBreadcrumb />

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">业务办理看板</h1>
          <p className="text-sm text-gray-500 mt-0.5">汇总异常行为线索从核实、认定到处置的总体办理情况</p>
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
      <div className={`rounded-lg px-4 py-2.5 text-sm flex items-center gap-2 ${deadline.overdue > 0 ? 'bg-red-50 border border-red-200 text-red-800' : 'bg-blue-50 border border-blue-200 text-blue-800'}`}>
        <span>{banner.text}</span>
        <Link href={banner.href} className="underline ml-auto shrink-0">{banner.linkText} →</Link>
      </div>

      {/* 四个核心数字 */}
      <div className="grid grid-cols-4 gap-4">
        <StatLinkCard
          label="当前在办线索"
          value={`${stats.inProgressCount}条`}
          subtitle={`待核实${stats.pendingVerifyCount}｜核实中${stats.inVerificationCount}｜其他阶段${otherStageText(stats)}`}
          href="/clues?tab=active"
        />
        <StatLinkCard
          label="事实核实"
          value={`${stats.verifyingCount}条`}
          subtitle={`待核实${stats.pendingVerifyCount}｜核实中${stats.inVerificationCount}`}
          href="/clues?tab=active"
        />
        <StatLinkCard
          label="待认定"
          value={`${stats.pendingRecognitionCount}条`}
          subtitle="已完成主要事实核实，等待形成认定意见"
          href="/clues?tab=active&clueStage=待认定"
        />
        <StatLinkCard
          label="预警与处置"
          value={`${stats.warningDisposalCount}条`}
          subtitle={`已认定待处置${stats.pendingDisposalCount}条｜处置中${stats.inDisposalCount}条`}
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
            <CardTitle className="text-base">办理阶段分布</CardTitle>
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
            <Link href="/warning-disposition" className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">
              <ShieldAlert className="h-3 w-3" /> 查看预警处置
            </Link>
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
    </div>
  )
}

function StatLinkCard({
  label,
  value,
  subtitle,
  href,
}: {
  label: string
  value: string
  subtitle: string
  href: string
}) {
  return (
    <Link href={href} className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-shadow block">
      <div className="text-xs text-gray-500">{label}</div>
      <div className="text-2xl font-bold text-gray-900 mt-1">{value}</div>
      <div className="text-[10px] text-gray-400 mt-1">{subtitle}</div>
    </Link>
  )
}

function otherStageText(stats: ReturnType<typeof getTaskBoardStats>): string {
  const other = stats.inProgressCount - stats.pendingVerifyCount - stats.inVerificationCount
  return other < 0 ? '0' : `${other}`
}
