'use client'

import { useCallback, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { parseListParams, updateParam, detailHrefWithContext } from '@/lib/search-params'
import { RULE_STATUSES, RUN_STATUSES } from '@/config/filter-options'
import { RISK_CATEGORIES, RISK_CATEGORY_LABELS } from '@/config/risk-categories'
import { getScenarioDirectoryRows, sortScenariosForDirectory, getScenarioDirectorySummary } from '@/mocks'
import { StatusBanner } from '@/components/common/StatusBanner'

const runStatusColors: Record<string, string> = {
  正常: 'bg-green-100 text-green-800',
  部分受影响: 'bg-yellow-100 text-yellow-800',
  暂不可监测: 'bg-red-100 text-red-800',
}
const ruleStatusColors: Record<string, string> = {
  已生效: 'bg-green-100 text-green-800',
  待核准: 'bg-yellow-100 text-yellow-800',
  未启用: 'bg-gray-100 text-gray-600',
}

const DOMAIN_TABS = [
  { value: '', label: '全部场景' },
  { value: '交易申报与达成', label: 'R2 交易申报与达成' },
  { value: '成交与出清', label: 'R3 成交与出清' },
  { value: '技术访问与系统安全', label: 'R6 技术访问与系统安全' },
]

export function ScenariosView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useMemo(() => parseListParams(searchParams), [searchParams])

  const setParam = useCallback(
    (key: string, value?: string | null) => {
      router.replace(`/scenarios${updateParam(searchParams, key, value)}`, { scroll: false })
    },
    [router, searchParams],
  )

  const category = RISK_CATEGORY_LABELS.includes(params.category ?? '') ? params.category : undefined

  const rows = useMemo(
    () =>
      sortScenariosForDirectory(
        getScenarioDirectoryRows({
          ruleStatus: params.ruleStatus,
          runStatus: params.operationStatus,
          riskDomain: params.riskDomain || undefined,
          category,
          keyword: params.keyword,
        }),
      ),
    [params.ruleStatus, params.operationStatus, params.riskDomain, category, params.keyword],
  )

  const summary = getScenarioDirectorySummary()
  const affectedCount = summary.affectedCount

  const activeFilterTags = [
    ...(params.ruleStatus ? [{ key: 'ruleStatus', label: `规则状态：${params.ruleStatus}` }] : []),
    ...(params.operationStatus ? [{ key: 'operationStatus', label: `运行状态：${params.operationStatus}` }] : []),
    ...(category ? [{ key: 'category', label: `业务分类：${category}` }] : []),
    ...(params.keyword ? [{ key: 'keyword', label: `关键词：${params.keyword}` }] : []),
  ]

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">风险场景目录</h1>
        <p className="text-sm text-gray-500 mt-0.5">查看一期风险监测范围、规则状态和场景运行情况</p>
      </div>

      {/* 顶部概况：一条紧凑概况，不堆积大量卡片 */}
      <div className="bg-white rounded-lg border p-4 text-sm text-gray-700">
        一期风险监测场景：<span className="font-bold">{summary.total}个</span>
        ｜正式运行：<span className="font-bold text-green-700">{summary.formalRunning}个</span>
        ｜待核准试算：<span className="font-bold text-yellow-700">{summary.pendingRule}个</span>
        ｜未启用：<span className="font-bold text-gray-600">{summary.disabled}个</span>
        ｜运行受影响：<span className="font-bold text-orange-700">{summary.affectedCount}个</span>
        <p className="text-[10px] text-gray-400 mt-1">
          规则状态说明判断依据是否正式生效；运行状态说明当前数据和计算是否足以完成监测。“运行受影响”可能与规则状态交叉，不应与前述数量简单相加。
        </p>
      </div>

      {/* 顶部运行提示 */}
      {summary.unmonitorable > 0 ? (
        <StatusBanner
          text={`当前有${summary.unmonitorable}个场景暂不可监测、${summary.partial}个场景部分受影响，本期相关正式结果可能尚未形成，不能据此判断未发现异常。`}
          tone="danger"
          href="/data-operations"
          linkText="查看数据问题"
        />
      ) : affectedCount > 0 ? (
        <StatusBanner
          text={`当前有${summary.partial}个场景部分受影响，部分比较分析或结果可能不完整。`}
          tone="warning"
          href="/scenarios?operationStatus=部分受影响"
          linkText="查看受影响场景"
        />
      ) : (
        <StatusBanner text={`当前${summary.total}个场景运行状态均正常。`} tone="ok" />
      )}

      {/* 风险域快捷入口 */}
      <div className="flex items-center gap-1.5 flex-wrap text-sm">
        {DOMAIN_TABS.map(t => (
          <button
            key={t.value}
            onClick={() => setParam('riskDomain', t.value || null)}
            className={`px-3 py-1.5 rounded border ${(params.riskDomain ?? '') === t.value ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
          >
            {t.label}
          </button>
        ))}
        <span className="text-xs text-gray-400 ml-2">风险域是现有正式场景体系，不新增其他分类层级。</span>
      </div>

      <div className="bg-white rounded-lg border p-3 space-y-3">
        {/* 查询条件 */}
        <div className="flex items-center gap-2 text-xs flex-wrap">
          <label className="text-gray-500">业务分类</label>
          <select
            className="border rounded px-2 py-1"
            value={category ?? ''}
            onChange={e => setParam('category', e.target.value || null)}
          >
            <option value="">全部</option>
            {RISK_CATEGORIES.map(c => (
              <option key={c.key} value={c.label}>{c.label}</option>
            ))}
          </select>
          <label className="text-gray-500">规则状态</label>
          <select
            className="border rounded px-2 py-1"
            value={params.ruleStatus ?? ''}
            onChange={e => setParam('ruleStatus', e.target.value || null)}
          >
            <option value="">全部</option>
            {RULE_STATUSES.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <label className="text-gray-500">运行状态</label>
          <select
            className="border rounded px-2 py-1"
            value={params.operationStatus ?? ''}
            onChange={e => setParam('operationStatus', e.target.value || null)}
          >
            <option value="">全部</option>
            {RUN_STATUSES.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <label className="text-gray-500">关键词</label>
          <input
            className="border rounded px-2 py-1 text-xs w-44"
            placeholder="场景编号、名称或监测对象"
            defaultValue={params.keyword ?? ''}
            onKeyDown={e => {
              if (e.key === 'Enter') setParam('keyword', (e.target as HTMLInputElement).value || null)
            }}
          />
          <button
            className="border rounded px-2 py-1 hover:bg-gray-100"
            onClick={() => {
              const input = document.querySelector<HTMLInputElement>('input[placeholder="场景编号、名称或监测对象"]')
              setParam('keyword', input?.value || null)
            }}
          >
            查询
          </button>
        </div>

        {/* 已选条件标签 */}
        {activeFilterTags.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            <span className="text-gray-500">已选：</span>
            {activeFilterTags.map(t => (
              <span key={t.key} className="inline-flex items-center gap-1 bg-blue-50 border border-blue-200 text-blue-800 rounded px-2 py-0.5">
                {t.label}
                <button onClick={() => setParam(t.key, null)} className="hover:text-blue-500">×</button>
              </span>
            ))}
            {activeFilterTags.length > 1 && (
              <button
                onClick={() => {
                  const next = new URLSearchParams(searchParams)
                  for (const t of activeFilterTags) next.delete(t.key)
                  const s = next.toString()
                  router.replace(`/scenarios${s ? `?${s}` : ''}`, { scroll: false })
                }}
                className="text-blue-600 hover:underline"
              >
                清除全部
              </button>
            )}
          </div>
        )}
      </div>

      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[240px]">风险场景</TableHead>
              <TableHead>规则状态</TableHead>
              <TableHead>运行状态</TableHead>
              <TableHead>近期监测情况</TableHead>
              <TableHead>当前影响或办理情况</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-sm text-gray-500 py-8">
                  当前条件下未找到相关风险监测场景。
                  <button onClick={() => router.replace('/scenarios', { scroll: false })} className="text-blue-600 hover:underline ml-2">
                    清除条件
                  </button>
                </TableCell>
              </TableRow>
            )}
            {rows.map(r => (
              <TableRow key={r.scenario.id} className="align-top">
                <TableCell>
                  <Link href={detailHrefWithContext('/scenarios', r.scenario.id, 'scenarios', searchParams)} className="text-sm font-medium text-blue-700 hover:underline block">
                    {r.scenario.id} {r.scenario.name}
                  </Link>
                  <div className="text-[10px] text-gray-400 mt-0.5">监测对象：{r.scenario.monitorTarget}</div>
                </TableCell>
                <TableCell>
                  <Badge className={`text-[10px] ${ruleStatusColors[r.ruleStatus]}`}>{r.ruleStatus}</Badge>
                  <div className="text-[10px] text-gray-400 mt-0.5">{ruleStatusNote(r)}</div>
                </TableCell>
                <TableCell>
                  {r.runStatus === '部分受影响' || r.runStatus === '暂不可监测' ? (
                    <Link
                      href={`/data-operations?scenarioId=${r.scenario.id}`}
                      className={`inline-flex items-center gap-0.5 text-[10px] px-2 py-0.5 rounded hover:opacity-80 ${runStatusColors[r.runStatus]}`}
                    >
                      {r.runStatus}
                    </Link>
                  ) : (
                    <Badge className={`text-[10px] ${runStatusColors[r.runStatus]}`}>{r.runStatus}</Badge>
                  )}
                  <div className="text-[10px] text-gray-400 mt-0.5">最近运行：{r.scenario.dataUpdateTime.slice(5, 16).replace('T', ' ')}</div>
                </TableCell>
                <TableCell className="text-xs whitespace-pre-line">
                  {monitoringSummary(r)}
                </TableCell>
                <TableCell className="text-xs text-gray-600 max-w-[180px]">{r.currentImpact}</TableCell>
                <TableCell className="text-right">
                  <Link href={r.primaryAction.href} className="text-xs text-blue-600 hover:underline whitespace-nowrap">
                    {r.primaryAction.label} →
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="text-xs text-gray-400 px-4 py-2">
          共 {rows.length} 项。排序用于让用户优先看到运行问题和正在发生监测发现的场景，不代表风险高低排名。正式与试算数字分开统计。
        </p>
      </div>
    </div>
  )
}

function ruleStatusNote(r: ReturnType<typeof getScenarioDirectoryRows>[number]): string {
  if (r.ruleStatus === '已生效') return '正式规则'
  if (r.ruleStatus === '待核准') return '仅进行试算，不生成正式异常行为线索'
  return '尚未进入正式监测或试算'
}

function monitoringSummary(r: ReturnType<typeof getScenarioDirectoryRows>[number]): string {
  if (r.ruleStatus === '未启用') return '尚未运行'
  if (r.runStatus === '暂不可监测') return '本期正式结果尚未形成'
  if (r.ruleStatus === '待核准') {
    return r.trialCount > 0
      ? `试算结果：${r.trialCount}条\n其中试算命中：${r.trialHitCount}条`
      : '暂无试算结果'
  }
  if (r.hasFormalResults) {
    return `正式结果：${r.formalCount}条\n达到线索条件：${r.clueConditionCount}条`
  }
  return '本期暂无正式结果'
}
