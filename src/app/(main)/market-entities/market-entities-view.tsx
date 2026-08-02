'use client'

import { useCallback, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { parseListParams, updateParam } from '@/lib/search-params'
import {
  ENTITY_TYPES,
  PARTICIPATION_STATUSES,
  MARKET_OPTIONS,
  ENTITY_SORTS,
  TIME_RANGES,
  DATA_STATUSES,
  type TimeRange,
} from '@/config/filter-options'
import {
  getEntitiesByFilter,
  getEntityListStats,
  getEntityProfile,
  getEntityScenarioDistribution,
  sortEntitiesByPriority,
  getClues,
  getScenarioById,
  type EnrichedEntity,
  type EntityListFilter,
} from '@/mocks/selectors'

const rangeDays = (r: TimeRange) => (r === '近30天' ? 30 : 7)

function formatShort(iso?: string): string {
  if (!iso) return '—'
  const d = iso.slice(5, 10).replace('-', '月').replace(/^0/, '')
  const t = iso.slice(11, 16)
  return `${d}日 ${t}`
}

/** 列表摘要：从派生统计生成，优先级与设计稿一致，不硬编码与统计不一致的文案 */
function buildEntitySummary(e: EnrichedEntity, range: TimeRange): string {
  const active = getClues({ entityId: e.id, tab: 'active' })
  const overdue = active.filter(c => c.deadlineStatus === '已超期')
  if (overdue.length > 0) {
    return `当前存在${overdue.length}条已超期在办异常行为线索，需尽快处理。`
  }
  if (active.length > 0) {
    return `当前存在${active.length}条在办异常行为线索，处于${active[0].stage}阶段。`
  }
  if (e.involvedScenarioCount >= 2) {
    return `近${rangeDays(range)}天形成${e.recentResultCount}条风险监测结果，涉及${e.involvedScenarioCount}个风险监测场景。`
  }
  if (e.recentResultCount > 0) {
    return `近${rangeDays(range)}天形成${e.recentResultCount}条风险监测结果，尚未生成异常行为线索。`
  }
  if (e.marketStatus === '暂停') {
    return `市场参与已暂停${e.marketStatusEffectiveTime ? `（自${e.marketStatusEffectiveTime}）` : ''}，历史结果仍可查询。`
  }
  if (e.marketStatus === '退出') {
    return `已退出市场，历史交易、风险监测结果仍可查询。`
  }
  if (e.dataStatus !== '数据完整') {
    return `部分主体或关系信息待补充，可能影响关联分析。`
  }
  return `近期正常参与市场活动，当前暂无需展示的风险监测结果。`
}

export function MarketEntitiesView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useMemo(() => parseListParams(searchParams), [searchParams])

  const timeRange: TimeRange = params.timeRange ?? '近7天'

  const setParam = useCallback(
    (key: string, value?: string | null) => {
      router.replace(`/market-entities${updateParam(searchParams, key, value)}`, { scroll: false })
    },
    [router, searchParams],
  )

  const filter = useMemo<EntityListFilter>(
    () => ({
      type: params.entityType,
      marketStatus: params.participationStatus,
      market: params.market,
      scenarioId: params.scenarioId,
      hasResults: params.hasResults,
      hasActiveClues: params.hasActiveClues,
      scenarioCount: params.scenarioCount,
      dataStatus: params.dataStatus,
      keyword: params.keyword,
      timeRange,
    }),
    [params.entityType, params.participationStatus, params.market, params.scenarioId, params.hasResults, params.hasActiveClues, params.scenarioCount, params.dataStatus, params.keyword, timeRange],
  )

  const stats = useMemo(() => getEntityListStats(filter), [filter])
  const scenarioOptions = useMemo(
    () =>
      Array.from(
        new Set(
          getEntitiesByFilter({ timeRange }).flatMap(e => e.involvedScenarioIds),
        ),
      ).sort(),
    [timeRange],
  )

  const list = useMemo(() => {
    const base = getEntitiesByFilter(filter)
    switch (params.sort) {
      case 'name':
        base.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN') || a.id.localeCompare(b.id))
        break
      case 'type':
        base.sort((a, b) => a.type.localeCompare(b.type, 'zh-CN') || a.id.localeCompare(b.id))
        break
      case 'lastTrade':
        base.sort((a, b) => (b.lastTradeTime ?? '').localeCompare(a.lastTradeTime ?? '') || a.id.localeCompare(b.id))
        break
      case 'resultCount':
        base.sort((a, b) => b.recentResultCount - a.recentResultCount || a.id.localeCompare(b.id))
        break
      case 'clueCount':
        base.sort((a, b) => b.activeClueCount - a.activeClueCount || a.id.localeCompare(b.id))
        break
      case 'scenarioCount':
        base.sort((a, b) => b.involvedScenarioCount - a.involvedScenarioCount || a.id.localeCompare(b.id))
        break
      default:
        return sortEntitiesByPriority(base)
    }
    return base
  }, [filter, params.sort])

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">市场主体画像</h1>
          <p className="text-sm text-gray-500 mt-0.5">汇总市场主体基本情况、市场行为、监测结果和线索情况</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <span>统计范围</span>
          <select
            className="border rounded px-2 py-1"
            value={timeRange}
            onChange={e => setParam('timeRange', e.target.value)}
          >
            {TIME_RANGES.map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
      </div>

      {/* 顶部总体情况（随筛选变化，点击卡片联动筛选） */}
      <div className="grid grid-cols-5 gap-4">
        <StatCard label="市场主体总数" value={`${stats.total}家`} onClick={() => setParam('entityType', null)} />
        <StatCard label="近期有交易活动" value={`${stats.withActivity}家`} />
        <StatCard
          label="形成风险监测结果"
          value={`${stats.withResults}家`}
          tone={stats.withResults > 0 ? 'yellow' : 'default'}
          onClick={() => setParam('hasResults', stats.withResults > 0 ? '1' : '0')}
        />
        <StatCard
          label="存在在办线索"
          value={`${stats.withActiveClues}家`}
          tone={stats.withActiveClues > 0 ? 'orange' : 'default'}
          onClick={() => setParam('hasActiveClues', stats.withActiveClues > 0 ? '1' : '0')}
        />
        <StatCard label="涉及多场景" value={`${stats.multiScenario}家`} />
      </div>
      <p className="text-xs text-gray-400 -mt-2">
        “形成风险监测结果的主体”不等于异常主体；“存在在办线索的主体”也不等于已认定存在异常行为。排序只表示查看顺序，不构成主体风险排名。
      </p>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <label className="text-gray-500">主体类型</label>
            <select
              className="border rounded px-2 py-1"
              value={params.entityType ?? ''}
              onChange={e => setParam('entityType', e.target.value || null)}
            >
              <option value="">全部</option>
              {ENTITY_TYPES.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <label className="text-gray-500">市场参与状态</label>
            <select
              className="border rounded px-2 py-1"
              value={params.participationStatus ?? ''}
              onChange={e => setParam('participationStatus', e.target.value || null)}
            >
              <option value="">全部</option>
              {PARTICIPATION_STATUSES.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <label className="text-gray-500">参与市场</label>
            <select
              className="border rounded px-2 py-1"
              value={params.market ?? ''}
              onChange={e => setParam('market', e.target.value || null)}
            >
              <option value="">全部</option>
              {MARKET_OPTIONS.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            <label className="text-gray-500">涉及场景</label>
            <select
              className="border rounded px-2 py-1"
              value={params.scenarioId ?? ''}
              onChange={e => setParam('scenarioId', e.target.value || null)}
            >
              <option value="">全部</option>
              {scenarioOptions.map(id => (
                <option key={id} value={id}>{id} {getScenarioById(id)?.name}</option>
              ))}
            </select>
            <label className="text-gray-500">数据状态</label>
            <select
              className="border rounded px-2 py-1"
              value={params.dataStatus ?? ''}
              onChange={e => setParam('dataStatus', e.target.value || null)}
            >
              <option value="">全部</option>
              {DATA_STATUSES.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 text-xs flex-wrap mt-2">
            <label className="text-gray-500">形成结果</label>
            <select
              className="border rounded px-2 py-1"
              value={params.hasResults ?? ''}
              onChange={e => setParam('hasResults', e.target.value || null)}
            >
              <option value="">全部</option>
              <option value="1">有</option>
              <option value="0">无</option>
            </select>
            <label className="text-gray-500">在办线索</label>
            <select
              className="border rounded px-2 py-1"
              value={params.hasActiveClues ?? ''}
              onChange={e => setParam('hasActiveClues', e.target.value || null)}
            >
              <option value="">全部</option>
              <option value="1">有</option>
              <option value="0">无</option>
            </select>
            <label className="text-gray-500">涉及场景≥</label>
            <select
              className="border rounded px-2 py-1"
              value={params.scenarioCount ?? ''}
              onChange={e => setParam('scenarioCount', e.target.value || null)}
            >
              <option value="">不限</option>
              <option value="1">1个</option>
              <option value="2">2个</option>
              <option value="3">3个</option>
              <option value="4">4个及以上</option>
            </select>
            <label className="text-gray-500">排序</label>
            <select
              className="border rounded px-2 py-1"
              value={params.sort ?? 'priority'}
              onChange={e => setParam('sort', e.target.value)}
            >
              {ENTITY_SORTS.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <div className="ml-auto flex items-center gap-1">
              <label className="text-gray-500">搜索</label>
              <input
                className="border rounded px-2 py-1 text-xs w-48"
                placeholder="主体名称、信用代码、注册编号或交易账号"
                defaultValue={params.keyword ?? ''}
                onKeyDown={e => {
                  if (e.key === 'Enter') setParam('keyword', (e.target as HTMLInputElement).value || null)
                }}
              />
              {params.keyword && (
                <button onClick={() => setParam('keyword', null)} className="text-gray-400 hover:text-gray-600">清除</button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {list.length === 0 ? (
            <p className="text-sm text-gray-500 py-6 text-center">当前筛选条件下未找到符合条件的市场主体。</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[200px]">主体名称 / 类型</TableHead>
                  <TableHead>市场参与状态</TableHead>
                  <TableHead>近期市场活动</TableHead>
                  <TableHead className="text-right">风险监测结果</TableHead>
                  <TableHead>涉及场景</TableHead>
                  <TableHead className="text-right">在办线索</TableHead>
                  <TableHead className="max-w-[240px]">最近变化 / 事实摘要</TableHead>
                  <TableHead>数据状态</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map(e => (
                  <EntityRow key={e.id} entity={e} range={timeRange} />
                ))}
              </TableBody>
            </Table>
          )}
          <p className="text-xs text-gray-400 mt-2">共 {list.length} 项。历史办结线索与完整画像请进入主体详情查看。</p>
        </CardContent>
      </Card>
    </div>
  )
}

function EntityRow({ entity: e, range }: { entity: EnrichedEntity; range: TimeRange }) {
  const profile = useMemo(() => getEntityProfile(e.id, range), [e.id, range])
  const distribution = useMemo(() => getEntityScenarioDistribution(e.id, range), [e.id, range])
  const summary = buildEntitySummary(e, range)

  return (
    <TableRow className="hover:bg-gray-50 align-top">
      <TableCell>
        <Link href={`/market-entities/${e.id}`} className="text-sm font-medium text-blue-700 hover:underline block">
          {e.name}
        </Link>
        <div className="text-[10px] text-gray-400 mt-0.5">
          {e.type}
          {e.nameHistory && e.nameHistory.length > 0 && (
            <span className="ml-1.5 text-gray-400">曾用名：{e.nameHistory[0].name}</span>
          )}
        </div>
      </TableCell>
      <TableCell>
        <Badge
          className={`text-[10px] ${
            e.marketStatus === '正常参与'
              ? 'bg-green-100 text-green-800'
              : e.marketStatus === '暂停'
                ? 'bg-yellow-100 text-yellow-800'
                : 'bg-gray-100 text-gray-600'
          }`}
        >
          {e.marketStatus}
        </Badge>
      </TableCell>
      <TableCell className="text-xs text-gray-600">
        <div>{formatShort(e.lastTradeTime)}</div>
        <div className="text-[10px] text-gray-400 mt-0.5">{e.markets.slice(0, 2).join('、') || '—'}</div>
      </TableCell>
      <TableCell className="text-right">
        {e.recentResultCount > 0 ? (
          <Link
            href={`/monitoring-results?entityId=${e.id}&resultType=formal&timeRange=${range}`}
            className="text-sm font-medium text-blue-700 hover:underline"
          >
            {e.recentResultCount}条
          </Link>
        ) : (
          <span className="text-sm text-gray-300">0条</span>
        )}
        <div className="text-[10px] text-gray-400">近{rangeDays(range)}天正式结果</div>
      </TableCell>
      <TableCell className="text-xs">
        {distribution.length > 0 ? (
          <div className="space-y-1">
            <span className="text-gray-700">{distribution.length}个</span>
            <div className="flex flex-col gap-0.5">
              {distribution.slice(0, 2).map(s => (
                <Link key={s.scenarioId} href={`/scenarios/${s.scenarioId}`} className="text-[10px] text-blue-600 hover:underline">
                  {s.scenarioId}
                </Link>
              ))}
              {distribution.length > 2 && <span className="text-[10px] text-gray-400">等{distribution.length}个场景</span>}
            </div>
          </div>
        ) : (
          <span className="text-gray-300">—</span>
        )}
      </TableCell>
      <TableCell className="text-right">
        {e.activeClueCount > 0 ? (
          <Link
            href={`/clues?entityId=${e.id}&tab=active`}
            className={`text-sm font-medium ${e.activeOverdueClueCount > 0 ? 'text-red-600' : 'text-orange-600'} hover:underline`}
          >
            {e.activeClueCount}条
          </Link>
        ) : (
          <span className="text-sm text-gray-300">0条</span>
        )}
        {e.activeOverdueClueCount > 0 && (
          <div className="text-[10px] text-red-500">含{e.activeOverdueClueCount}条已超期</div>
        )}
      </TableCell>
      <TableCell className="text-xs text-gray-600 max-w-[240px]">
        <div>{summary}</div>
        {profile.topAttention && profile.topAttention.type !== '暂无' && profile.topAttention.type !== '达到线索条件' && (
          <div className="text-[10px] text-gray-400 mt-0.5">当前最重要：{profile.topAttention.text.slice(0, 40)}…</div>
        )}
      </TableCell>
      <TableCell>
        <Link href={`/data-operations?entityId=${e.id}`} className="text-[10px] text-gray-600 hover:underline block">
          {e.dataStatus}
        </Link>
        {e.dataStatus !== '数据完整' && <div className="text-[10px] text-orange-500">待补充</div>}
      </TableCell>
      <TableCell className="text-right">
        <Link href={`/market-entities/${e.id}`} className="text-xs text-blue-600 hover:underline whitespace-nowrap">
          查看详情 ›
        </Link>
      </TableCell>
    </TableRow>
  )
}

function StatCard({
  label,
  value,
  tone = 'default',
  onClick,
}: {
  label: string
  value: string
  tone?: 'default' | 'yellow' | 'orange'
  onClick?: () => void
}) {
  const tones: Record<string, string> = {
    default: 'text-gray-900',
    yellow: 'text-yellow-700',
    orange: 'text-orange-700',
  }
  const Comp = onClick ? 'button' : 'div'
  return (
    <Comp
      onClick={onClick}
      className={`bg-white rounded-lg border p-3 text-center ${onClick ? 'cursor-pointer hover:border-blue-300' : ''}`}
    >
      <div className={`text-2xl font-bold ${tones[tone]}`}>{value}</div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </Comp>
  )
}
