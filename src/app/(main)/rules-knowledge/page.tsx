'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import Link from 'next/link'

const TABS = ['正式规则', '待核准口径', '比较参考', '监管制度', '业务口径', '案例经验']

const FORMAL_RULES = [
  { id: 'RL-R2S10-001', name: '关门前撤回及调价判断规则', scenario: 'R2-S10', purpose: '生成线索', version: 'v1.0', effectiveDate: '2026-08-01', status: '已生效' as const },
  { id: 'RL-R2S03-001', name: '多主体申报价格相似判断规则', scenario: 'R2-S03', purpose: '形成结果', version: 'v1.1', effectiveDate: '2026-07-15', status: '已生效' as const },
  { id: 'RL-R6S05-001', name: '高频或越权访问判断规则', scenario: 'R6-S05', purpose: '生成线索', version: 'v2.0', effectiveDate: '2026-07-01', status: '已生效' as const },
  { id: 'RL-R3S01-001', name: '成交价持续偏离判断规则', scenario: 'R3-S01', purpose: '形成结果', version: 'v1.0', effectiveDate: '2026-06-01', status: '已生效' as const },
  { id: 'RL-R3S07-001', name: '大比例撤单出清影响判断规则', scenario: 'R3-S07', purpose: '确定场景阶段', version: 'v1.0', effectiveDate: '2026-08-01', status: '已生效' as const },
  { id: 'RL-R2S14-001', name: '能量块累计挂单上限规则', scenario: 'R2-S14', purpose: '确定监测等级', version: 'v1.0', effectiveDate: '2026-07-20', status: '已生效' as const },
]

const CANDIDATE_RULES = [
  { id: 'CR-R2S10-001', name: '关门前撤回调价候选口径', scenario: 'R2-S10', stage: '业务评审', trialVersion: 'v0.5', pending: '撤回次数和调价幅度的正式阈值尚未确定', updated: '2026-07-20' },
  { id: 'CR-R3S08-001', name: '高买低卖交易候选口径', scenario: 'R3-S08', stage: '数据核实', trialVersion: 'v0.3', pending: '交易差额的合理范围需要更多数据验证', updated: '2026-07-15' },
]

const COMPARISON_REFS = [
  { id: 'CP-R2S10-001', name: '主体自身历史撤回情况', scenario: 'R2-S10', compareType: '主体自身历史', use: '解释和排序', status: '可用', updated: '2026-08-02' },
  { id: 'CP-R2S10-002', name: '同场主体撤回情况', scenario: 'R2-S10', compareType: '同场市场', use: '解释和排序', status: '可用', updated: '2026-08-02' },
  { id: 'CP-R3S01-001', name: '主体成交价历史偏离', scenario: 'R3-S01', compareType: '主体自身历史', use: '解释和排序', status: '可用', updated: '2026-08-02' },
  { id: 'CP-R3S01-002', name: '同场市场均价', scenario: 'R3-S01', compareType: '同场市场', use: '解释和排序', status: '部分数据受影响', updated: '2026-08-02' },
]

const REGULATIONS = [
  { id: 'REG-001', name: '电力市场异常行为监测与处置工作指引（试行）', level: '部门规章', body: '国家能源局', date: '2024年', status: '现行有效', scenarios: '全部' },
  { id: 'REG-002', name: '陕西电力市场经营主体异常行为监测及处理办法（试行）', level: '地方办法', body: '陕西省', date: '2025年', status: '现行有效', scenarios: '全部' },
]

const CASES = [
  { id: 'CASE-001', name: '关门前频繁撤回类似案例', scenario: 'R2-S10', fact: '多次撤回并重新申报', recognition: '认定为异常行为', disposal: '书面整改', closeTime: '2026-03-18', reference: '核实方法和证据要求' },
  { id: 'CASE-002', name: '多主体申报相似案例', scenario: 'R2-S03', fact: '报价高度相似但有共同代理', recognition: '不认定为异常行为', disposal: '无正式处置', closeTime: '2026-05-20', reference: '合理情形核实方法' },
]

export default function RulesKnowledgePage() {
  const [tab, setTab] = useState('正式规则')

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">规则与知识</h1>
        <p className="text-sm text-gray-500 mt-0.5">查询正式规则、待核准口径、比较参考和监管依据</p>
      </div>

      {/* Fixed Notice */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 text-sm text-blue-800">
        正式规则可用于当前风险监测判断；待核准口径、比较参考和案例经验不能替代正式规则。
      </div>

      {/* Tabs */}
      <div className="flex gap-0 border-b text-sm flex-wrap">
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 border-b-2 ${tab === t ? 'border-blue-600 text-blue-600 font-medium' : 'border-transparent text-gray-500'}`}>{t}</button>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        <StatBlock label="正式规则" value="36项" />
        <StatBlock label="待核准口径" value="18项" />
        <StatBlock label="关联场景" value="18个" />
        <StatBlock label="待更新规则" value="3项" />
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 text-xs">
        <span>风险域</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
        <span>场景</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
        <span>状态</span><select className="border rounded px-1 py-0.5"><option>全部</option></select>
        <span className="ml-auto">搜索</span><input className="border rounded px-1 py-0.5 w-40" placeholder="规则、制度或业务口径" />
      </div>

      {/* Content by Tab */}
      {tab === '正式规则' && (
        <Card>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>规则名称</TableHead><TableHead>场景</TableHead><TableHead>用途</TableHead><TableHead>版本/状态</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {FORMAL_RULES.map(r => (
                  <TableRow key={r.id}>
                    <TableCell><span className="text-sm font-medium text-gray-900">{r.name}</span><div className="text-[10px] text-gray-400">{r.id}</div></TableCell>
                    <TableCell className="text-xs"><Link href={`/scenarios/${r.scenario}`} className="text-blue-600 hover:underline">{r.scenario}</Link></TableCell>
                    <TableCell className="text-xs">{r.purpose}</TableCell>
                    <TableCell className="text-xs">{r.version} <Badge className="text-[10px] bg-green-100 text-green-800">{r.status}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {/* Rule Detail */}
            <div className="mt-5 border-t pt-4">
              <h3 className="text-sm font-bold text-gray-900">规则详情：关门前撤回及调价判断规则</h3>
              <div className="text-xs text-gray-500 mt-1 mb-3">关联场景：R2-S10｜用途：生成风险监测结果和异常行为线索｜当前版本：v1.0｜生效时间：2026-08-01</div>

              <div className="space-y-3">
                <div>
                  <h4 className="text-xs font-medium text-gray-500 mb-1">适用范围</h4>
                  <p className="text-xs text-gray-600">指定市场主体、交易活动及关门前规定时间窗口</p>
                </div>
                <div>
                  <h4 className="text-xs font-medium text-gray-500 mb-1">判断条件</h4>
                  <table className="w-full text-xs">
                    <thead><tr className="border-b"><th className="text-left pb-1">判断内容</th><th className="text-left pb-1">正式要求</th></tr></thead>
                    <tbody>
                      {['适用对象', '监测时间', '行为次数', '调价幅度', '条件关系'].map((c, i) => (
                        <tr key={i} className="border-b"><td className="py-1">{c}</td><td className="py-1 text-gray-600">按当前生效条件</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-gray-600">满足监测条件形成风险监测结果；达到线索生成条件生成异常行为线索。</p>
                <div className="flex gap-3">
                  <button className="text-xs text-blue-600 hover:underline">查看制度原文</button>
                  <button className="text-xs text-blue-600 hover:underline">查看版本记录</button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === '待核准口径' && (
        <Card>
          <CardContent>
            <div className="bg-yellow-50 border border-yellow-200 rounded px-3 py-2 text-sm text-yellow-800 mb-3">
              以下内容尚未正式生效，只用于设计、试算和评审，不生成正式异常行为线索。
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>口径名称</TableHead><TableHead>场景</TableHead><TableHead>当前阶段</TableHead><TableHead>待确认事项</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {CANDIDATE_RULES.map(r => (
                  <TableRow key={r.id}>
                    <TableCell><span className="text-sm">{r.name}</span></TableCell>
                    <TableCell className="text-xs"><Link href={`/scenarios/${r.scenario}`} className="text-blue-600 hover:underline">{r.scenario}</Link></TableCell>
                    <TableCell><Badge className="text-[10px]">{r.stage}</Badge></TableCell>
                    <TableCell className="text-xs text-gray-500">{r.pending}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {tab === '比较参考' && (
        <Card>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>比较参考名称</TableHead><TableHead>场景</TableHead><TableHead>比较对象</TableHead><TableHead>主要用途</TableHead><TableHead>状态</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {COMPARISON_REFS.map(c => (
                  <TableRow key={c.id}>
                    <TableCell className="text-sm">{c.name}</TableCell>
                    <TableCell className="text-xs"><Link href={`/scenarios/${c.scenario}`} className="text-blue-600 hover:underline">{c.scenario}</Link></TableCell>
                    <TableCell className="text-xs">{c.compareType}</TableCell>
                    <TableCell className="text-xs">{c.use}</TableCell>
                    <TableCell><Badge className="text-[10px]">{c.status}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <p className="text-xs text-gray-400 mt-3">比较参考仅用于解释、排序和辅助判断，不能替代正式阈值、线索生成条件或异常行为认定。</p>
          </CardContent>
        </Card>
      )}

      {tab === '监管制度' && (
        <Card>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow><TableHead>制度名称</TableHead><TableHead>层级</TableHead><TableHead>发布单位</TableHead><TableHead>状态</TableHead><TableHead>关联场景</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {REGULATIONS.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="text-sm font-medium">{r.name}</TableCell>
                    <TableCell className="text-xs">{r.level}</TableCell>
                    <TableCell className="text-xs">{r.body}</TableCell>
                    <TableCell><Badge className="text-[10px] bg-green-100 text-green-800">{r.status}</Badge></TableCell>
                    <TableCell className="text-xs">{r.scenarios}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {tab === '业务口径' && (
        <Card>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="border-b pb-2">
                <h4 className="font-medium">风险监测结果</h4>
                <p className="text-xs text-gray-600 mt-0.5">系统根据风险监测场景，对一个监测对象在特定业务范围和统计周期内形成的事实判断。不应理解为：已认定存在异常行为。</p>
              </div>
              <div className="border-b pb-2">
                <h4 className="font-medium">异常行为线索</h4>
                <p className="text-xs text-gray-600 mt-0.5">达到正式线索生成条件，或者由投诉举报、监管转办等正式来源形成，需要进入事实核实的办理事项。不应理解为：已经认定存在异常行为。</p>
              </div>
              <div className="border-b pb-2">
                <h4 className="font-medium">比较参考</h4>
                <p className="text-xs text-gray-600 mt-0.5">用于理解当前行为是否突出、是否持续以及确定查看优先顺序的参考信息。不应理解为：正式监管阈值。</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === '案例经验' && (
        <Card>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>案例名称</TableHead><TableHead>场景</TableHead><TableHead>认定结果</TableHead><TableHead>处置</TableHead><TableHead>可参考内容</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {CASES.map(c => (
                  <TableRow key={c.id}>
                    <TableCell className="text-sm">{c.name}</TableCell>
                    <TableCell className="text-xs"><Link href={`/scenarios/${c.scenario}`} className="text-blue-600 hover:underline">{c.scenario}</Link></TableCell>
                    <TableCell><Badge className={`text-[10px] ${c.recognition.includes('认定') ? 'bg-orange-100 text-orange-800' : 'bg-gray-100 text-gray-600'}`}>{c.recognition}</Badge></TableCell>
                    <TableCell className="text-xs">{c.disposal}</TableCell>
                    <TableCell className="text-xs text-gray-500">{c.reference}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <p className="text-xs text-gray-400 mt-3">历史案例仅用于帮助理解核实方法和证据要求。不同主体、市场条件和规则版本下，不能直接沿用历史认定和处置结论。</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function StatBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-lg border p-3 text-center">
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  )
}
