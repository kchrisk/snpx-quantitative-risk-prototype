'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import Link from 'next/link'
import { ArrowLeft, ExternalLink } from 'lucide-react'

const DATA_CATEGORIES = ['主体与账号', '交易申报', '成交与出清', '系统访问', '市场运行参考']

const TRADE_RECORDS = [
  { id: 'ORD-20260802-0040', time: '14:10', type: '初始申报', activity: '日前交易', price: '380', quantity: '30', account: 'A01', status: '已修改', entity: '陕西示范能源一公司', associated: 'JR-20260802-0017' },
  { id: 'ORD-20260802-0041', time: '14:16', type: '修改申报', activity: '日前交易', price: '448', quantity: '30', account: 'A01', status: '已撤回', entity: '陕西示范能源一公司', associated: 'JR-20260802-0017' },
  { id: 'ORD-20260802-0042', time: '14:25', type: '撤回申报', activity: '日前交易', price: '—', quantity: '—', account: 'A01', status: '已撤回', entity: '陕西示范能源一公司', associated: 'JR-20260802-0017' },
  { id: 'ORD-20260802-0043', time: '14:31', type: '重新申报', activity: '日前交易', price: '513', quantity: '25', account: 'A01', status: '当前有效', entity: '陕西示范能源一公司', associated: 'JR-20260802-0017' },
]

export default function MonitoringDataPage() {
  const [category, setCategory] = useState('交易申报')
  const [selectedRecord, setSelectedRecord] = useState<string | null>(null)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">监测数据</h1>
        <p className="text-sm text-gray-500 mt-0.5">查询风险监测使用的主体、申报、成交、出清和访问记录</p>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-0 border-b">
        {DATA_CATEGORIES.map(c => (
          <button key={c} onClick={() => setCategory(c)}
            className={`px-4 py-2 text-sm border-b-2 ${category === c ? 'border-blue-600 text-blue-600 font-medium' : 'border-transparent text-gray-500'}`}>
            {c}
          </button>
        ))}
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <span>时间</span><input className="border rounded px-1 py-0.5 w-24" defaultValue="2026-08-02" />
            <span>主体</span><select className="border rounded px-1 py-0.5"><option>陕西示范能源一公司</option></select>
            <span>操作类型</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
            <span className="ml-auto">申报编号或账号</span><input className="border rounded px-1 py-0.5 text-xs w-32" />
            <button className="bg-blue-600 text-white px-3 py-0.5 rounded text-xs">查询</button>
          </div>
          <div className="mt-1 text-[10px] text-gray-400">
            查询来源：风险监测结果 JR-20260802-0017
            <Link href="/monitoring-results/JR-20260802-0017" className="text-blue-600 hover:underline ml-2">返回结果</Link>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-gray-500 mb-2">共找到4条相关记录</p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>时间</TableHead><TableHead>操作类型</TableHead><TableHead>交易活动</TableHead>
                <TableHead>价格</TableHead><TableHead>电量</TableHead><TableHead>账号</TableHead>
                <TableHead>状态</TableHead><TableHead>关联</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {TRADE_RECORDS.map(r => (
                <TableRow key={r.id} className={`cursor-pointer hover:bg-gray-50 ${selectedRecord === r.id ? 'bg-blue-50' : ''}`}
                  onClick={() => setSelectedRecord(r.id)}>
                  <TableCell className="text-xs">{r.time}</TableCell>
                  <TableCell className="text-xs">{r.type}</TableCell>
                  <TableCell className="text-xs">{r.activity}</TableCell>
                  <TableCell className="text-xs">{r.price}</TableCell>
                  <TableCell className="text-xs">{r.quantity}</TableCell>
                  <TableCell className="text-xs">{r.account}</TableCell>
                  <TableCell><Badge className="text-[10px]">{r.status}</Badge></TableCell>
                  <TableCell className="text-xs">
                    <Link href={`/monitoring-results/${r.associated}`} className="text-blue-600 hover:underline">1条</Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="flex gap-3 mt-3">
            <button className="text-xs text-blue-600 hover:underline">查看完整操作链</button>
            <button className="text-xs text-blue-600 hover:underline">导出当前查询结果</button>
          </div>
        </CardContent>
      </Card>

      {/* Record Detail Drawer */}
      {selectedRecord && (
        <Card>
          <CardHeader><CardTitle className="text-base">记录详情</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">该记录表示主体于14:25撤回此前提交的卖出申报。</p>
            <div className="grid grid-cols-2 gap-2 mt-3 text-sm">
              <div><span className="text-gray-400">申报编号：</span>A001</div>
              <div><span className="text-gray-400">操作账号：</span>A01</div>
              <div><span className="text-gray-400">主体：</span>陕西示范能源一公司</div>
              <div><span className="text-gray-400">业务状态：</span>已撤回</div>
              <div><span className="text-gray-400">数据状态：</span>完整</div>
              <div><span className="text-gray-400">来源：</span>交易申报系统</div>
              <div><span className="text-gray-400">同步时间：</span>14:26</div>
            </div>

            <div className="mt-3">
              <p className="text-xs font-medium text-gray-500 mb-1">操作过程</p>
              <div className="flex items-center gap-2 text-xs">
                <span className="bg-gray-50 px-2 py-1 rounded">14:10 初始申报</span>
                <span>→</span>
                <span className="bg-gray-50 px-2 py-1 rounded">14:16 修改 (448元/MWh)</span>
                <span>→</span>
                <span className="bg-blue-50 px-2 py-1 rounded border border-blue-200">14:25 撤回</span>
                <span>→</span>
                <span className="bg-gray-50 px-2 py-1 rounded">14:31 重新申报 (513元/MWh)</span>
              </div>
            </div>

            <div className="mt-3 space-y-1 text-xs">
              <p><span className="text-gray-400">关联风险监测结果：</span><Link href="/monitoring-results/JR-20260802-0017" className="text-blue-600 hover:underline">JR-20260802-0017 关门前频繁撤回并大幅调价</Link></p>
              <p className="text-gray-400">本记录支持：第3次有效撤回事实</p>
              <p><span className="text-gray-400">关联异常行为线索：</span><Link href="/clues/XS-20260802-0003" className="text-blue-600 hover:underline">XS-20260802-0003 事实核实中</Link></p>
              <p className="text-gray-400">数据版本：v1，当前有效</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
