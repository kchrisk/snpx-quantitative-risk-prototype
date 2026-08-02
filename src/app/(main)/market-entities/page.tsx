'use client'

import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import Link from 'next/link'

const ENTITIES = [
  { id: 'ENT-0001', name: '陕西示范能源一公司', type: '发电企业', status: '正常参与', activity: '8月2日中长期及现货交易', results: 3, scenarios: 2, clues: 1, summary: '近7天涉及申报撤回和成交价格偏离场景' },
  { id: 'ENT-0002', name: '陕西示范能源二公司', type: '发电企业', status: '正常参与', activity: '8月2日中长期交易', results: 1, scenarios: 1, clues: 0, summary: '正常参与中长期交易' },
  { id: 'ENT-0003', name: '西北示范售电公司', type: '售电公司', status: '正常参与', activity: '8月2日中长期交易', results: 2, scenarios: 1, clues: 0, summary: '申报修改次数较近30日平均水平有所增加' },
  { id: 'ENT-0004', name: '关中示范电力用户一', type: '电力用户', status: '正常参与', activity: '8月1日现货交易', results: 0, scenarios: 0, clues: 0, summary: '近期正常参与市场交易' },
  { id: 'ENT-0005', name: '秦岭示范储能公司', type: '储能主体', status: '正常参与', activity: '8月2日现货交易', results: 1, scenarios: 1, clues: 0, summary: '正常参与' },
  { id: 'ENT-0006', name: '示例聚合服务商', type: '聚合商', status: '正常参与', activity: '8月2日现货交易', results: 1, scenarios: 1, clues: 0, summary: '参与聚合服务' },
  { id: 'ENT-0007', name: 'API技术服务主体A', type: '技术服务主体', status: '正常参与', activity: '8月2日接口访问', results: 2, scenarios: 1, clues: 1, summary: '存在1条访问异常相关线索，处于事实核实阶段' },
  { id: 'ENT-0008', name: '陕西示范能源三公司', type: '发电企业', status: '正常参与', activity: '8月1日中长期交易', results: 1, scenarios: 1, clues: 1, summary: '存在1条在办线索' },
  { id: 'ENT-0009', name: '陕西示范能源四公司', type: '发电企业', status: '正常参与', activity: '8月2日现货交易', results: 0, scenarios: 0, clues: 0, summary: '近期正常参与' },
  { id: 'ENT-0010', name: '关中示范电力用户二', type: '电力用户', status: '暂停', activity: '7月20日最后交易', results: 1, scenarios: 1, clues: 0, summary: '市场参与已暂停，历史结果仍可查询' },
]

export default function MarketEntitiesPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">市场主体画像</h1>
        <p className="text-sm text-gray-500 mt-0.5">汇总市场主体基本情况、市场行为、监测结果和线索情况</p>
      </div>

      <div className="grid grid-cols-4 gap-3">
        <StatCard label="主体总数" value="268家" />
        <StatCard label="近期有交易" value="196家" />
        <StatCard label="形成监测结果" value="32家" color="yellow" />
        <StatCard label="存在在办线索" value="8家" color="orange" />
      </div>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <span>主体类型</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
            <span>市场</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
            <span>场景</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
            <span>风险监测结果</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
            <span>在办线索</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
            <span className="ml-auto">搜索</span><input className="border rounded px-1 py-0.5 text-xs w-36" placeholder="主体名称、注册编号或账号" />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>主体名称/类型</TableHead><TableHead>近期市场活动</TableHead><TableHead className="text-right">监测结果</TableHead><TableHead className="text-right">场景</TableHead><TableHead className="text-right">在办线索</TableHead><TableHead>摘要</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ENTITIES.map(e => (
                <TableRow key={e.id}>
                  <TableCell>
                    <Link href={`/market-entities/${e.id}`} className="text-sm font-medium text-blue-700 hover:underline block">{e.name}</Link>
                    <div className="text-[10px] text-gray-400">{e.type}<span className="ml-2"><Badge className="text-[10px] bg-gray-100">{e.status}</Badge></span></div>
                  </TableCell>
                  <TableCell className="text-xs text-gray-500">{e.activity}</TableCell>
                  <TableCell className="text-right text-sm font-medium">{e.results}条</TableCell>
                  <TableCell className="text-right text-sm font-medium">{e.scenarios}个</TableCell>
                  <TableCell className="text-right">
                    {e.clues > 0 ? <span className="text-sm font-medium text-orange-600">{e.clues}条</span> : <span className="text-sm text-gray-300">0条</span>}
                  </TableCell>
                  <TableCell className="text-xs text-gray-500 max-w-[260px]">{e.summary}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

function StatCard({ label, value, color = 'default' }: { label: string; value: string; color?: string }) {
  const colors: Record<string, string> = { default: '', yellow: 'text-yellow-700', orange: 'text-orange-700' }
  return (
    <div className="bg-white rounded-lg border p-3 text-center">
      <div className={`text-2xl font-bold ${colors[color] || ''}`}>{value}</div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  )
}
