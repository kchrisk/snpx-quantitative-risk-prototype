'use client'

import { useCallback, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { UserPlus } from 'lucide-react'
import { parseListParams, updateParam } from '@/lib/search-params'
import {
  CLUE_STAGES,
  CLUE_SOURCES,
  MONITORING_LEVELS,
  DEADLINE_STATUSES,
  RECOGNITION_RESULTS,
  CLUE_SORTS,
} from '@/config/filter-options'
import { getClues, getClueStats, sortCluesByUrgency, getScenarioById } from '@/mocks/selectors'
import type { AbnormalBehaviorClue } from '@/domains/types'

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
  重复发生: 'bg-orange-100 text-orange-800',
  提示函后再次发生: 'bg-orange-100 text-orange-800',
  一般: 'bg-yellow-100 text-yellow-800',
  首次发现: 'bg-blue-100 text-blue-800',
  待专业影响核查: 'bg-purple-100 text-purple-800',
  无: 'bg-gray-100 text-gray-600',
}
const MOCK_PEOPLE = ['张建国', '李思琪', '王建伟', '赵志强', '陈明辉']

export function CluesView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useMemo(() => parseListParams(searchParams), [searchParams])
  const tab: 'active' | 'closed' = params.tab === 'closed' ? 'closed' : 'active'
  const isActive = tab === 'active'

  const [assignTarget, setAssignTarget] = useState<AbnormalBehaviorClue | null>(null)
  const [localAssignee, setLocalAssignee] = useState<Record<string, string>>({})

  const setParam = useCallback(
    (key: string, value?: string | null) => {
      router.replace(`/clues${updateParam(searchParams, key, value)}`, { scroll: false })
    },
    [router, searchParams],
  )

  const switchTab = (t: 'active' | 'closed') => {
    router.replace(`/clues?tab=${t}`, { scroll: false })
  }

  const filter = useMemo(
    () => ({
      tab,
      scenarioId: params.scenarioId,
      stage: params.clueStage,
      monitoringLevel: params.monitoringLevel,
      assignee: params.owner,
      deadlineStatus: params.deadlineStatus,
      source: params.source,
      recognitionResult: params.recognition,
      keyword: params.keyword,
    }),
    [tab, params.scenarioId, params.clueStage, params.monitoringLevel, params.owner, params.deadlineStatus, params.source, params.recognition, params.keyword],
  )

  const baseClues = useMemo(() => getClues(filter), [filter])
  const stats = useMemo(() => getClueStats(filter), [filter])

  // 快速筛选可用性：当前范围存在一般/严重等级才显示
  const activeScoped = useMemo(() => getClues({ ...filter, tab: 'active' }), [filter])
  const hasLevel = (l: string) => activeScoped.some(c => c.monitoringLevel === l)

  const sorted = useMemo(() => {
    const list = [...baseClues]
    switch (params.sort) {
      case 'time':
        list.sort((a, b) => b.formationTime.localeCompare(a.formationTime))
        break
      case 'deadline':
        list.sort((a, b) => a.deadline.localeCompare(b.deadline))
        break
      case 'scenario':
        list.sort((a, b) => a.scenarioId.localeCompare(b.scenarioId) || b.formationTime.localeCompare(a.formationTime))
        break
      case 'assignee':
        list.sort((a, b) => a.assignee.localeCompare(b.assignee))
        break
      case 'level':
        list.sort((a, b) => a.monitoringLevel.localeCompare(b.monitoringLevel) || b.formationTime.localeCompare(a.formationTime))
        break
      default:
        return sortCluesByUrgency(list)
    }
    return list
  }, [baseClues, params.sort])

  const assignees = useMemo(() => {
    const set = new Set(getClues({ tab: 'active' }).map(c => c.assignee))
    return Array.from(set).sort()
  }, [])

  const confirmAssign = (clue: AbnormalBehaviorClue, person: string) => {
    setLocalAssignee(prev => ({ ...prev, [clue.id]: person }))
    setAssignTarget(null)
  }

  const quickFilter = (key: string, value: string) => {
    if (params[key as keyof typeof params] === value) {
      setParam(key, null)
    } else {
      setParam(key, value)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">异常行为线索</h1>
          <p className="text-sm text-gray-500 mt-0.5">集中办理需要事实核实、认定和分类处置的事项</p>
        </div>
        <button
          className="border border-blue-600 text-blue-600 px-3 py-1.5 rounded text-sm hover:bg-blue-50"
          onClick={() => window.alert('登记其他来源线索（原型演示占位）')}
        >
          登记其他线索
        </button>
      </div>

      {/* 页签 */}
      <div className="flex gap-0 border-b">
        <button
          onClick={() => switchTab('active')}
          className={`px-4 py-2 text-sm font-medium border-b-2 ${isActive ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}
        >
          在办线索
        </button>
        <button
          onClick={() => switchTab('closed')}
          className={`px-4 py-2 text-sm font-medium border-b-2 ${!isActive ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}
        >
          已办结线索
        </button>
      </div>

      {isActive && (
        <>
          <div className="grid grid-cols-6 gap-3">
            <StatChip label="在办线索" value={`${stats.activeTotal}条`} />
            <StatChip label="待核实" value={`${stats.pendingVerify}条`} tone="blue" />
            <StatChip label="待认定" value={`${stats.pendingRecognition}条`} tone="orange" />
            <StatChip label="待处置/处置中" value={`${stats.pendingDisposal}条`} tone="purple" />
            <StatChip label="即将到期" value={`${stats.nearingDeadline}条`} tone="yellow" />
            <StatChip label="已超期" value={`${stats.overdue}条`} tone="red" />
          </div>

          {/* 快速筛选 */}
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-gray-600">快速筛选：</span>
            <button
              className={`border rounded px-2 py-0.5 ${params.clueStage === '待核实' ? 'bg-blue-600 text-white border-blue-600' : 'hover:bg-gray-100'}`}
              onClick={() => quickFilter('clueStage', '待核实')}
            >
              新生成
            </button>
            <button
              className={`border rounded px-2 py-0.5 ${params.deadlineStatus === '临期' ? 'bg-yellow-600 text-white border-yellow-600' : 'hover:bg-gray-100'}`}
              onClick={() => quickFilter('deadlineStatus', '临期')}
            >
              即将到期
            </button>
            <button
              className={`border rounded px-2 py-0.5 ${params.deadlineStatus === '已超期' ? 'bg-red-600 text-white border-red-600' : 'hover:bg-gray-100'}`}
              onClick={() => quickFilter('deadlineStatus', '已超期')}
            >
              已超期
            </button>
            {hasLevel('一般') && (
              <button
                className={`border rounded px-2 py-0.5 ${params.monitoringLevel === '一般' ? 'bg-yellow-600 text-white border-yellow-600' : 'hover:bg-gray-100'}`}
                onClick={() => quickFilter('monitoringLevel', '一般')}
              >
                一般
              </button>
            )}
            {hasLevel('严重') && (
              <button
                className={`border rounded px-2 py-0.5 ${params.monitoringLevel === '严重' ? 'bg-red-600 text-white border-red-600' : 'hover:bg-gray-100'}`}
                onClick={() => quickFilter('monitoringLevel', '严重')}
              >
                严重
              </button>
            )}
          </div>
        </>
      )}

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <label className="text-gray-500">办理阶段</label>
            <select
              className="border rounded px-2 py-1"
              value={params.clueStage ?? ''}
              onChange={e => setParam('clueStage', e.target.value || null)}
            >
              <option value="">全部</option>
              {CLUE_STAGES.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <label className="text-gray-500">场景</label>
            <select
              className="border rounded px-2 py-1"
              value={params.scenarioId ?? ''}
              onChange={e => setParam('scenarioId', e.target.value || null)}
            >
              <option value="">全部</option>
              {Array.from(new Set(getClues({ tab }).map(c => c.scenarioId))).sort().map(id => (
                <option key={id} value={id}>{id} {getScenarioById(id)?.name}</option>
              ))}
            </select>
            <label className="text-gray-500">等级/阶段</label>
            <select
              className="border rounded px-2 py-1"
              value={params.monitoringLevel ?? ''}
              onChange={e => setParam('monitoringLevel', e.target.value || null)}
            >
              <option value="">全部</option>
              {MONITORING_LEVELS.map(l => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
            <label className="text-gray-500">负责人</label>
            <select
              className="border rounded px-2 py-1"
              value={params.owner ?? ''}
              onChange={e => setParam('owner', e.target.value || null)}
            >
              <option value="">全部</option>
              {assignees.map(a => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
            <label className="text-gray-500">办理期限</label>
            <select
              className="border rounded px-2 py-1"
              value={params.deadlineStatus ?? ''}
              onChange={e => setParam('deadlineStatus', e.target.value || null)}
            >
              <option value="">全部</option>
              {DEADLINE_STATUSES.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            {!isActive && (
              <>
                <label className="text-gray-500">认定结果</label>
                <select
                  className="border rounded px-2 py-1"
                  value={params.recognition ?? ''}
                  onChange={e => setParam('recognition', e.target.value || null)}
                >
                  <option value="">全部</option>
                  {RECOGNITION_RESULTS.filter(r => r !== '尚未认定').map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </>
            )}
            <label className="text-gray-500 ml-1">来源</label>
            <select
              className="border rounded px-2 py-1"
              value={params.source ?? ''}
              onChange={e => setParam('source', e.target.value || null)}
            >
              <option value="">全部</option>
              {CLUE_SOURCES.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <label className="text-gray-500 ml-1">排序</label>
            <select
              className="border rounded px-2 py-1"
              value={params.sort ?? 'urgency'}
              onChange={e => setParam('sort', e.target.value)}
            >
              {CLUE_SORTS.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <div className="ml-auto flex items-center gap-1">
              <label className="text-gray-500">搜索</label>
              <input
                className="border rounded px-2 py-1 text-xs w-36"
                placeholder="线索编号、主体或事实"
                defaultValue={params.keyword ?? ''}
                onKeyDown={e => {
                  if (e.key === 'Enter') setParam('keyword', (e.target as HTMLInputElement).value || null)
                }}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {sorted.length === 0 ? (
            <p className="text-sm text-gray-500 py-6 text-center">当前筛选范围内暂无异常行为线索。</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[240px]">线索 / 主体与场景</TableHead>
                  <TableHead>监测等级/场景阶段</TableHead>
                  <TableHead>办理阶段</TableHead>
                  <TableHead>{isActive ? '负责人/期限' : '认定结果'}</TableHead>
                  <TableHead>{isActive ? '最新进展' : '处置结果'}</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map(c => {
                  const assignee = localAssignee[c.id] ?? c.assignee
                  return (
                    <TableRow key={c.id} className="align-top">
                      <TableCell>
                        <Link href={`/clues/${c.id}`} className="text-sm font-medium text-blue-700 hover:underline block">
                          {c.id}
                        </Link>
                        <div className="text-xs text-gray-600 mt-0.5">{c.entityName}</div>
                        <Link href={`/scenarios/${c.scenarioId}`} className="text-[10px] text-gray-400 hover:underline">
                          {c.scenarioName}
                        </Link>
                        <div className="text-[10px] text-gray-500 mt-0.5">事实：{c.factSummary.slice(0, 26)}…</div>
                      </TableCell>
                      <TableCell>
                        <Badge className={`text-[10px] ${levelColors[c.monitoringLevel] ?? ''}`}>{c.monitoringLevel}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={`text-[10px] ${stageColors[c.stage] ?? ''}`}>{c.stage}</Badge>
                      </TableCell>
                      {isActive ? (
                        <TableCell className="text-xs">
                          <div className="flex items-center gap-1">
                            <span>{assignee}</span>
                            {c.stage === '待核实' && (
                              <button
                                onClick={() => setAssignTarget(c)}
                                className="inline-flex items-center gap-0.5 text-[10px] text-blue-600 hover:underline"
                                title="分派负责人（仅当前演示会话生效）"
                              >
                                <UserPlus className="h-3 w-3" /> 分派
                              </button>
                            )}
                          </div>
                          <div className={`text-[10px] mt-0.5 ${c.deadlineStatus === '已超期' ? 'text-red-600 font-medium' : c.deadlineStatus === '临期' ? 'text-yellow-600' : 'text-gray-400'}`}>
                            {c.deadline} 到期
                            {c.deadlineStatus === '已超期' && '（已超期）'}
                            {c.deadlineStatus === '临期' && '（即将到期）'}
                          </div>
                        </TableCell>
                      ) : (
                        <TableCell className="text-xs">
                          <Badge className={`text-[10px] ${c.recognitionResult === '认定为异常行为' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                            {c.recognitionResult}
                          </Badge>
                        </TableCell>
                      )}
                      {isActive ? (
                        <TableCell className="text-xs text-gray-500 max-w-[180px]">{c.latestProgress}</TableCell>
                      ) : (
                        <TableCell className="text-xs text-gray-500 max-w-[180px]">
                          {c.disposal?.measures.join('、') ?? '无正式处置'}
                          <div className="text-[10px] text-gray-400 mt-0.5">{c.deadline} 办结</div>
                        </TableCell>
                      )}
                      <TableCell className="text-right">
                        <Link href={`/clues/${c.id}`} className="text-xs text-blue-600 hover:underline">
                          查看 ›
                        </Link>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
          <p className="text-xs text-gray-400 mt-2">
            共 {sorted.length} 项。监测等级/场景阶段与办理阶段、认定结果相互独立，未认定线索不显示认定性结论。
          </p>
        </CardContent>
      </Card>

      {/* 分派负责人演示弹窗 */}
      {assignTarget && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-lg shadow-xl p-5 w-[420px]">
            <h3 className="text-base font-bold text-gray-900">分派负责人</h3>
            <p className="text-sm text-gray-500 mt-1">
              线索 {assignTarget.id}（{assignTarget.entityName}）
            </p>
            <div className="mt-3">
              <span className="text-xs text-gray-500">选择负责人</span>
              <div className="grid grid-cols-2 gap-2 mt-1">
                {MOCK_PEOPLE.map(p => (
                  <button
                    key={p}
                    onClick={() => confirmAssign(assignTarget, p)}
                    className="border rounded px-3 py-2 text-sm text-left hover:bg-blue-50"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-xs text-orange-600 mt-3">
              本操作仅在当前原型演示会话中生效，刷新后恢复确定性Mock初始状态，不代表生产提交。
            </p>
            <div className="flex justify-end mt-3">
              <button className="border rounded px-3 py-1.5 text-sm hover:bg-gray-50" onClick={() => setAssignTarget(null)}>
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function StatChip({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'blue' | 'orange' | 'purple' | 'yellow' | 'red' }) {
  const tones: Record<string, string> = {
    default: 'text-gray-900',
    blue: 'text-blue-700',
    orange: 'text-orange-700',
    purple: 'text-purple-700',
    yellow: 'text-yellow-700',
    red: 'text-red-700',
  }
  return (
    <div className="bg-white rounded-lg border p-3 text-center">
      <div className={`text-xl font-bold ${tones[tone]}`}>{value}</div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  )
}
