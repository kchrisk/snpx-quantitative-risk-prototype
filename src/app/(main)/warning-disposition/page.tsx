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
  getWarningFocusItems,
  getRecentDisposalProgress,
  getWarningFocusReason,
} from '@/mocks'
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb'
import { StatusBanner } from '@/components/common/StatusBanner'
import { CompactStatCard } from '@/components/common/CompactStatCard'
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

const WARNING_VIEWS = [
  { value: 'all', label: '全部预警' },
  { value: 'general', label: '一般预警' },
  { value: 'severe', label: '严重预警' },
  { value: 'verifying', label: '核实中' },
  { value: 'pending-recognition', label: '待认定' },
  { value: 'nearing', label: '临期' },
  { value: 'overdue', label: '超期' },
]

const DISPOSAL_VIEWS = [
  { value: 'all', label: '全部处置' },
  { value: 'draft', label: '待制定措施' },
  { value: 'pending-execute', label: '待执行' },
  { value: 'executing', label: '执行中' },
  { value: 'verifying', label: '待验证' },
  { value: 'overdue', label: '已超期' },
]

function applyWarningView(list: AbnormalBehaviorClue[], view: string): AbnormalBehaviorClue[] {
  switch (view) {
    case 'general':
      return list.filter(c => c.monitoringLevel === '一般')
    case 'severe':
      return list.filter(c => c.monitoringLevel === '严重')
    case 'verifying':
      return list.filter(c => c.stage === '核实中')
    case 'pending-recognition':
      return list.filter(c => c.stage === '待认定')
    case 'nearing':
      return list.filter(c => c.deadlineStatus === '临期')
    case 'overdue':
      return list.filter(c => c.deadlineStatus === '已超期')
    default:
      return list
  }
}

function applyDisposalView(list: AbnormalBehaviorClue[], view: string): AbnormalBehaviorClue[] {
  switch (view) {
    case 'draft':
      return list.filter(c => c.disposal?.status === '待制定' || c.stage === '已认定待处置')
    case 'pending-execute':
      return list.filter(c => c.disposal?.status === '待执行')
    case 'executing':
      return list.filter(c => c.disposal?.status === '执行中' || c.stage === '处置中')
    case 'verifying':
      return list.filter(c => c.disposal?.status === '待验证')
    case 'overdue':
      return list.filter(c => c.deadlineStatus === '已超期')
    default:
      return list
  }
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
  const view = (params.view ?? 'all') as string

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
  const focusItems = getWarningFocusItems(5)
  const recentProgress = getRecentDisposalProgress()

  const filteredWarnings = useMemo(() => applyWarningView(warningItems, view), [warningItems, view])
  const filteredDisposals = useMemo(() => applyDisposalView(disposalItems, view), [disposalItems, view])

  const overdueWarning = warningItems.filter(c => c.deadlineStatus === '已超期').length
  const overdueDisposal = disposalItems.filter(c => c.deadlineStatus === '已超期').length

  let banner: { text: string; tone: 'danger' | 'warning' | 'info' }
  if (stats.severeCount > 0) {
    banner = {
      text: `当前有${stats.severeCount}条严重预警线索正在核实，尚未形成异常行为认定。`,
      tone: 'danger',
    }
  } else if (overdueWarning + overdueDisposal > 0) {
    banner = {
      text: `当前有${overdueWarning + overdueDisposal}项预警或处置事项已经超期。`,
      tone: 'danger',
    }
  } else if (stats.pendingDisposalCount > 0) {
    banner = {
      text: `当前有${stats.pendingDisposalCount}条线索已认定为异常行为，尚未登记处置措施。`,
      tone: 'warning',
    }
  } else {
    banner = {
      text: '当前预警和处置事项均在正常办理期限内。',
      tone: 'info',
    }
  }

  const viewButtons = tabSlug === 'warnings' ? WARNING_VIEWS : DISPOSAL_VIEWS

  return (
    <div className="space-y-5">
      <PageBreadcrumb />

      <div>
        <h1 className="text-xl font-bold text-gray-900">预警处置</h1>
        <p className="text-sm text-gray-500 mt-0.5">查看正式预警线索和分类处置执行情况</p>
      </div>

      <StatusBanner text={banner.text} tone={banner.tone} />

      {/* 四个核心数字 */}
      <div className="grid grid-cols-4 gap-4">
        <CompactStatCard
          label="在办预警事项"
          value={`${stats.activeWarningCount}条`}
          subtitle={`一般${stats.generalCount}｜严重${stats.severeCount}。仅统计正式规则设置一般或严重等级的线索。`}
          href="/warning-disposition"
          query="?tab=warnings"
        />
        <CompactStatCard
          label="严重预警"
          value={`${stats.severeCount}条`}
          subtitle="严重等级不等于已经认定异常行为。"
          tone="red"
          href="/warning-disposition"
          query="?tab=warnings&view=severe"
        />
        <CompactStatCard
          label="待处置"
          value={`${stats.pendingDisposalCount}条`}
          subtitle="已认定，尚未登记正式处置措施。"
          tone="orange"
          href="/warning-disposition"
          query="?tab=disposals&view=draft"
        />
        <CompactStatCard
          label="处置执行"
          value={`${stats.inDisposalCount}条`}
          subtitle="处置执行中的事项。"
          tone="purple"
          href="/warning-disposition"
          query="?tab=disposals&view=executing"
        />
      </div>

      {/* 重点预警与处置事项 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">重点预警与处置事项</CardTitle>
          <p className="text-xs text-gray-500">排序：严重预警 → 处置超期 → 已认定待处置 → 临时保护待复核 → 整改待验证 → 数据更新待复核 → 其他事项</p>
        </CardHeader>
        <CardContent className="space-y-2">
          {focusItems.length === 0 && (
            <p className="text-sm text-gray-400 py-4">当前无重点预警或处置事项。</p>
          )}
          {focusItems.map(c => (
            <Link key={c.id} href={detailHref(c, tabSlug)} className="block border rounded-lg p-3 hover:bg-gray-50">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-gray-900">
                  <span className="font-mono text-xs text-gray-500 mr-2">{c.id}</span>
                  {c.factSummary}
                </span>
                <Badge className={`text-[10px] shrink-0 ${levelColors[c.monitoringLevel] ?? 'bg-gray-100 text-gray-600'}`}>
                  {c.monitoringLevel}
                </Badge>
              </div>
              <div className="flex items-center gap-2 mt-1.5 text-[10px] text-gray-500 flex-wrap">
                <span>主体：{c.entityName}</span>
                <span>|</span>
                <span>场景：{c.scenarioName}</span>
                <span>|</span>
                <span>办理阶段：{c.stage}</span>
                <span>|</span>
                <span>认定：{c.recognitionResult}</span>
              </div>
              <div className="text-[10px] text-orange-600 mt-1 font-medium">重点原因：{getWarningFocusReason(c)}</div>
              <div className="text-[10px] text-gray-400 mt-0.5">{c.latestProgress}</div>
            </Link>
          ))}
        </CardContent>
      </Card>

      {/* 页签 */}
      <div className="flex gap-0 border-b text-sm flex-wrap">
        {TABS.map(t => (
          <button
            key={t.slug}
            onClick={() => {
              const next = new URLSearchParams(searchParams)
              next.set('tab', t.slug)
              next.delete('view')
              router.replace(`/warning-disposition?${next.toString()}`, { scroll: false })
            }}
            className={`px-4 py-2 border-b-2 ${tabSlug === t.slug ? 'border-blue-600 text-blue-600 font-medium' : 'border-transparent text-gray-500'}`}
          >
            {t.label}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2 text-xs text-gray-500">
          <Link href="/clues?tab=active" className="text-blue-600 hover:underline">查看全部线索 →</Link>
        </div>
      </div>

      {/* 常用视图 */}
      <div className="flex items-center gap-1.5 flex-wrap text-xs">
        {viewButtons.map(v => (
          <button
            key={v.value}
            onClick={() => setParam('view', v.value)}
            className={`rounded-full px-3 py-1 border ${view === v.value ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
          >
            {v.label}
          </button>
        ))}
      </div>

      {tabSlug === 'warnings' && (
        <WarningsTab items={filteredWarnings} onDrill={c => router.push(detailHref(c, tabSlug))} />
      )}
      {tabSlug === 'disposals' && (
        <DisposalsTab items={filteredDisposals} onDrill={c => router.push(detailHref(c, tabSlug))} />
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

      {/* 最近处置进展 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">最近处置进展</CardTitle>
        </CardHeader>
        <CardContent className="divide-y">
          {recentProgress.length === 0 && <p className="text-sm text-gray-400 py-2">暂无处置进展记录。</p>}
          {recentProgress.map((p, i) => (
            <Link key={`${p.clueId}-${i}`} href={`/clues/${p.clueId}?from=warning-disposition`} className="flex items-center gap-3 py-2 first:pt-0 hover:bg-gray-50">
              <span className="text-[10px] text-gray-400 shrink-0 w-20">{p.time}</span>
              <span className="font-mono text-[10px] text-gray-500 shrink-0">{p.clueId}</span>
              <span className="text-xs text-gray-600">{p.text}</span>
            </Link>
          ))}
        </CardContent>
      </Card>

      <p className="text-[10px] text-gray-400">
        预警处置只展示具有正式一般/严重预警等级或已进入正式分类处置的异常行为线索，不建立独立预警对象；所有事项引用原线索编号。
      </p>
    </div>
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
            当前没有已办结并完成分类处置的记录。不认定异常的已办结线索请在线索工作台查询。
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
