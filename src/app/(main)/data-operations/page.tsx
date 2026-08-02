'use client'

import { Suspense, useState, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import Link from 'next/link'
import { parseListParams } from '@/lib/search-params'
import { getEntityById } from '@/mocks/selectors'

const CURRENT_ISSUES = [
  {
    id: 'DQ-20260802-0001', time: '2026-08-02 18:20', summary: '现货市场成交均价尚未到达，影响价格偏离计算',
    type: '数据延迟' as const, impact: '暂不可监测' as const, scenarios: 'R3-S01', scenariosCount: 1,
    status: '处理中' as const, assignee: '王某', progress: '数据补传中',
    affects: '同场市场均价比较、成交价格偏离度、连续偏离天数',
    notAffects: '主体实际成交价格、成交电量和交易时间',
    scope: { time: '8月2日全天', entities: 86, scenarios: 1, pendingResults: 24 },
  },
  {
    id: 'DQ-20260802-0002', time: '2026-08-01 09:00', summary: '12个交易账号暂未关联至责任主体',
    type: '关系未关联' as const, impact: '部分受影响' as const, scenarios: 'R2-S02、R6-S05', scenariosCount: 2,
    status: '待处理' as const, assignee: '待分派', progress: '待核对关系',
    affects: '按主体归集访问行为和设备关联分析', notAffects: '按账号查询以及具体访问记录查看',
    scope: { time: '持续', entities: 12, scenarios: 2, affectedResults: '部分' },
  },
  {
    id: 'DQ-20260802-0003', time: '2026-08-02 16:00', summary: '历史成交记录已修正，6条结果待重算',
    type: '数据修正' as const, impact: '待确认影响' as const, scenarios: 'R3-S01、R3-S08', scenariosCount: 2,
    status: '已恢复待重算' as const, assignee: '李某', progress: '影响已明确，等待重算',
    affects: '6条风险监测结果需要重新计算（其中1条已生成异常行为线索）', notAffects: '其他主体成交记录',
    scope: { time: '8月1日', entities: 6, scenarios: 2, pendingResults: 6, affectedClues: 1 },
  },
  {
    id: 'DQ-20260801-0004', time: '2026-08-01 14:00', summary: 'R2-S03十段报价数据不完整',
    type: '数据不完整' as const, impact: '部分受影响' as const, scenarios: 'R2-S03', scenariosCount: 1,
    status: '处理中' as const, assignee: '赵某', progress: '等待报价补充数据',
    affects: '部分主体报价无法完整获取十段，影响精确相似性计算', notAffects: '已获取的报价段仍可进行比较',
    scope: { time: '8月1日', entities: 8, scenarios: 1, pendingResults: 0 },
  },
  {
    id: 'DQ-20260730-0005', time: '2026-07-30 10:00', summary: '设备标识缺失，影响跨主体设备关系分析',
    type: '数据缺失' as const, impact: '部分受影响' as const, scenarios: 'R2-S02', scenariosCount: 1,
    status: '待处理' as const, assignee: '待分派', progress: '待核查设备信息',
    affects: '跨主体设备共用分析', notAffects: '账号登录时间、申报记录和公网网络地址查询',
    scope: { time: '持续', entities: 5, scenarios: 1, affectedResults: 2 },
  },
  {
    id: 'DQ-20260728-0006', time: '2026-07-28 08:00', summary: '市场关门时间缺失，部分场景时间窗口判断暂不可完成',
    type: '数据缺失' as const, impact: '部分受影响' as const, scenarios: 'R2-S10、R2-S11', scenariosCount: 2,
    status: '已恢复待重算' as const, assignee: '张某', progress: '数据已恢复，待重算',
    affects: '关门前时间窗口判断', notAffects: '其他非时间窗口相关场景',
    scope: { time: '7月28日', entities: 25, scenarios: 2, pendingResults: 8 },
  },
]

const HISTORY_ISSUES = [
  { id: 'DQ-20260720-0001', summary: '系统接口超时导致计算失败', type: '计算失败', impact: '暂不可监测', closeTime: '2026-07-21', result: '完成重算，18条结果恢复' },
  { id: 'DQ-20260615-0002', summary: '交易系统数据同步延迟', type: '数据延迟', impact: '部分受影响', closeTime: '2026-06-16', result: '同步恢复，影响结果已更新' },
]

const typeColors: Record<string, string> = { '数据延迟': 'bg-yellow-100 text-yellow-800', '关系未关联': 'bg-orange-100 text-orange-800', '数据修正': 'bg-purple-100 text-purple-800', '数据不完整': 'bg-yellow-100 text-yellow-800', '数据缺失': 'bg-red-100 text-red-800', '计算失败': 'bg-red-100 text-red-800' }
const impactColors: Record<string, string> = { '暂不可监测': 'bg-red-100 text-red-800', '部分受影响': 'bg-yellow-100 text-yellow-800', '待确认影响': 'bg-orange-100 text-orange-800' }
const statusColors: Record<string, string> = { '待处理': 'bg-blue-100 text-blue-800', '处理中': 'bg-yellow-100 text-yellow-800', '已恢复待重算': 'bg-orange-100 text-orange-800', '重算中': 'bg-purple-100 text-purple-800', '待业务复核': 'bg-orange-100 text-orange-800', '已完成': 'bg-green-100 text-green-800' }

function DataOperationsView() {
  const searchParams = useSearchParams()
  const params = useMemo(() => parseListParams(searchParams), [searchParams])
  const entity = params.entityId ? getEntityById(params.entityId) : undefined
  const [tab, setTab] = useState<'current' | 'history'>('current')
  const [selectedIssue, setSelectedIssue] = useState<string | null>(null)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">数据运行监测</h1>
        <p className="text-sm text-gray-500 mt-0.5">查看数据、关联和计算问题对风险监测业务造成的影响</p>
      </div>

      {/* 主体来源上下文 */}
      {entity && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 text-sm text-blue-800 flex items-center gap-2">
          <span>
            从市场主体详情进入：正在查看与
            <Link href={`/market-entities/${entity.id}?tab=overview`} className="font-medium underline mx-1">{entity.name}</Link>
            有关的数据问题。
          </span>
          <Link href={`/market-entities/${entity.id}?tab=overview`} className="ml-auto text-xs text-blue-600 hover:underline">
            返回市场主体
          </Link>
        </div>
      )}
      {entity && entity.dataStatus !== '数据完整' && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-2.5 text-sm text-yellow-800">
          该主体整体数据状态为“{entity.dataStatus}”。数据不完整只表示暂无法完成部分关联分析，不构成主体异常认定。
        </div>
      )}

      <div className="flex gap-0 border-b">
        <button onClick={() => setTab('current')} className={`px-4 py-2 text-sm border-b-2 ${tab === 'current' ? 'border-blue-600 text-blue-600 font-medium' : 'border-transparent text-gray-500'}`}>当前问题</button>
        <button onClick={() => setTab('history')} className={`px-4 py-2 text-sm border-b-2 ${tab === 'history' ? 'border-blue-600 text-blue-600 font-medium' : 'border-transparent text-gray-500'}`}>历史问题</button>
      </div>

      {tab === 'current' && (
        <div className="grid grid-cols-5 gap-3">
          <StatCard label="当前问题" value="6项" />
          <StatCard label="部分受影响场景" value="3个" color="yellow" />
          <StatCard label="暂不可监测" value="1个" color="red" />
          <StatCard label="待重算结果" value="18条" color="orange" />
          <StatCard label="待复核线索" value="2条" color="orange" />
        </div>
      )}

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <span>问题类型</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
            <span>影响程度</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
            <span>处理状态</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
            <span>场景</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
            <span className="ml-auto">搜索</span><input className="border rounded px-1 py-0.5 text-xs w-36" placeholder="数据名称、场景或编号" />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>问题摘要</TableHead><TableHead>影响程度</TableHead><TableHead>影响场景</TableHead><TableHead>状态</TableHead><TableHead>进展</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tab === 'current' && CURRENT_ISSUES.map(issue => (
                <TableRow key={issue.id} className={`cursor-pointer hover:bg-gray-50 ${selectedIssue === issue.id ? 'bg-blue-50' : ''}`}
                  onClick={() => setSelectedIssue(issue.id)}>
                  <TableCell>
                    <span className="text-sm text-gray-900">{issue.summary}</span>
                    <div><Badge className={`text-[10px] ${typeColors[issue.type]}`}>{issue.type}</Badge></div>
                  </TableCell>
                  <TableCell><Badge className={`text-[10px] ${impactColors[issue.impact]}`}>{issue.impact}</Badge></TableCell>
                  <TableCell className="text-xs">{issue.scenarios}</TableCell>
                  <TableCell><Badge className={`text-[10px] ${statusColors[issue.status]}`}>{issue.status}</Badge></TableCell>
                  <TableCell className="text-xs text-gray-500">{issue.progress}</TableCell>
                </TableRow>
              ))}
              {tab === 'history' && HISTORY_ISSUES.map(issue => (
                <TableRow key={issue.id}>
                  <TableCell>
                    <span className="text-sm text-gray-900">{issue.summary}</span>
                    <div><Badge className={`text-[10px] ${typeColors[issue.type] || 'bg-gray-100 text-gray-600'}`}>{issue.type}</Badge></div>
                  </TableCell>
                  <TableCell><Badge className={`text-[10px] ${impactColors[issue.impact] || 'bg-gray-100 text-gray-600'}`}>{issue.impact}</Badge></TableCell>
                  <TableCell className="text-xs text-gray-400">{issue.closeTime}</TableCell>
                  <TableCell className="text-xs text-gray-400">已完成</TableCell>
                  <TableCell className="text-xs text-gray-400">{issue.result}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Issue Detail */}
      {selectedIssue && tab === 'current' && (() => {
        const issue = CURRENT_ISSUES.find(i => i.id === selectedIssue)!
        return (
          <Card>
            <CardHeader><CardTitle className="text-base">问题详情：{issue.id}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm font-medium text-gray-900">{issue.summary}</p>
                <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                  <span>影响程度：<Badge className={`text-[10px] ${impactColors[issue.impact]}`}>{issue.impact}</Badge></span>
                  <span>状态：<Badge className={`text-[10px] ${statusColors[issue.status]}`}>{issue.status}</Badge></span>
                  <span>负责人：{issue.assignee}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-xs font-medium text-red-700 mb-1">影响什么</h4>
                  <ul className="list-disc list-inside text-xs text-red-600 space-y-0.5">
                    {issue.affects.split('、').map((a, i) => <li key={i}>{a}</li>)}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-medium text-green-700 mb-1">不影响什么</h4>
                  <ul className="list-disc list-inside text-xs text-green-600 space-y-0.5">
                    {issue.notAffects.split('、').map((a, i) => <li key={i}>{a}</li>)}
                  </ul>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-medium text-gray-500 mb-1">影响范围</h4>
                <div className="text-xs text-gray-600 flex gap-4 flex-wrap">
                  <span>时间：{issue.scope.time}</span><span>|</span>
                  <span>主体：{issue.scope.entities}家</span><span>|</span>
                  <span>场景：{issue.scope.scenarios}个</span><span>|</span>
                  <span>待形成结果：{issue.scope.pendingResults}条</span>
                  {issue.scope.affectedClues && <><span>|</span><span className="text-red-600">在办线索：{issue.scope.affectedClues}条</span></>}
                </div>
              </div>

              <div className="flex gap-3">
                <Link href={`/scenarios/${issue.scenarios.split('、')[0]}`} className="text-xs text-blue-600 hover:underline">查看受影响场景</Link>
                <button className="text-xs text-blue-600 hover:underline">更新处理进展</button>
              </div>
            </CardContent>
          </Card>
        )
      })()}
    </div>
  )
}

function StatCard({ label, value, color = 'default' }: { label: string; value: string; color?: string }) {
  const colors: Record<string, string> = { default: '', yellow: 'text-yellow-700', red: 'text-red-700', orange: 'text-orange-700' }
  return (
    <div className="bg-white rounded-lg border p-3 text-center">
      <div className={`text-2xl font-bold ${colors[color] || ''}`}>{value}</div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  )
}

export default function DataOperationsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-400">正在加载数据运行监测…</div>}>
      <DataOperationsView />
    </Suspense>
  )
}
