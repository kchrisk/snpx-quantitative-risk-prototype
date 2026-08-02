'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import Link from 'next/link'

type ResultRow = { id: string; time: string; scenario: string; entity: string; fact: string; judgement: '达到线索生成条件' | '关注结果' | '留存结果' | '试算命中'; dataStatus: string; destination?: string }

const FORMAL_RESULTS: ResultRow[] = [
  { id: 'JR-20260802-0017', time: '2026-08-02 18:10', scenario: 'R2-S10 关门前频繁撤回并大幅调价', entity: '陕西示范能源一公司', fact: '关门前撤回4次，最大调价35%', judgement: '达到线索生成条件', destination: '已生成异常行为线索', dataStatus: '数据完整' },
  { id: 'JR-20260802-0018', time: '2026-08-02 17:40', scenario: 'R2-S03 多主体申报高度趋同', entity: '陕西示范能源一公司、陕西示范能源二公司', fact: '甲乙十段报价高度相似，间隔3秒', judgement: '关注结果', destination: '待查看', dataStatus: '数据完整' },
  { id: 'JR-20260802-0019', time: '2026-08-02 16:55', scenario: 'R3-S01 成交价持续偏离市场均价', entity: '西北示范售电公司', fact: '成交均价低于市场均价12%，第1天', judgement: '关注结果', destination: '持续关注中', dataStatus: '数据完整' },
  { id: 'JR-20260802-0020', time: '2026-08-02 15:30', scenario: 'R6-S05 高频或越权访问异常', entity: 'API技术服务主体A', fact: '1秒访问23次，6次越权请求', judgement: '达到线索生成条件', destination: '已生成异常行为线索', dataStatus: '数据完整' },
  { id: 'JR-20260801-0012', time: '2026-08-01 18:05', scenario: 'R2-S10 关门前频繁撤回并大幅调价', entity: '陕西示范能源二公司', fact: '关门前撤回3次，最大调价28%', judgement: '关注结果', destination: '已查看并留存', dataStatus: '数据完整' },
  { id: 'JR-20260801-0013', time: '2026-08-01 17:20', scenario: 'R3-S07 大比例撤单并可能影响出清', entity: '关中示范电力用户一', fact: '撤单比例达45%，出清影响待核查', judgement: '关注结果', destination: '持续关注中', dataStatus: '部分数据受影响' },
  { id: 'JR-20260801-0014', time: '2026-08-01 14:10', scenario: 'R2-S03 多主体申报高度趋同', entity: '秦岭示范储能公司、示例聚合服务商', fact: '报价趋同，存在共同代理待核实', judgement: '关注结果', destination: '待查看', dataStatus: '数据完整' },
  { id: 'JR-20260731-0010', time: '2026-07-31 18:00', scenario: 'R3-S08 高买低卖或大额异常交易', entity: '西北示范售电公司', fact: '同日买入后低价卖出，差额较大', judgement: '关注结果', destination: '持续关注中', dataStatus: '数据完整' },
  { id: 'JR-20260731-0009', time: '2026-07-31 17:30', scenario: 'R2-S14 标准能量块挂单累计上限', entity: '陕西示范能源三公司', fact: '同周期同时段累计挂单接近上限', judgement: '留存结果', destination: '已查看并留存', dataStatus: '数据完整' },
]

const TRIAL_RESULTS: ResultRow[] = [
  { id: 'JR-TRIAL-20260802-0001', time: '2026-08-02 18:05', scenario: 'R2-S10 关门前频繁撤回并大幅调价', entity: '陕西示范能源一公司', fact: '试算口径命中，撤回4次调价35%', judgement: '试算命中', dataStatus: '数据完整' },
  { id: 'JR-TRIAL-20260802-0002', time: '2026-08-02 17:00', scenario: 'R3-S08 高买低卖或大额异常交易', entity: '陕西示范能源四公司', fact: '候选参数命中，交易差额较大', judgement: '试算命中', dataStatus: '数据完整' },
  { id: 'JR-TRIAL-20260731-0003', time: '2026-07-31 18:20', scenario: 'R2-S10 关门前频繁撤回并大幅调价', entity: '关中示范电力用户二', fact: '候选阈值试算命中', judgement: '试算命中', dataStatus: '部分数据受影响' },
]

const judgementColors: Record<string, string> = {
  '达到线索生成条件': 'bg-orange-100 text-orange-800',
  '关注结果': 'bg-yellow-100 text-yellow-800',
  '留存结果': 'bg-gray-100 text-gray-600',
  '试算命中': 'bg-purple-100 text-purple-800',
}

export default function MonitoringResultsPage() {
  const [tab, setTab] = useState<'formal' | 'trial'>('formal')
  const results = tab === 'formal' ? FORMAL_RESULTS : TRIAL_RESULTS

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">风险监测结果</h1>
        <p className="text-sm text-gray-500 mt-0.5">查看风险监测场景运行后形成的具体事实及当前去向</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-0 border-b">
        <button onClick={() => setTab('formal')} className={`px-4 py-2 text-sm font-medium border-b-2 ${tab === 'formal' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}>正式结果</button>
        <button onClick={() => setTab('trial')} className={`px-4 py-2 text-sm font-medium border-b-2 ${tab === 'trial' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}>试算结果</button>
      </div>

      {tab === 'trial' && (
        <div className="bg-purple-50 border border-purple-200 rounded-lg px-4 py-2.5 text-sm text-purple-800">
          以下内容依据待核准规则或试算参数形成，仅用于业务评审，不生成正式异常行为线索。
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-5 gap-4">
        <StatCard label="结果总数" value={`${tab === 'formal' ? 42 : 8}条`} />
        <StatCard label="新增结果" value={`${tab === 'formal' ? 8 : 2}条`} />
        <StatCard label="达到线索条件" value={`${tab === 'formal' ? 5 : 0}条`} color="orange" />
        <StatCard label="关注结果" value={`${tab === 'formal' ? 12 : 0}条`} color="yellow" />
        <StatCard label="涉及主体" value={`${tab === 'formal' ? 14 : 4}家`} />
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <span>场景</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
            <span>判断结果</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
            <span>当前去向</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
            <span>数据状态</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
            <span className="ml-auto">搜索</span><input className="border rounded px-1 py-0.5 text-xs w-40" placeholder="主体或结果内容" />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>形成时间</TableHead><TableHead>场景/对象</TableHead><TableHead>事实摘要</TableHead><TableHead>判断结果</TableHead><TableHead>去向</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.map(r => (
                <TableRow key={r.id}>
                  <TableCell className="text-xs">{r.time}</TableCell>
                  <TableCell>
                    <div className="text-xs font-medium">{r.scenario}</div>
                    <div className="text-[10px] text-gray-400">{r.entity}</div>
                  </TableCell>
                  <TableCell className="text-xs max-w-[300px]">{r.fact}</TableCell>
                  <TableCell><Badge className={`text-[10px] ${judgementColors[r.judgement]}`}>{r.judgement}</Badge></TableCell>
                  <TableCell className="text-xs">
                    {r.destination ? (
                      <Link href={r.destination.includes('线索') ? '/clues/placeholder' : '#'} className="text-blue-600 hover:underline">{r.destination}</Link>
                    ) : <span className="text-gray-400">试算无正式去向</span>}
                  </TableCell>
                  <TableCell>
                    <Link href={`/monitoring-results/${r.id}`} className="text-xs text-blue-600 hover:underline">查看 ›</Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="text-xs text-gray-400 mt-2">第1—{results.length}项，共{results.length}项</p>
        </CardContent>
      </Card>
    </div>
  )
}

function StatCard({ label, value, color = 'default' }: { label: string; value: string; color?: 'default' | 'orange' | 'yellow' }) {
  const colors: Record<string, string> = { default: '', orange: 'text-orange-700', yellow: 'text-yellow-700' }
  return (
    <div className="bg-white rounded-lg border p-3 text-center">
      <div className={`text-2xl font-bold ${colors[color] || ''}`}>{value}</div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  )
}
