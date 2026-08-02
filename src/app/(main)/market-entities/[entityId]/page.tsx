'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft } from 'lucide-react'

const ENTITY_DETAIL: Record<string, {
  id: string; name: string; type: string; regNumber: string; creditCode: string; region: string
  marketStatus: string; registrationDate: string; infoUpdateTime: string
  markets: string[]; recentTrades: number; results: number; scenarios: number
  activeClues: number; historyClues: number; lastTradeTime: string; attention: string
  accounts: number; agents: number; devices: number; relatedEntities: number
  behaviorChanges: string[]
  scenarioBreakdown: { scenario: string; results: number; destination: string }[]
  historyClueList: { id: string; recognition: string; disposal: string; closeDate: string }[]
}> = {
  'ENT-0001': {
    id: 'ENT-0001',
    name: '陕西示范能源一公司',
    type: '发电企业',
    regNumber: 'SX-001023',
    creditCode: '9161XXXXXXXXXXXX',
    region: '陕西省西安市',
    marketStatus: '正常参与',
    registrationDate: '2022-03-01',
    infoUpdateTime: '2026年8月2日',
    markets: ['中长期', '现货'],
    recentTrades: 12,
    results: 3,
    scenarios: 2,
    activeClues: 1,
    historyClues: 2,
    lastTradeTime: '2026-08-02 17:30',
    attention: '1条异常行为线索处于事实核实阶段，8月5日到期',
    accounts: 3,
    agents: 1,
    devices: 4,
    relatedEntities: 2,
    behaviorChanges: [
      '日均申报修改次数18次，高于近30日平均值8次',
      '近7天撤回次数有所增加',
      '成交价格偏离情况连续2日高于自身历史水平',
    ],
    scenarioBreakdown: [
      { scenario: '关门前频繁撤回并大幅调价', results: 2, destination: '1条已生成线索' },
      { scenario: '成交价持续偏离市场均价', results: 1, destination: '持续关注' },
    ],
    historyClueList: [
      { id: 'XS-20260512-0003', recognition: '不认定为异常行为', disposal: '无正式处置', closeDate: '2026-05-20' },
      { id: 'XS-20260301-0007', recognition: '认定为异常行为', disposal: '完成书面整改', closeDate: '2026-03-18' },
    ],
  },
}

export default function EntityDetailPage() {
  const { entityId } = useParams<{ entityId: string }>()
  const e = ENTITY_DETAIL[entityId] ?? ENTITY_DETAIL['ENT-0001']

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-xs text-gray-400">
        <Link href="/market-entities" className="hover:text-gray-600 flex items-center gap-1"><ArrowLeft className="h-3 w-3" /> 市场主体画像</Link>
        <span>›</span>
        <span className="text-gray-600">{e.name}</span>
      </div>

      {/* Top Header */}
      <div className="bg-white rounded-lg border p-5">
        <h1 className="text-lg font-bold text-gray-900">{e.name}</h1>
        <p className="text-xs text-gray-500 mt-1">{e.type}｜注册编号 {e.regNumber}｜市场状态：{e.marketStatus}</p>
        <p className="text-xs text-gray-400 mt-1">参与市场：{e.markets.join('、')}｜数据更新：{e.infoUpdateTime}</p>

        <div className="grid grid-cols-4 gap-3 mt-4">
          <MetricBlock label="交易活动" value={`近7天${e.recentTrades}次`} />
          <MetricBlock label="监测结果" value={`${e.results}条`} />
          <MetricBlock label="涉及场景" value={`${e.scenarios}个`} />
          <MetricBlock label="在办线索" value={`${e.activeClues}条`} color="orange" />
        </div>

        {e.attention && (
          <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded p-3 flex items-center justify-between">
            <div>
              <span className="text-sm font-medium text-yellow-800">当前需要关注</span>
              <p className="text-xs text-yellow-700 mt-0.5">{e.attention}</p>
            </div>
            <Link href={`/clues/XS-20260802-0003`} className="text-xs text-blue-600 hover:underline shrink-0">查看异常行为线索 →</Link>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-0 border-b text-sm">
        {['主体概览', '市场行为', '风险监测', '异常行为线索', '关联关系', '资料与记录'].map((tab, i) => (
          <button key={tab} className={`px-4 py-2 border-b-2 ${i === 0 ? 'border-blue-600 text-blue-600 font-medium' : 'border-transparent text-gray-500'}`}>{tab}</button>
        ))}
      </div>

      {/* Overview Tab Content */}
      <div className="space-y-5">
        {/* Basic Info */}
        <Card>
          <CardHeader><CardTitle className="text-base">基本信息</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-gray-400">主体类型：</span>{e.type}</div>
              <div><span className="text-gray-400">注册地区：</span>{e.region}</div>
              <div><span className="text-gray-400">注册时间：</span>{e.registrationDate}</div>
              <div><span className="text-gray-400">有效账号：</span>{e.accounts}个</div>
              <div><span className="text-gray-400">备案代理：</span>{e.agents}家</div>
              <div><span className="text-gray-400">关联主体：</span>{e.relatedEntities}家</div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader><CardTitle className="text-base">近期市场参与</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">近7天参与{e.recentTrades}次交易活动，最近申报时间8月2日14:48，最近成交时间8月2日17:30，主要参与中长期及现货交易。</p>
          </CardContent>
        </Card>

        {/* Behavior Changes */}
        <Card>
          <CardHeader><CardTitle className="text-base">近期行为变化</CardTitle></CardHeader>
          <CardContent>
            <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
              {e.behaviorChanges.map((c, i) => <li key={i}>{c}</li>)}
            </ul>
            <p className="text-xs text-gray-400 mt-2">提示：行为变化不直接构成异常行为认定。</p>
          </CardContent>
        </Card>

        {/* Monitoring Overview */}
        <Card>
          <CardHeader><CardTitle className="text-base">风险监测概览</CardTitle></CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-gray-500">
                  <th className="pb-2">风险监测场景</th><th className="pb-2">结果数</th><th className="pb-2">当前去向</th>
                </tr>
              </thead>
              <tbody>
                {e.scenarioBreakdown.map(s => (
                  <tr key={s.scenario} className="border-b">
                    <td className="py-2">{s.scenario}</td><td className="py-2">{s.results}条</td><td className="py-2">{s.destination}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        {/* Clue Overview */}
        <Card>
          <CardHeader><CardTitle className="text-base">异常行为线索</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">当前在办线索{e.activeClues}条：XS-20260802-0003｜核实中｜负责人张某｜8月5日到期</p>
            <p className="text-xs text-gray-500 mt-1">历史已办结线索{e.historyClues}条</p>
            <div className="mt-2 space-y-1">
              {e.historyClueList.map(h => (
                <div key={h.id} className="text-xs text-gray-500">
                  {h.id}｜{h.recognition}｜{h.disposal}｜{h.closeDate}办结
                </div>
              ))}
            </div>
            <Link href={`/clues?entityId=${e.id}`} className="text-xs text-blue-600 hover:underline mt-2 inline-block">查看全部线索</Link>
          </CardContent>
        </Card>

        {/* Relationships */}
        <Card>
          <CardHeader><CardTitle className="text-base">关联关系概览</CardTitle></CardHeader>
          <CardContent>
            <div className="flex gap-4 text-sm text-gray-600">
              <span>交易账号 {e.accounts}个</span><span>|</span>
              <span>备案代理 {e.agents}家</span><span>|</span>
              <span>设备 {e.devices}台</span><span>|</span>
              <span>相关主体 {e.relatedEntities}家</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function MetricBlock({ label, value, color = 'default' }: { label: string; value: string; color?: string }) {
  const colors: Record<string, string> = { default: '', orange: 'text-orange-700' }
  return (
    <div className="bg-gray-50 rounded-lg p-3 text-center">
      <div className={`text-lg font-bold ${colors[color] || ''}`}>{value}</div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  )
}
