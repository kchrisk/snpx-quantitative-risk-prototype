'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import Link from 'next/link'

const ACTIVE_CLUES = [
  { id: 'XS-20260802-0003', time: '2026-08-02 18:10', source: '系统监测', entity: '陕西示范能源一公司', scenario: 'R2-S10 关门前频繁撤回并大幅调价', fact: '关门前发生多次有效撤回并大幅调整价格', level: '一般', stage: '核实中' as const, assignee: '张某', deadline: '2026-08-05', deadlineStatus: '正常', progress: '等待主体说明' },
  { id: 'XS-20260801-0011', time: '2026-08-01 17:00', source: '系统监测', entity: '陕西示范能源一公司、陕西示范能源二公司', scenario: 'R2-S03 多主体申报高度趋同', fact: '多段报价在价格、时间和电量方面高度相似', level: '重复发生', stage: '待认定' as const, assignee: '李某', deadline: '2026-08-03', deadlineStatus: '临期', progress: '已完成事实核实' },
  { id: 'XS-20260730-0008', time: '2026-07-30 15:00', source: '系统监测', entity: '西北示范售电公司', scenario: 'R3-S08 高买低卖或大额异常交易', fact: '同日买入后低价卖出，差额较大', level: '待影响核查', stage: '处置中' as const, assignee: '王某', deadline: '2026-08-08', deadlineStatus: '正常', progress: '已制定处置方案' },
  { id: 'XS-20260729-0006', time: '2026-07-29 10:30', source: '系统监测', entity: 'API技术服务主体A', scenario: 'R6-S05 高频或越权访问异常', fact: '短时高频访问并多次请求权限范围外接口', level: '严重', stage: '核实中' as const, assignee: '王某', deadline: '2026-07-30', deadlineStatus: '已超期', progress: '已向监管报告' },
  { id: 'XS-20260728-0004', time: '2026-07-28 16:00', source: '监管转办', entity: '关中示范电力用户一', scenario: 'R2-S01 违规登录或使用他人账户', fact: '监管转办反映可能存在共用账号情况', level: '无', stage: '待核实' as const, assignee: '待分派', deadline: '2026-08-11', deadlineStatus: '正常', progress: '新生成，待分派' },
  { id: 'XS-20260725-0001', time: '2026-07-25 09:00', source: '系统监测', entity: '陕西示范能源三公司', scenario: 'R2-S14 标准能量块挂单累计上限', fact: '同周期同时段累计挂单接近上限', level: '首次发现', stage: '待核实' as const, assignee: '张某', deadline: '2026-08-10', deadlineStatus: '正常', progress: '待分派核实任务' },
  { id: 'XS-20260730-0009', time: '2026-07-30 14:00', source: '系统监测', entity: '秦岭示范储能公司', scenario: 'R3-S01 成交价持续偏离市场均价', fact: '成交价连续偏离，连续第5日', level: '一般', stage: '核实中' as const, assignee: '李某', deadline: '2026-08-04', deadlineStatus: '临期', progress: '等待市场背景核实' },
  { id: 'XS-20260728-0005', time: '2026-07-28 11:00', source: '投诉举报', entity: '示例聚合服务商', scenario: 'R2-S05 持续以价格上下限申报', fact: '近30日持续以价格上限申报', level: '无', stage: '待认定' as const, assignee: '赵某', deadline: '2026-08-07', deadlineStatus: '正常', progress: '已完成核实' },
]

const CLOSED_CLUES = [
  { id: 'XS-20260512-0003', time: '2026-05-12', source: '系统监测', entity: '陕西示范能源一公司', scenario: 'R2-S10', level: '一般', recognition: '不认定为异常行为' as const, disposal: '无正式处置', closeTime: '2026-05-20' },
  { id: 'XS-20260301-0007', time: '2026-03-01', source: '系统监测', entity: '西北示范售电公司', scenario: 'R3-S08', level: '严重', recognition: '认定为异常行为' as const, disposal: '完成书面整改', closeTime: '2026-03-18' },
  { id: 'XS-20260415-0002', time: '2026-04-15', source: '监管转办', entity: '关中示范电力用户二', scenario: 'R2-S02', level: '无', recognition: '不认定为异常行为' as const, disposal: '转其他事项', closeTime: '2026-04-28' },
]

const stageColors: Record<string, string> = {
  '待核实': 'bg-blue-100 text-blue-800', '核实中': 'bg-yellow-100 text-yellow-800', '待认定': 'bg-orange-100 text-orange-800',
  '已认定待处置': 'bg-purple-100 text-purple-800', '处置中': 'bg-red-100 text-red-800', '已办结': 'bg-gray-100 text-gray-600',
}

export default function CluesPage() {
  const [tab, setTab] = useState<'active' | 'closed'>('active')
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">异常行为线索</h1>
          <p className="text-sm text-gray-500 mt-0.5">集中办理需要事实核实、认定和分类处置的事项</p>
        </div>
        <button className="bg-blue-600 text-white px-3 py-1.5 rounded text-sm hover:bg-blue-700">登记其他线索</button>
      </div>

      {/* Tabs */}
      <div className="flex gap-0 border-b">
        <button onClick={() => setTab('active')} className={`px-4 py-2 text-sm font-medium border-b-2 ${tab === 'active' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}>在办线索</button>
        <button onClick={() => setTab('closed')} className={`px-4 py-2 text-sm font-medium border-b-2 ${tab === 'closed' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500'}`}>已办结线索</button>
      </div>

      {tab === 'active' && (
        <>
          <div className="grid grid-cols-5 gap-3">
            <StatCard label="在办线索" value="18条" color="default" />
            <StatCard label="待核实" value="6条" color="blue" />
            <StatCard label="待认定" value="3条" color="orange" />
            <StatCard label="即将到期" value="4条" color="yellow" />
            <StatCard label="已超期" value="2条" color="red" />
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium">快速筛选：</span>
            {['新生成', '即将到期', '已超期', '一般', '严重'].map(t =>
              <button key={t} className="border rounded px-2 py-0.5 hover:bg-gray-100">{t}</button>
            )}
          </div>
        </>
      )}

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <span>办理阶段</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
            <span>场景</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
            <span>等级/阶段</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
            <span>负责人</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
            <span className="ml-auto">搜索</span><input className="border rounded px-1 py-0.5 text-xs w-36" placeholder="线索编号或主体" />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>线索/主体与场景</TableHead><TableHead>等级/阶段</TableHead><TableHead>办理阶段</TableHead><TableHead>负责人/期限</TableHead><TableHead>进展</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tab === 'active' && ACTIVE_CLUES.map(c => (
                <TableRow key={c.id}>
                  <TableCell>
                    <Link href={`/clues/${c.id}`} className="text-sm font-medium text-blue-700 hover:underline block">{c.id}</Link>
                    <div className="text-xs text-gray-600">{c.entity}</div>
                    <div className="text-[10px] text-gray-400">{c.scenario}</div>
                    <div className="text-[10px] text-gray-500 mt-0.5">事实：{c.fact}</div>
                  </TableCell>
                  <TableCell><Badge className="text-[10px]">{c.level}</Badge></TableCell>
                  <TableCell><Badge className={`text-[10px] ${stageColors[c.stage]}`}>{c.stage}</Badge></TableCell>
                  <TableCell className="text-xs">
                    <div>{c.assignee}</div>
                    <div className={`text-[10px] ${c.deadlineStatus === '已超期' ? 'text-red-600 font-medium' : c.deadlineStatus === '临期' ? 'text-yellow-600' : 'text-gray-400'}`}>
                      {c.deadline}到期{c.deadlineStatus !== '正常' && `（${c.deadlineStatus}）`}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-gray-500">{c.progress}</TableCell>
                </TableRow>
              ))}
              {tab === 'closed' && CLOSED_CLUES.map(c => (
                <TableRow key={c.id}>
                  <TableCell>
                    <span className="text-sm font-medium text-gray-700">{c.id}</span>
                    <div className="text-xs text-gray-600">{c.entity}</div>
                    <div className="text-[10px] text-gray-400">{c.scenario}</div>
                  </TableCell>
                  <TableCell><Badge className="text-[10px]">{c.level}</Badge></TableCell>
                  <TableCell><span className="text-xs text-gray-500">{c.recognition}</span></TableCell>
                  <TableCell className="text-xs text-gray-500">{c.disposal}</TableCell>
                  <TableCell className="text-xs text-gray-400">{c.closeTime} 办结</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  const colors: Record<string, string> = { default: '', blue: 'text-blue-700', orange: 'text-orange-700', yellow: 'text-yellow-700', red: 'text-red-700' }
  return (
    <div className="bg-white rounded-lg border p-3 text-center">
      <div className={`text-2xl font-bold ${colors[color] || ''}`}>{value}</div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  )
}
