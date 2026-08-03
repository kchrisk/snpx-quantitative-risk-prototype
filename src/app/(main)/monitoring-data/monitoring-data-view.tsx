'use client'

import { useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { X, Database } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DetailDrawer } from '@/components/common/DetailDrawer'
import { parseListParams, updateParam, removeParams, type ListParams } from '@/lib/search-params'
import { TIME_RANGES, MONITORING_DATA_CATEGORIES, CATEGORY_SLUG_TO_LABEL, type TimeRange } from '@/config/filter-options'
import {
  getDataRecords,
  getDataRecordById,
  getResultById,
  getClueById,
  getEntityById,
  getRecordChainByRecordId,
  queryEntityAccounts,
  type DataRecordFilter,
} from '@/mocks/selectors'
import type { MonitoringDataRecord } from '@/domains/types'
import { cn } from '@/lib/utils'

type CategorySlug = 'accounts' | 'submission' | 'trade' | 'settlement' | 'access' | 'reference'

function categoryForScenario(scenarioId?: string): CategorySlug {
  if (!scenarioId) return 'submission'
  if (scenarioId.startsWith('R6-')) return 'access'
  if (scenarioId === 'R3-S01') return 'trade'
  if (scenarioId === 'R2-S03' || scenarioId === 'R2-S02') return 'accounts'
  return 'submission'
}

function formatDateTime(iso?: string): string {
  if (!iso) return '—'
  const d = iso.slice(5, 10).replace('-', '月').replace(/^0/, '')
  return `${d}日 ${iso.slice(11, 16)}`
}

const statusColors: Record<string, string> = {
  已提交: 'bg-blue-100 text-blue-800',
  已修改: 'bg-yellow-100 text-yellow-800',
  已撤回: 'bg-orange-100 text-orange-800',
  当前有效: 'bg-green-100 text-green-800',
  已撤销: 'bg-gray-100 text-gray-600',
  出清完成: 'bg-green-100 text-green-800',
  正常: 'bg-green-100 text-green-800',
  异常: 'bg-red-100 text-red-800',
  数据延迟: 'bg-red-100 text-red-800',
  已修正: 'bg-purple-100 text-purple-800',
  已确认: 'bg-green-100 text-green-800',
  已生效: 'bg-blue-100 text-blue-800',
  待核实: 'bg-yellow-100 text-yellow-800',
  已完成: 'bg-blue-100 text-blue-800',
  已报备: 'bg-blue-100 text-blue-800',
}

function recValue(r: MonitoringDataRecord, key: string): string {
  switch (key) {
    case 'operationTime':
      return formatDateTime(r.operationTime)
    case 'operationType':
      return r.operationType
    case 'entityName':
      return r.entityName
    case 'tradeActivity':
      return r.tradeActivity ?? r.rawFields['交易活动'] ?? '—'
    case 'timeSlot':
      return r.timeSlot ?? r.rawFields['时段'] ?? '—'
    case 'direction':
      return r.direction ?? r.rawFields['方向'] ?? '—'
    case 'price':
      return r.price ?? r.rawFields['电价'] ?? r.rawFields['出清价'] ?? r.rawFields['成交价格'] ?? '—'
    case 'quantity':
      return r.quantity ?? r.rawFields['电量'] ?? r.rawFields['中标量'] ?? r.rawFields['成交电量'] ?? '—'
    case 'operationAccount':
      return r.operationAccount ?? r.rawFields['账号'] ?? r.rawFields['API密钥ID'] ?? '—'
    case 'businessStatus':
      return r.businessStatus
    case 'dataQuality':
      return r.dataQuality
    case 'counterpartyName':
      return r.counterpartyName ?? r.rawFields['交易对手'] ?? '市场出清'
    case 'sourceSystem':
      return r.sourceSystem
    case 'interface':
      return r.rawFields['查询内容'] ?? r.rawFields['接口'] ?? r.operationType
    case 'device':
      return r.rawFields['设备'] ?? r.rawFields['登录设备'] ?? '—'
    case 'network':
      return r.rawFields['IP'] ?? r.rawFields['登录IP'] ?? r.rawFields['网络地址'] ?? '—'
    case 'authorizedTask':
      return r.rawFields['授权任务'] ?? r.rawFields['授权任务匹配'] ?? '—'
    case 'refType':
      return r.operationType
    case 'version':
      return r.versions ? `v${r.versions.find(v => v.isCurrent)?.version ?? r.version}` : `v${r.version}`
    default:
      return r.rawFields[key] ?? '—'
  }
}

const CATEGORY_COLUMNS: Record<CategorySlug, string[]> = {
  accounts: ['operationTime', 'operationType', 'entityName', 'sourceSystem', 'businessStatus', 'dataQuality'],
  submission: ['operationTime', 'operationType', 'tradeActivity', 'timeSlot', 'direction', 'price', 'quantity', 'operationAccount', 'businessStatus'],
  trade: ['operationTime', 'entityName', 'counterpartyName', 'tradeActivity', 'direction', 'price', 'quantity', 'businessStatus'],
  settlement: ['operationTime', 'entityName', 'tradeActivity', 'price', 'quantity', 'businessStatus', 'dataQuality'],
  access: ['operationTime', 'entityName', 'operationAccount', 'interface', 'businessStatus', 'device', 'network', 'authorizedTask'],
  reference: ['operationTime', 'refType', 'detailSummary', 'sourceSystem', 'businessStatus', 'dataQuality', 'version'],
}

const COLUMN_LABELS: Record<string, string> = {
  operationTime: '业务时间',
  operationType: '业务内容',
  entityName: '涉及主体',
  sourceSystem: '来源系统',
  businessStatus: '业务状态',
  dataQuality: '数据质量',
  tradeActivity: '交易活动',
  timeSlot: '执行时段',
  direction: '买卖方向',
  price: '价格',
  quantity: '电量',
  operationAccount: '操作账号',
  counterpartyName: '交易对手',
  interface: '访问接口',
  device: '设备',
  network: '网络地址',
  authorizedTask: '授权任务',
  refType: '参考数据类型',
  version: '数据版本',
  detailSummary: '核心内容',
}

export function MonitoringDataView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useMemo(() => parseListParams(searchParams), [searchParams])

  // 来源上下文：resultId / clueId / entityId
  const sourceResult = params.resultId ? getResultById(params.resultId) : undefined
  const sourceClue = params.clueId ? getClueById(params.clueId) : undefined
  const sourceEntity = !sourceResult && !sourceClue && params.entityId ? getEntityById(params.entityId) : undefined

  const defaultCategory: CategorySlug = sourceResult
    ? categoryForScenario(sourceResult.scenarioId)
    : sourceClue
      ? categoryForScenario(sourceClue.scenarioId)
      : params.category && CATEGORY_SLUG_TO_LABEL[params.category]
        ? (params.category as CategorySlug)
        : 'submission'

  const category = (params.category && CATEGORY_SLUG_TO_LABEL[params.category] ? params.category : defaultCategory) as CategorySlug
  const categoryLabel = CATEGORY_SLUG_TO_LABEL[category]

  const timeRange: TimeRange = params.timeRange ?? '近7天'

  const setParam = (key: string, value?: string | null) => {
    router.replace(`/monitoring-data${updateParam(searchParams, key, value)}`, { scroll: false })
  }

  const switchCategory = (slug: string) => {
    setParam('category', slug)
  }

  // 记录查询
  const records = useMemo(() => {
    const bounds = timeRange === '近30天' ? { from: '2026-07-04T00:00:00+08:00', to: '2026-08-02T23:59:59+08:00' } : { from: '2026-07-27T00:00:00+08:00', to: '2026-08-02T23:59:59+08:00' }

    const filter: DataRecordFilter = {
      category: categoryLabel,
      entityId: params.entityId,
      keyword: params.keyword,
      dateFrom: bounds.from,
      dateTo: bounds.to,
    }
    if (sourceResult) filter.associatedResultId = sourceResult.id
    if (sourceClue) filter.associatedClueId = sourceClue.id

    let list = getDataRecords(filter)
    // 分类专属过滤（操作类型关键词、业务状态），真实作用于记录集合与数量
    if (params.opType) list = list.filter(r => r.operationType.includes(params.opType!))
    if (params.businessStatus) list = list.filter(r => r.businessStatus === params.businessStatus)
    return list
  }, [categoryLabel, params.entityId, params.keyword, timeRange, sourceResult, sourceClue, params.opType, params.businessStatus])

  // 账号匹配（仅“主体与账号”分类）
  const matchingAccounts = useMemo(() => {
    if (category !== 'accounts') return []
    return queryEntityAccounts({
      entityId: params.entityId,
      entityType: params.accountEntityType,
      accountCode: params.accountCode,
      operatorName: params.operatorName,
      agencyName: params.agencyName,
      relationStatus: params.relationStatus,
    })
  }, [category, params.entityId, params.accountEntityType, params.accountCode, params.operatorName, params.agencyName, params.relationStatus])

  // 记录详情
  const selectedRecord = params.recordId ? getDataRecordById(params.recordId) : undefined
  const selectedChain = selectedRecord ? getRecordChainByRecordId(selectedRecord.id) : []

  const openRecord = (id: string) => setParam('recordId', id)
  const closeRecord = () => {
    const next = removeParams(searchParams, ['recordId'])
    router.replace(`/monitoring-data?${next.replace(/^\?/, '')}`, { scroll: false })
  }

  const highlightIds = useMemo(() => {
    const set = new Set<string>()
    if (sourceResult) {
      for (const r of records) if (r.associatedResultIds.includes(sourceResult.id)) set.add(r.id)
    }
    if (sourceClue) {
      for (const r of records) if (r.associatedClueIds.includes(sourceClue.id)) set.add(r.id)
    }
    return set
  }, [records, sourceResult, sourceClue])

  // 导出演示 / 操作链
  const [exportOpen, setExportOpen] = useState(false)
  const [showChain, setShowChain] = useState(false)

  // 返回链接
  let backHref = '/monitoring-data'
  let backLabel = '返回'
  if (sourceResult) {
    backHref = `/monitoring-results/${sourceResult.id}`
    backLabel = `返回风险监测结果 ${sourceResult.id}`
  } else if (sourceClue) {
    backHref = `/clues/${sourceClue.id}`
    backLabel = `返回异常行为线索 ${sourceClue.id}`
  } else if (sourceEntity) {
    const backTab = params.backTab ?? 'overview'
    backHref = `/market-entities/${sourceEntity.id}?tab=${backTab}`
    backLabel = `返回市场主体 ${sourceEntity.name}`
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">监测数据</h1>
        <p className="text-sm text-gray-500 mt-0.5">查询风险监测和线索核实使用的业务记录</p>
      </div>

      {/* 来源上下文 */}
      {(sourceResult || sourceClue || sourceEntity) && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-sm text-blue-800 space-y-1">
          {sourceResult && (
            <>
              <p className="font-medium">当前查询来源：风险监测结果 {sourceResult.id}</p>
              <p className="text-xs text-blue-700">
                已自动带入：监测对象 {sourceResult.monitorObject}｜场景 {sourceResult.scenarioId}｜
                形成时间 {sourceResult.formationTime.slice(0, 10)}
              </p>
            </>
          )}
          {sourceClue && (
            <>
              <p className="font-medium">当前查询来源：异常行为线索 {sourceClue.id}</p>
              <p className="text-xs text-blue-700">
                已自动带入：主体 {sourceClue.entityName}｜场景 {sourceClue.scenarioId}｜
                当前阶段 {sourceClue.stage}
              </p>
            </>
          )}
          {sourceEntity && !sourceResult && !sourceClue && (
            <>
              <p className="font-medium">当前查询来源：市场主体 {sourceEntity.name}</p>
              <p className="text-xs text-blue-700">已自动带入主体筛选条件</p>
            </>
          )}
          <div className="flex items-center gap-3 pt-1">
            <Link href={backHref} className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">
              ← 返回{backLabel.replace('返回', '')}
            </Link>
            <button
              onClick={() => {
                const q = new URLSearchParams(searchParams)
                for (const k of ['resultId', 'clueId', 'entityId', 'backTab']) q.delete(k)
                const s = q.toString()
                router.replace(`/monitoring-data${s ? `?${s}` : ''}`, { scroll: false })
              }}
              className="text-xs text-blue-500 hover:underline"
            >
              清除来源条件，继续查询
            </button>
          </div>
        </div>
      )}

      {/* 数据更新提示 */}
      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-400">数据更新至 2026年8月2日 18:00{category === 'settlement' ? '' : ''}</p>
        {category !== 'settlement' && records.length > 0 && (
          <p className="text-xs text-gray-500">当前查询到 {records.length} 条{categoryLabel}相关记录</p>
        )}
      </div>

      {/* 数据分类页签 */}
      <div className="flex gap-0 border-b">
        {MONITORING_DATA_CATEGORIES.map(c => (
          <button
            key={c.slug}
            onClick={() => switchCategory(c.slug)}
            className={cn(
              'px-4 py-2 text-sm border-b-2',
              category === c.slug ? 'border-blue-600 text-blue-600 font-medium' : 'border-transparent text-gray-500',
            )}
          >
            {c.label}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2 text-xs text-gray-500">
          <span>时间范围</span>
          <select className="border rounded px-2 py-1" value={timeRange} onChange={e => setParam('timeRange', e.target.value)}>
            {TIME_RANGES.map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
      </div>

      {/* 结算数据：数据能力缺口 */}
      {category === 'settlement' && (
        <Card>
          <CardContent className="py-8">
            <div className="text-center space-y-4">
              <Database className="h-10 w-10 text-gray-300 mx-auto" />
              <div>
                <p className="text-base font-medium text-gray-700">当前原型尚未接入结算数据，本页暂不提供结算数据查询。</p>
                <div className="mt-4 text-sm text-gray-600 space-y-1 max-w-lg mx-auto text-left bg-gray-50 rounded-lg p-4">
                  <p><span className="font-medium">当前已接入的数据范围：</span>主体与账号、交易申报、成交与出清、系统访问、市场运行参考。</p>
                  <p><span className="font-medium">结算数据未来可能支持的业务场景：</span>成交与结算一致性核实、损失额或收益影响估算、异常成交场景证据补充。</p>
                  <p><span className="font-medium">当前缺口不影响：</span>已实现的交易申报、成交与出清及系统访问查询功能。</p>
                </div>
              </div>
              <p className="text-xs text-gray-400">结算数据能力为数据缺口，不纳入本次已实现范围。</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 非结算数据分类的正常查询 */}
      {category !== 'settlement' && (
      <>
      <Card>
        <CardHeader className="pb-2">
          <CategoryFilter
            category={category}
            params={params}
            setParam={setParam}
            categoryLabel={categoryLabel}
          />
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                {CATEGORY_COLUMNS[category].map(col => (
                  <TableHead key={col}>{COLUMN_LABELS[col] ?? col}</TableHead>
                ))}
                <TableHead>关联事项</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={CATEGORY_COLUMNS[category].length + 2} className="text-center text-sm text-gray-500 py-8">
                    <div className="space-y-1">
                      {sourceResult || sourceClue ? (
                        <p>当前来源对象在该分类下未找到直接关联的业务记录。</p>
                      ) : params.keyword || params.entityId ? (
                        <p>当前条件下未找到相关业务记录。</p>
                      ) : (
                        <p>当前时间范围内暂无该分类的业务记录。</p>
                      )}
                      <p className="text-xs text-gray-400">可尝试清除筛选、扩大时间范围或切换数据分类。</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                records.map(r => (
                  <TableRow
                    key={r.id}
                    className={cn(
                      'cursor-pointer hover:bg-gray-50',
                      highlightIds.has(r.id) && 'bg-blue-50',
                      selectedRecord?.id === r.id && 'bg-blue-100',
                    )}
                    onClick={() => openRecord(r.id)}
                  >
                    {CATEGORY_COLUMNS[category].map(col => {
                      if (col === 'businessStatus' || col === 'dataQuality') {
                        return (
                          <TableCell key={col}>
                            <Badge className={cn('text-[10px]', statusColors[r[col]] ?? 'bg-gray-100 text-gray-600')}>{r[col]}</Badge>
                          </TableCell>
                        )
                      }
                      return (
                        <TableCell key={col} className="text-xs">
                          {col === 'detailSummary' ? (
                            <span className="max-w-[280px] block">{r.detailSummary}</span>
                          ) : col === 'entityName' ? (
                            <Link
                              href={`/market-entities/${r.entityId}`}
                              className="text-blue-700 hover:underline"
                              onClick={e => e.stopPropagation()}
                            >
                              {r.entityName}
                            </Link>
                          ) : (
                            recValue(r, col)
                          )}
                        </TableCell>
                      )
                    })}
                    <TableCell className="text-xs">
                      {r.associatedResultIds.length + r.associatedClueIds.length > 0 ? (
                        <span className="text-blue-700">{r.associatedResultIds.length + r.associatedClueIds.length}项</span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <button onClick={() => openRecord(r.id)} className="text-xs text-blue-600 hover:underline">
                        详情
                      </button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <div className="flex items-center gap-4 mt-3">
            {selectedRecord && selectedChain.length > 0 && (
              <button
                onClick={() => setShowChain(s => !s)}
                className="text-xs text-blue-600 hover:underline"
              >
                {showChain ? '收起操作链' : '查看完整操作链'}
              </button>
            )}
            <button onClick={() => setExportOpen(true)} className="text-xs text-blue-600 hover:underline">
              导出当前查询结果
            </button>
          </div>
        </CardContent>
      </Card>

      {/* 主体与账号：账号备案参考表 */}
      {category === 'accounts' && (
        <Card>
          <CardHeader><CardTitle className="text-base">账号与凭证（备案）</CardTitle></CardHeader>
          <CardContent>
            <p className="text-xs text-gray-500 mb-2">匹配账号 {matchingAccounts.length} 个（含主体与账号记录中的账号）。</p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>账号/凭证</TableHead>
                  <TableHead>主体</TableHead>
                  <TableHead>操作人员</TableHead>
                  <TableHead>代理机构</TableHead>
                  <TableHead>关系状态</TableHead>
                  <TableHead>生效时间</TableHead>
                  <TableHead>权限范围</TableHead>
                  <TableHead>授权任务</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {matchingAccounts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-sm text-gray-500 py-6">当前条件下未匹配到账号或凭证。</TableCell>
                  </TableRow>
                ) : (
                  matchingAccounts.map(a => (
                    <TableRow key={a.id}>
                      <TableCell className="text-xs">
                        <Link href={`/market-entities/${a.entityId}?tab=relationships`} className="text-blue-700 hover:underline">{a.accountCode}</Link>
                      </TableCell>
                      <TableCell className="text-xs">{a.entityName}</TableCell>
                      <TableCell className="text-xs">{a.operatorName}</TableCell>
                      <TableCell className="text-xs">{a.agencyName ?? '—'}</TableCell>
                      <TableCell>
                        <Badge className={cn('text-[10px]', a.relationStatus === '已确认' || a.relationStatus === '已备案' ? 'bg-green-100 text-green-800' : a.relationStatus === '待核实' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800')}>
                          {a.relationStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">{a.effectiveTime}</TableCell>
                      <TableCell className="text-xs max-w-[200px]">{a.permissionScope}</TableCell>
                      <TableCell className="text-xs">{a.authorizedTasks.join('、') || '—'}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            <p className="text-xs text-gray-400 mt-2">账号关系只说明可核验的归属与授权联系，不自动表示异常。</p>
          </CardContent>
        </Card>
      )}

      {/* 申报操作链 */}
      {selectedRecord && selectedChain.length > 1 && showChain && (
        <OperationChain chain={selectedChain} activeId={selectedRecord.id} onSelect={openRecord} />
      )}

      {/* 记录详情抽屉 */}
      <DetailDrawer open={Boolean(selectedRecord)} onClose={closeRecord} title="记录详情" widthClass="w-[640px] max-w-[92vw]">
        {selectedRecord && (
          <RecordDetailDrawerContent record={selectedRecord} chain={selectedChain} onOpenRecord={openRecord} />
        )}
      </DetailDrawer>

      {/* 导出演示 */}
      <ExportDialog
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        categoryLabel={categoryLabel}
        recordCount={records.length}
        timeRange={timeRange}
        filterSummary={params.keyword ?? ''}
      />
      </>
      )}
    </div>
  )
}

function CategoryFilter({
  category,
  params,
  setParam,
  categoryLabel,
}: {
  category: CategorySlug
  params: ListParams
  setParam: (key: string, value?: string | null) => void
  categoryLabel: string
}) {
  const common = (
    <>
      <label className="text-gray-500">主体</label>
      <select className="border rounded px-2 py-1" value={params.entityId ?? ''} onChange={e => setParam('entityId', e.target.value || null)}>
        <option value="">全部</option>
        {getEntityOptions(categoryLabel).map(e => (
          <option key={e.id} value={e.id}>{e.name}</option>
        ))}
      </select>
      <label className="text-gray-500">搜索</label>
      <input
        className="border rounded px-2 py-1 text-xs w-40"
        placeholder="记录编号、主体或账号"
        defaultValue={params.keyword ?? ''}
        onKeyDown={e => {
          if (e.key === 'Enter') setParam('keyword', (e.target as HTMLInputElement).value || null)
        }}
      />
    </>
  )

  if (category === 'accounts') {
    return (
      <div className="flex items-center gap-2 text-xs flex-wrap">
        {common}
        <label className="text-gray-500">主体类型</label>
        <select className="border rounded px-2 py-1" value={params.accountEntityType ?? ''} onChange={e => setParam('accountEntityType', e.target.value || null)}>
          <option value="">全部</option>
          {['发电企业', '售电公司', '电力用户', '聚合商', '储能主体', '技术服务主体'].map(t => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <label className="text-gray-500">账号/凭证</label>
        <input className="border rounded px-2 py-1 text-xs w-32" placeholder="账号编码" defaultValue={params.accountCode ?? ''} onKeyDown={e => { if (e.key === 'Enter') setParam('accountCode', (e.target as HTMLInputElement).value || null) }} />
        <label className="text-gray-500">操作人员</label>
        <input className="border rounded px-2 py-1 text-xs w-28" placeholder="人员" defaultValue={params.operatorName ?? ''} onKeyDown={e => { if (e.key === 'Enter') setParam('operatorName', (e.target as HTMLInputElement).value || null) }} />
        <label className="text-gray-500">代理机构</label>
        <input className="border rounded px-2 py-1 text-xs w-28" placeholder="代理" defaultValue={params.agencyName ?? ''} onKeyDown={e => { if (e.key === 'Enter') setParam('agencyName', (e.target as HTMLInputElement).value || null) }} />
        <label className="text-gray-500">关系状态</label>
        <select className="border rounded px-2 py-1" value={params.relationStatus ?? ''} onChange={e => setParam('relationStatus', e.target.value || null)}>
          <option value="">全部</option>
          {['已确认', '已备案', '待核实', '已失效', '存在争议'].map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
    )
  }

  if (category === 'submission') {
    return (
      <div className="flex items-center gap-2 text-xs flex-wrap">
        {common}
        <label className="text-gray-500">操作类型</label>
        <select className="border rounded px-2 py-1" value={params.opType ?? ''} onChange={e => setParam('opType', e.target.value || null)}>
          <option value="">全部</option>
          {['初始申报', '修改', '撤回', '重新申报', '最终确认'].map(t => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <label className="text-gray-500">申报状态</label>
        <select className="border rounded px-2 py-1" value={params.businessStatus ?? ''} onChange={e => setParam('businessStatus', e.target.value || null)}>
          <option value="">全部</option>
          {['已提交', '已修改', '已撤回', '当前有效', '已撤销', '已确认', '已报备'].map(t => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>
    )
  }

  if (category === 'trade') {
    return (
      <div className="flex items-center gap-2 text-xs flex-wrap">
        {common}
        <label className="text-gray-500">出清状态</label>
        <select className="border rounded px-2 py-1" value={params.businessStatus ?? ''} onChange={e => setParam('businessStatus', e.target.value || null)}>
          <option value="">全部</option>
          {['出清完成', '正常', '异常', '已修正'].map(t => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>
    )
  }

  if (category === 'access') {
    return (
      <div className="flex items-center gap-2 text-xs flex-wrap">
        {common}
        <label className="text-gray-500">请求结果</label>
        <select className="border rounded px-2 py-1" value={params.businessStatus ?? ''} onChange={e => setParam('businessStatus', e.target.value || null)}>
          <option value="">全部</option>
          {['正常', '异常', '异常（关注）'].map(t => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2 text-xs flex-wrap">
      {common}
      <label className="text-gray-500">数据版本</label>
      <select className="border rounded px-2 py-1" value={params.businessStatus ?? ''} onChange={e => setParam('businessStatus', e.target.value || null)}>
        <option value="">全部</option>
        <option value="已修正">已修正</option>
        <option value="数据延迟">数据延迟</option>
        <option value="正常">正常</option>
      </select>
    </div>
  )
}

function getEntityOptions(categoryLabel: string): { id: string; name: string }[] {
  const ids = new Set<string>()
  for (const r of getDataRecords({ category: categoryLabel })) {
    if (r.entityId) ids.add(r.entityId)
  }
  return Array.from(ids)
    .map(id => ({ id, name: getEntityById(id)?.name ?? id }))
    .sort((a, b) => a.id.localeCompare(b.id))
}

function OperationChain({
  chain,
  activeId,
  onSelect,
}: {
  chain: MonitoringDataRecord[]
  activeId: string
  onSelect: (id: string) => void
}) {
  const order = chain.sort((a, b) => a.operationTime.localeCompare(b.operationTime))
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">完整操作链（{order.length}个节点）</CardTitle></CardHeader>
      <CardContent>
        <div className="flex items-center gap-1 flex-wrap">
          {order.map((r, i) => (
            <div key={r.id} className="flex items-center gap-1">
              <button
                onClick={() => onSelect(r.id)}
                className={cn(
                  'text-[11px] px-2 py-1 rounded border text-left',
                  r.id === activeId ? 'border-blue-400 bg-blue-50 text-blue-800' : 'border-gray-200 bg-white text-gray-700 hover:border-blue-200',
                )}
              >
                <div className="font-medium">{formatDateTime(r.operationTime)}</div>
                <div>{r.operationType}</div>
                <div className="text-[10px] text-gray-400">
                  {r.price && r.price !== '—' ? `${r.price}元/MWh` : ''} {r.quantity && r.quantity !== '—' ? `${r.quantity}MWh` : ''}
                </div>
              </button>
              {i < order.length - 1 && <span className="text-gray-300">→</span>}
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-2">点击任一节点可查看对应原始记录。操作链展示申报从初始到最终状态的完整变化过程。</p>
      </CardContent>
    </Card>
  )
}

function RecordDetailDrawerContent({
  record,
  chain,
  onOpenRecord,
}: {
  record: MonitoringDataRecord
  chain: MonitoringDataRecord[]
  onOpenRecord: (id: string) => void
}) {
  const [showTechnical, setShowTechnical] = useState(false)
  const supports = record.recordRelations ?? []

  return (
    <div className="space-y-4 text-sm">
      {/* 业务含义 */}
      <div>
        <h4 className="text-xs font-medium text-gray-500 mb-1">业务含义</h4>
        <p className="text-gray-800">{record.detailSummary}</p>
        {supports.length > 0 && (
          <ul className="mt-1 space-y-0.5">
            {supports.filter(s => s.resultId || s.clueId).map((s, i) => (
              <li key={i} className="text-xs text-gray-500">该记录支持：{s.supports}</li>
            ))}
          </ul>
        )}
      </div>

      {/* 主体和账号关系 */}
      <div className="grid grid-cols-2 gap-2">
        <Field label="记录编号" value={record.id} />
        <Field label="业务时间" value={formatDateTime(record.operationTime)} />
        <Field label="涉及主体" value={record.entityName} />
        <Field label="操作账号/凭证" value={record.operationAccount ?? record.rawFields['账号'] ?? '—'} />
        <Field label="业务状态" value={record.businessStatus} />
        <Field label="数据质量状态" value={record.dataQuality} />
      </div>

      {/* 前后变化 */}
      <div>
        <h4 className="text-xs font-medium text-gray-500 mb-1">前后变化</h4>
        {chain.length > 1 ? (
          <div className="flex items-center gap-1 flex-wrap">
            {chain
              .slice()
              .sort((a, b) => a.operationTime.localeCompare(b.operationTime))
              .map((r, i) => (
                <div key={r.id} className="flex items-center gap-1">
                  <button onClick={() => onOpenRecord(r.id)} className={cn('text-[10px] px-1.5 py-0.5 rounded border', r.id === record.id ? 'bg-blue-50 border-blue-300 text-blue-700' : 'text-gray-500 border-gray-200')}>
                    {formatDateTime(r.operationTime)} {r.operationType}
                  </button>
                  {i < chain.length - 1 && <span className="text-gray-300">→</span>}
                </div>
              ))}
          </div>
        ) : (
          <p className="text-xs text-gray-500">
            {record.previousRecordId ? `前一条：${record.previousRecordId}` : '无前序记录'}
            {record.nextRecordId ? `；后一条：${record.nextRecordId}` : ''}
          </p>
        )}
      </div>

      {/* 原始内容 */}
      <div>
        <h4 className="text-xs font-medium text-gray-500 mb-1">原始内容</h4>
        <div className="border rounded divide-y">
          {Object.entries(record.rawFields).map(([k, v]) => (
            <div key={k} className="flex justify-between px-2 py-1 text-xs">
              <span className="text-gray-400">{k}</span>
              <span className="text-gray-700">{v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 来源和时间 */}
      <div className="grid grid-cols-2 gap-2">
        <Field label="来源系统" value={record.sourceSystem} />
        <Field label="同步时间" value={formatDateTime(record.syncTime)} />
      </div>

      {/* 关联监测结果 */}
      <div>
        <h4 className="text-xs font-medium text-gray-500 mb-1">关联风险监测结果</h4>
        {record.associatedResultIds.length > 0 ? (
          <div className="space-y-1">
            {record.associatedResultIds.map(id => {
              const r = getResultById(id)
              const support = supports.find(s => s.resultId === id)?.supports
              return (
                <div key={id} className="text-xs text-gray-600 flex items-center gap-2 flex-wrap">
                  <Link href={`/monitoring-results/${id}`} className="text-blue-600 hover:underline">{id}</Link>
                  <span className="text-gray-400">｜{r?.scenarioName ?? ''}</span>
                  {support && <span className="text-gray-500">｜{support}</span>}
                </div>
              )
            })}
          </div>
        ) : (
          <p className="text-xs text-gray-400">本条记录暂未关联风险监测结果。</p>
        )}
      </div>

      {/* 关联异常行为线索 */}
      <div>
        <h4 className="text-xs font-medium text-gray-500 mb-1">关联异常行为线索</h4>
        {record.associatedClueIds.length > 0 ? (
          <div className="space-y-1">
            {record.associatedClueIds.map(id => {
              const c = getClueById(id)
              const support = supports.find(s => s.clueId === id)?.supports
              return (
                <div key={id} className="text-xs text-gray-600 flex items-center gap-2 flex-wrap">
                  <Link href={`/clues/${id}`} className="text-blue-600 hover:underline">{id}</Link>
                  <span className="text-gray-400">｜{c?.stage ?? ''}</span>
                  {support && <span className="text-gray-500">｜{support}</span>}
                </div>
              )
            })}
          </div>
        ) : (
          <p className="text-xs text-gray-400">本条记录暂未关联异常行为线索。</p>
        )}
        <p className="text-[10px] text-gray-400 mt-1">记录关联异常行为线索不代表记录本身为异常数据。</p>
      </div>

      {/* 版本和修正记录 */}
      <div>
        <h4 className="text-xs font-medium text-gray-500 mb-1">版本和修正记录</h4>
        {record.versions && record.versions.length > 0 ? (
          <div className="space-y-2">
            {record.versions
              .slice()
              .sort((a, b) => a.version - b.version)
              .map(v => (
                <div key={v.version} className={cn('border rounded p-2 text-xs', v.isCurrent ? 'border-green-200 bg-green-50' : 'border-gray-200')}>
                  <div className="flex justify-between">
                    <span className="font-medium">版本{v.version}</span>
                    <span className={v.isCurrent ? 'text-green-700' : 'text-gray-400'}>{v.isCurrent ? '当前有效版本' : '历史版本'}</span>
                  </div>
                  <div className="text-gray-500 mt-0.5">
                    同步时间：{formatDateTime(v.syncTime)}｜来源：{v.sourceSystem}
                  </div>
                  {v.correctionReason && <div className="text-gray-500">修正原因：{v.correctionReason}（{v.correctionSource}）</div>}
                  {Object.keys(v.changedFields).length > 0 && (
                    <div className="text-gray-500">变更字段：{Object.entries(v.changedFields).map(([k, val]) => `${k}=${val}`).join('；')}</div>
                  )}
                </div>
              ))}
          </div>
        ) : (
          <p className="text-xs text-gray-500">数据版本：v{record.version}，当前有效{record.dataQuality === '已修正' ? '（数据已修正，页面展示最新有效版本）' : ''}</p>
        )}
      </div>

      {/* 技术信息（折叠） */}
      <div>
        <button onClick={() => setShowTechnical(s => !s)} className="text-xs text-gray-500 hover:text-gray-700 inline-flex items-center gap-1">
          {showTechnical ? '收起' : '展开'}技术信息
        </button>
        {showTechnical && (
          <div className="border rounded divide-y mt-1">
            <div className="flex justify-between px-2 py-1 text-xs">
              <span className="text-gray-400">数据唯一标识</span>
              <span className="text-gray-700">{record.id}</span>
            </div>
            {Object.entries(record.technicalInfo ?? {}).map(([k, v]) => (
              <div key={k} className="flex justify-between px-2 py-1 text-xs">
                <span className="text-gray-400">{k}</span>
                <span className="text-gray-700">{v}</span>
              </div>
            ))}
            {record.maskedFields && record.maskedFields.length > 0 && (
              <div className="px-2 py-1 text-xs text-gray-400">敏感字段已脱敏：{record.maskedFields.join('、')}</div>
            )}
          </div>
        )}
      </div>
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

function ExportDialog({
  open,
  onClose,
  categoryLabel,
  recordCount,
  timeRange,
  filterSummary,
}: {
  open: boolean
  onClose: () => void
  categoryLabel: string
  recordCount: number
  timeRange: string
  filterSummary: string
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={onClose}>
      <div className="bg-white rounded-lg border shadow-xl w-[480px] p-5" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-gray-900">导出当前查询结果</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-3 space-y-2 text-sm">
          <Field label="数据分类" value={categoryLabel} />
          <Field label="记录数量" value={`${recordCount} 条`} />
          <Field label="数据时间范围" value={timeRange} />
          <Field label="查询条件" value={filterSummary || '无附加关键词'} />
          <Field label="是否包含敏感字段" value="包含（账号、设备、网络地址等，按权限脱敏）" />
          <Field label="导出用途" value="现场核实 / 归档备查（原型演示）" />
        </div>
        <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded px-3 py-2 text-xs text-yellow-800">
          当前为原型演示，不执行生产数据导出。正式导出将依据数据类型、主体范围、敏感程度和用户权限进行控制。
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onClose} className="text-xs px-3 py-1.5 border rounded text-gray-600">取消</button>
          <button onClick={onClose} className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded">确认（演示）</button>
        </div>
      </div>
    </div>
  )
}

