'use client'

import { Suspense, useMemo, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ShieldCheck } from 'lucide-react'
import { parseListParams, updateParam } from '@/lib/search-params'
import {
  getWarningDispositionStats,
  getWarningItems,
  getDisposalItems,
  getCompletedDisposalItems,
  getTempProtectionClues,
} from '@/mocks'
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb'
import { RecognitionBadge } from '@/components/knowledge/knowledge-tabs'
import type { AbnormalBehaviorClue } from '@/domains/types'

const TABS = [
  { slug: 'warnings', label: '预警事项' },
  { slug: 'disposals', label: '处置事项' },
  { slug: 'completed', label: '已完成' },
] as const

type TabSlug = (typeof TABS)[number]['slug']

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
  一般: 'bg-yellow-100 text-yellow-800',
}
const disposalStatusColors: Record<string, string> = {
  待制定: 'bg-gray-100 text-gray-600',
  待审批: 'bg-gray-100 text-gray-600',
  待执行: 'bg-yellow-100 text-yellow-800',
  执行中: 'bg-blue-100 text-blue-800',
  待验证: 'bg-purple-100 text-purple-800',
  已完成: 'bg-green-100 text-green-800',
}

/** 预警处置 → 线索详情定位区域 */
function sectionForClue(c: Pick<AbnormalBehaviorClue, 'stage'>): string | undefined {
  if (c.stage === '待认定') return 'recognition'
  if (c.stage === '已认定待处置' || c.stage === '处置中') return 'disposal'
  if (c.stage === '已办结') return 'archive'
  return undefined
}

function detailHref(c: Pick<AbnormalBehaviorClue, 'id' | 'stage'>, tab: TabSlug): string {
  const section = sectionForClue(c)
  return `/clues/${c.id}?from=warning-disposition&backTab=${tab}${section ? `&section=${section}` : ''}`
}

function WarningDispositionView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useMemo(() => parseListParams(searchParams), [searchParams])

  const tabSlug: TabSlug = TABS.some(t => t.slug === params.tab)
    ? (params.tab as TabSlug)
    : 'warnings'

  const setParam = useCallback(
    (key: string, value?: string | null) => {
      router.replace(`/warning-disposition${updateParam(searchParams, key, value)}`, { scroll: false })
    },
    [router, searchParams],
  )

  const stats = getWarningDispositionStats()
  const warningItems = getWarningItems()
  const disposalItems = getDisposalItems()
  const completedItems = getCompletedDisposalItems()
  const tempProtectionClues = getTempProtectionClues()

  const overdueWarning = warningItems.filter(c => c.deadlineStatus === '已超期').length
  const overdueDisposal = disposalItems.filter(c => c.deadlineStatus === '已超期').length

  let banner: { text: string; tone: 'red' | 'yellow' | 'blue' }
  if (stats.severeCount > 0) {
    banner = {
      text: `当前有${stats.severeCount}条严重预警线索正在办理，尚未形成异常行为认定。`,
      tone: 'red',
    }
  } else if (overdueWarning + overdueDisposal > 0) {
    banner = {
      text: `当前有${overdueWarning + overdueDisposal}项预警或处置事项已经超期。`,
      tone: 'red',
    }
  } else if (stats.pendingDisposalCount > 0) {
    banner = {
      text: `当前有${stats.pendingDisposalCount}条线索已认定为异常行为，尚未登记处置措施。`,
      tone: 'yellow',
    }
  } else {
    banner = {
      text: '当前预警和处置事项均在正常办理期限内。',
      tone: 'blue',
    }
  }

  const bannerTone =
    banner.tone === 'red'
      ? 'bg-red-50 border-red-200 text-red-800'
      : banner.tone === 'yellow'
        ? 'bg-yellow-50 border-yellow-200 text-yellow-800'
        : 'bg-blue-50 border-blue-200 text-blue-800'

  return (
    <div className="space-y-5">
      <PageBreadcrumb />

      <div>
        <h1 className="text-xl font-bold text-gray-900">预警处置</h1>
        <p className="text-sm text-gray-500 mt-0.5">查看正式预警线索和分类处置执行情况</p>
      </div>

      <div className={`rounded-lg px-4 py-2.5 text-sm ${bannerTone}`}>
        {banner.text}
      </div>

      {/* 四个核心数字 */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          label="在办预警事项"
          value={`${stats.activeWarningCount}条`}
          subtitle={`一般${stats.generalCount}｜严重${stats.severeCount}。仅统计正式规则设置一般或严重等级的线索。`}
          onClick={() => setParam('tab', 'warnings')}
        />
        <StatCard
          label="严重预警"
          value={`${stats.severeCount}条`}
          subtitle="严重等级不等于已经认定异常行为。"
          onClick={() => setParam('tab', 'warnings')}
        />
        <StatCard
          label="待处置"
          value={`${stats.pendingDisposalCount}条`}
          subtitle="已认定，尚未登记正式处置措施。"
          onClick={() => setParam('tab', 'disposals')}
        />
        <StatCard
          label="处置执行"
          value={`${stats.inDisposalCount}条`}
          subtitle="处置执行中的事项。"
          onClick={() => setParam('tab', 'disposals')}
        />
      </div>

      {/* 页签 */}
      <div className="flex gap-0 border-b text-sm flex-wrap">
        {TABS.map(t => (
          <button
            key={t.slug}
            onClick={() => setParam('tab', t.slug)}
            className={`px-4 py-2 border-b-2 ${tabSlug === t.slug ? 'border-blue-600 text-blue-600 font-medium' : 'border-transparent text-gray-500'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tabSlug === 'warnings' && (
        <WarningsTab items={warningItems} onDrill={c => router.push(detailHref(c, tabSlug))} />
      )}
      {tabSlug === 'disposals' && (
        <DisposalsTab items={disposalItems} onDrill={c => router.push(detailHref(c, tabSlug))} />
      )}
      {tabSlug === 'completed' && (
        <CompletedTab items={completedItems} onDrill={c => router.push(detailHref(c, tabSlug))} />
      )}

      {/* 临时系统保护措施：与正式分类处置分开展示 */}
      {tempProtectionClues.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-gray-500" />
              临时系统保护措施
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-xs text-gray-500">
              以下为技术访问类场景中已登记的临时系统保护措施。临时保护措施不代表异常行为认定，也不属于正式分类处置。
            </p>
            {tempProtectionClues.map(c => (
              <div key={c.id} className="border rounded-lg p-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge className="text-[10px] bg-gray-100 text-gray-600">临时系统保护措施</Badge>
                  <span className="text-sm font-medium text-gray-900">{c.id} {c.entityName}</span>
                  <span className="text-xs text-gray-500">{c.scenarioName}</span>
                  <span className="text-xs text-gray-400 ml-auto">起始时间：{c.tempProtection?.startTime}</span>
                </div>
                <p className="text-xs text-gray-600 mt-1.5">{c.tempProtection?.reason}</p>
                <div className="mt-1 text-xs text-gray-500">
                  已登记措施：{c.tempProtection?.measures.join('、')}
                </div>
                <p className="text-[10px] text-gray-400 mt-1">{c.tempProtection?.note}</p>
                <Link
                  href={detailHref(c, tabSlug)}
                  className="text-xs text-blue-600 hover:underline mt-1 inline-block"
                >
                  查看线索详情 →
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <p className="text-[10px] text-gray-400">
        预警处置只展示具有正式一般/严重预警等级或已进入正式分类处置的异常行为线索，不建立独立预警对象。
      </p>
    </div>
  )
}

function StatCard({
  label,
  value,
  subtitle,
  onClick,
}: {
  label: string
  value: string
  subtitle: string
  onClick: () => void
}) {
  return (
    <button onClick={onClick} className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-shadow text-left">
      <div className="text-xs text-gray-500">{label}</div>
      <div className="text-2xl font-bold text-gray-900 mt-1">{value}</div>
      <div className="text-[10px] text-gray-400 mt-1">{subtitle}</div>
    </button>
  )
}

function WarningsTab({ items, onDrill }: { items: AbnormalBehaviorClue[]; onDrill: (c: AbnormalBehaviorClue) => void }) {
  return (
    <Card>
      <CardContent>
        {items.length === 0 && (
          <div className="py-10 text-center text-sm text-gray-400">
            当前无适用一般或严重预警等级的在办线索。其他不设置正式预警等级的线索仍在线索工作台办理。
          </div>
        )}
        {items.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>线索</TableHead>
                <TableHead>主体</TableHead>
                <TableHead>风险场景</TableHead>
                <TableHead>预警等级</TableHead>
                <TableHead>办理阶段</TableHead>
                <TableHead>认定状态</TableHead>
                <TableHead>期限</TableHead>
                <TableHead>最新进展</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map(c => (
                <TableRow key={c.id} className="hover:bg-gray-50">
                  <TableCell>
                    <button onClick={() => onDrill(c)} className="text-left">
                      <span className="text-sm font-medium text-gray-900">{c.factSummary.split('。')[0]}。</span>
                      <div className="text-[10px] text-gray-400">{c.id}</div>
                    </button>
                  </TableCell>
                  <TableCell className="text-xs">{c.entityName}</TableCell>
                  <TableCell className="text-xs max-w-[160px]">{c.scenarioName}</TableCell>
                  <TableCell>
                    <Badge className={`text-[10px] ${levelColors[c.monitoringLevel] ?? 'bg-gray-100 text-gray-600'}`}>{c.monitoringLevel}</Badge>
                  </TableCell>
                  <TableCell><Badge className={`text-[10px] ${stageColors[c.stage] ?? 'bg-gray-100 text-gray-600'}`}>{c.stage}</Badge></TableCell>
                  <TableCell className="text-xs">{c.recognitionResult}</TableCell>
                  <TableCell className="text-xs">
                    <span className={c.deadlineStatus === '已超期' ? 'text-red-600 font-medium' : c.deadlineStatus === '临期' ? 'text-yellow-600 font-medium' : ''}>
                      {c.deadline}（{c.deadlineStatus}）
                    </span>
                  </TableCell>
                  <TableCell className="text-xs max-w-[200px]"><span className="line-clamp-2">{c.latestProgress}</span></TableCell>
                  <TableCell><button onClick={() => onDrill(c)} className="text-xs text-blue-600 hover:underline whitespace-nowrap">查看详情</button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <p className="text-[10px] text-gray-400 mt-2">正式预警等级与认定状态相互独立，严重预警不等于已经认定异常行为。</p>
      </CardContent>
    </Card>
  )
}

function DisposalsTab({ items, onDrill }: { items: AbnormalBehaviorClue[]; onDrill: (c: AbnormalBehaviorClue) => void }) {
  return (
    <Card>
      <CardContent>
        {items.length === 0 && (
          <div className="py-10 text-center text-sm text-gray-400">
            当前无已认定待处置或处置中的事项。
          </div>
        )}
        {items.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>线索</TableHead>
                <TableHead>主体</TableHead>
                <TableHead>场景</TableHead>
                <TableHead>认定结果</TableHead>
                <TableHead>处置措施</TableHead>
                <TableHead>执行状态</TableHead>
                <TableHead>责任人</TableHead>
                <TableHead>完成期限</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map(c => (
                <TableRow key={c.id} className="hover:bg-gray-50">
                  <TableCell>
                    <button onClick={() => onDrill(c)} className="text-left">
                      <span className="text-sm font-medium text-gray-900">{c.factSummary.split('。')[0]}。</span>
                      <div className="text-[10px] text-gray-400">{c.id}</div>
                    </button>
                  </TableCell>
                  <TableCell className="text-xs">{c.entityName}</TableCell>
                  <TableCell className="text-xs max-w-[150px]">{c.scenarioName}</TableCell>
                  <TableCell><RecognitionBadge result={c.recognitionResult} /></TableCell>
                  <TableCell className="text-xs max-w-[200px]">
                    <span className="line-clamp-2">{c.disposal?.measures.join('；')}</span>
                  </TableCell>
                  <TableCell>
                    <Badge className={`text-[10px] ${disposalStatusColors[c.disposal?.status ?? ''] ?? 'bg-gray-100 text-gray-600'}`}>{c.disposal?.status ?? '—'}</Badge>
                  </TableCell>
                  <TableCell className="text-xs">{c.assignee}</TableCell>
                  <TableCell className="text-xs">
                    <span className={c.deadlineStatus === '已超期' ? 'text-red-600 font-medium' : c.deadlineStatus === '临期' ? 'text-yellow-600 font-medium' : ''}>
                      {c.deadline}（{c.deadlineStatus}）
                    </span>
                  </TableCell>
                  <TableCell><button onClick={() => onDrill(c)} className="text-xs text-blue-600 hover:underline whitespace-nowrap">查看详情</button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <p className="text-[10px] text-gray-400 mt-2">处置事项均为已认定为异常行为并进入正式分类处置的线索，临时系统保护措施不计入。</p>
      </CardContent>
    </Card>
  )
}

function CompletedTab({ items, onDrill }: { items: AbnormalBehaviorClue[]; onDrill: (c: AbnormalBehaviorClue) => void }) {
  return (
    <Card>
      <CardContent>
        {items.length === 0 && (
          <div className="py-10 text-center text-sm text-gray-400">
            当前没有已办结并完成分类处置的记录。
          </div>
        )}
        {items.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>线索</TableHead>
                <TableHead>主体</TableHead>
                <TableHead>场景</TableHead>
                <TableHead>预警等级</TableHead>
                <TableHead>处置措施</TableHead>
                <TableHead>执行结果</TableHead>
                <TableHead>完成时间</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map(c => (
                <TableRow key={c.id} className="hover:bg-gray-50">
                  <TableCell>
                    <button onClick={() => onDrill(c)} className="text-left">
                      <span className="text-sm font-medium text-gray-900">{c.factSummary.split('。')[0]}。</span>
                      <div className="text-[10px] text-gray-400">{c.id}</div>
                    </button>
                  </TableCell>
                  <TableCell className="text-xs">{c.entityName}</TableCell>
                  <TableCell className="text-xs max-w-[150px]">{c.scenarioName}</TableCell>
                  <TableCell className="text-xs">{c.monitoringLevel}</TableCell>
                  <TableCell className="text-xs max-w-[180px]"><span className="line-clamp-2">{c.disposal?.measures.join('；')}</span></TableCell>
                  <TableCell className="text-xs max-w-[180px]">{c.disposal?.execution}</TableCell>
                  <TableCell className="text-xs">{c.deadline}</TableCell>
                  <TableCell><button onClick={() => onDrill(c)} className="text-xs text-blue-600 hover:underline whitespace-nowrap">查看归档</button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <p className="text-[10px] text-gray-400 mt-2">
          已完成页签只展示已办结且认定为异常行为的分类处置记录，不编造完成记录。
        </p>
      </CardContent>
    </Card>
  )
}

export default function WarningDispositionPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-400">正在加载预警处置…</div>}>
      <WarningDispositionView />
    </Suspense>
  )
}
