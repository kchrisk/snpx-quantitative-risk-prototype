'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import Link from 'next/link'

const SCENARIOS = [
  { id: 'R2-S10', name: '关门前频繁撤回并大幅调价', domain: '交易申报与达成', target: '经营主体', ruleStatus: '待核准' as const, runStatus: '正常' as const, results: 12, clues: 2 },
  { id: 'R2-S14', name: '标准能量块同周期同时段累计挂单达上限', domain: '交易申报与达成', target: '经营主体', ruleStatus: '已生效' as const, runStatus: '正常' as const, results: 3, clues: 0 },
  { id: 'R2-S13', name: '高频或程序化申报', domain: '交易申报与达成', target: '经营主体/账号', ruleStatus: '已生效' as const, runStatus: '正常' as const, results: 4, clues: 0 },
  { id: 'R2-S04', name: '报价习惯或方式突然改变', domain: '交易申报与达成', target: '经营主体', ruleStatus: '已生效' as const, runStatus: '正常' as const, results: 2, clues: 0 },
  { id: 'R2-S05', name: '持续以价格上下限申报或中标', domain: '交易申报与达成', target: '经营主体', ruleStatus: '已生效' as const, runStatus: '正常' as const, results: 1, clues: 0 },
  { id: 'R2-S01', name: '违规登录或使用他人账户申报', domain: '主体身份与网络关联', target: '账号/主体', ruleStatus: '已生效' as const, runStatus: '正常' as const, results: 1, clues: 0 },
  { id: 'R2-S02', name: '不同主体通过相同或相近网络设备申报', domain: '主体身份与网络关联', target: '主体组合', ruleStatus: '已生效' as const, runStatus: '部分受影响' as const, results: 2, clues: 0 },
  { id: 'R2-S03', name: '多主体申报时间、价格和电量高度趋同', domain: '交易申报与达成', target: '主体组合', ruleStatus: '待核准' as const, runStatus: '正常' as const, results: 8, clues: 1 },
  { id: 'R2-S12', name: '对特定对手异常高价或低价双边申报', domain: '交易申报与达成', target: '经营主体', ruleStatus: '已生效' as const, runStatus: '正常' as const, results: 2, clues: 0 },
  { id: 'R3-S03', name: '关联主体之间高频或异常价格成交', domain: '成交与出清', target: '主体组合', ruleStatus: '已生效' as const, runStatus: '正常' as const, results: 3, clues: 0 },
  { id: 'R2-S11', name: '申报价格持续偏离成交均价', domain: '交易申报与达成', target: '经营主体', ruleStatus: '已生效' as const, runStatus: '正常' as const, results: 4, clues: 0 },
  { id: 'R3-S01', name: '主体成交价持续偏离同场市场均价', domain: '成交与出清', target: '经营主体', ruleStatus: '已生效' as const, runStatus: '部分受影响' as const, results: 6, clues: 1 },
  { id: 'R3-S02', name: '拆分标的后高卖低买', domain: '成交与出清', target: '经营主体', ruleStatus: '已生效' as const, runStatus: '正常' as const, results: 1, clues: 0 },
  { id: 'R3-S08', name: '高买低卖或大额异常交易', domain: '成交与出清', target: '经营主体', ruleStatus: '待核准' as const, runStatus: '正常' as const, results: 3, clues: 1 },
  { id: 'R3-S07', name: '大比例撤单并可能影响出清结果', domain: '成交与出清', target: '经营主体', ruleStatus: '已生效' as const, runStatus: '正常' as const, results: 2, clues: 0 },
  { id: 'R6-S04', name: '非授权访问、数据篡改与网络攻击', domain: '技术访问与系统安全', target: '账号/接口', ruleStatus: '已生效' as const, runStatus: '正常' as const, results: 1, clues: 0 },
  { id: 'R6-S05', name: '高频查询、越权查询与自动化访问', domain: '技术访问与系统安全', target: '账号/接口', ruleStatus: '已生效' as const, runStatus: '正常' as const, results: 5, clues: 1 },
  { id: 'R6-S06', name: '其他影响交易系统安全的异常事件', domain: '技术访问与系统安全', target: '系统/账号', ruleStatus: '未启用' as const, runStatus: '正常' as const, results: 0, clues: 0 },
]

const runStatusColors: Record<string, string> = { '正常': 'bg-green-100 text-green-800', '部分受影响': 'bg-yellow-100 text-yellow-800', '暂不可监测': 'bg-red-100 text-red-800' }
const ruleStatusColors: Record<string, string> = { '已生效': 'bg-green-100 text-green-800', '待核准': 'bg-yellow-100 text-yellow-800', '未启用': 'bg-gray-100 text-gray-600' }

export default function ScenariosPage() {
  const normal = SCENARIOS.filter(s => s.runStatus === '正常').length
  const affected = SCENARIOS.filter(s => s.runStatus === '部分受影响').length
  const pendingRule = SCENARIOS.filter(s => s.ruleStatus === '待核准').length

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">风险监测场景</h1>
        <p className="text-sm text-gray-500 mt-0.5">了解系统监测什么，以及各场景当前是否正常运行</p>
      </div>

      <div className="flex items-center gap-4">
        <div className="bg-white rounded-lg border p-3 text-center min-w-[80px]"><div className="text-2xl font-bold">{SCENARIOS.length}</div><div className="text-[10px] text-gray-500">场景总数</div></div>
        <div className="bg-white rounded-lg border p-3 text-center min-w-[80px]"><div className="text-2xl font-bold text-green-700">{normal}</div><div className="text-[10px] text-gray-500">正常运行</div></div>
        <div className="bg-white rounded-lg border p-3 text-center min-w-[80px]"><div className="text-2xl font-bold text-yellow-600">{affected}</div><div className="text-[10px] text-gray-500">部分受影响</div></div>
        <div className="bg-white rounded-lg border p-3 text-center min-w-[80px]"><div className="text-2xl font-bold text-orange-600">{pendingRule}</div><div className="text-[10px] text-gray-500">待核准</div></div>
      </div>

      {affected > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-2 text-sm text-yellow-800">
          提示：{affected}个场景受到数据延迟影响，部分结果暂不完整。<Link href="/data-operations" className="underline ml-2">查看详情</Link>
        </div>
      )}

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2 text-xs">
            <span>风险域</span><select className="border rounded px-1 py-0.5 text-xs"><option>全部</option></select>
            <span>运行情况</span><select className="border rounded px-1 py-0.5 text-xs"><option>全部</option></select>
            <span>规则状态</span><select className="border rounded px-1 py-0.5 text-xs"><option>全部</option></select>
            <span className="ml-auto">搜索</span><input className="border rounded px-1 py-0.5 text-xs w-36" placeholder="场景名称或编号" />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[280px]">场景</TableHead>
                <TableHead>监测对象</TableHead>
                <TableHead>规则状态</TableHead>
                <TableHead>运行情况</TableHead>
                <TableHead className="text-right">近期结果</TableHead>
                <TableHead className="text-right">在办线索</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {SCENARIOS.map(s => (
                <TableRow key={s.id}>
                  <TableCell>
                    <Link href={`/scenarios/${s.id}`} className="text-sm font-medium text-blue-700 hover:underline block">
                      {s.name}
                    </Link>
                    <span className="text-[10px] text-gray-400">{s.id}</span>
                  </TableCell>
                  <TableCell className="text-xs">{s.target}</TableCell>
                  <TableCell><Badge className={`text-[10px] ${ruleStatusColors[s.ruleStatus]}`}>{s.ruleStatus}</Badge></TableCell>
                  <TableCell><Badge className={`text-[10px] ${runStatusColors[s.runStatus]}`}>{s.runStatus}</Badge></TableCell>
                  <TableCell className="text-right">
                    {s.results > 0 ? (
                      <Link href={`/monitoring-results?scenarioId=${s.id}`} className="text-sm font-medium text-blue-600 hover:underline">{s.results}</Link>
                    ) : <span className="text-sm text-gray-300">—</span>}
                  </TableCell>
                  <TableCell className="text-right">
                    {s.clues > 0 ? (
                      <Link href={`/clues?scenarioId=${s.id}`} className="text-sm font-medium text-orange-600 hover:underline">{s.clues}</Link>
                    ) : <span className="text-sm text-gray-300">0</span>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="text-xs text-gray-400 mt-2">第1—18项，共18项</p>
        </CardContent>
      </Card>
    </div>
  )
}
