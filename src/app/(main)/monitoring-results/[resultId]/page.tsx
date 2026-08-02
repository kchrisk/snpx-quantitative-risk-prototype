'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, ExternalLink } from 'lucide-react'

const RESULT_DATA: Record<string, {
    id: string; title: string; scenario: string; formationTime: string; entity: string; entityId: string
    judgement: string; destination: string; dataStatus: string; associatedClueId?: string; clueStage?: string
    summary: string
    keyFacts: { label: string; value: string }[]
    timeline: { time: string; event: string }[]
    ruleChecks: { condition: string; requirement: string; actual: string; result: string }[]
    reasonableChecks: string[]
    comparison: { self: string; peers: string; position: string }
    evidence: string[]
    version: { current: string; scenarioVersion: string; ruleVersion: string; updated: boolean }
}> = {
  'JR-20260802-0017': {
    id: 'JR-20260802-0017',
    title: '陕西示范能源一公司关门前发生4次有效撤回，最大调价幅度35%',
    scenario: 'R2-S10 关门前频繁撤回并大幅调价',
    formationTime: '2026-08-02 18:10',
    entity: '陕西示范能源一公司',
    entityId: 'ENT-0001',
    judgement: '达到线索生成条件',
    destination: '已生成异常行为线索',
    dataStatus: '数据完整',
    associatedClueId: 'XS-20260802-0003',
    clueStage: '核实中',
    summary: '系统对该主体在本次交易活动关门前2小时内的申报、撤回和重新申报记录进行了归集。共识别4次有效撤回，最大调价幅度为35%。经核对，相关记录属于该场景适用范围，并达到当前已生效规则规定的线索生成条件，因此形成本结果并关联生成异常行为线索。',
    keyFacts: [
      { label: '监测时间范围', value: '关门前2小时' },
      { label: '有效撤回次数', value: '4次' },
      { label: '最大调价幅度', value: '35%' },
      { label: '涉及申报电量', value: '120兆瓦时' },
      { label: '行为发生时段', value: '14:10—14:48' },
    ],
    timeline: [
      { time: '14:10', event: '撤回申报' },
      { time: '14:16', event: '重新申报，价格上调18%' },
      { time: '14:25', event: '再次撤回' },
      { time: '14:31', event: '重新申报，价格累计上调35%' },
    ],
    ruleChecks: [
      { condition: '适用对象', requirement: '参与指定交易活动的经营主体', actual: '符合', result: '满足' },
      { condition: '监测时间', requirement: '关门前规定时间窗口', actual: '关门前2小时', result: '满足' },
      { condition: '撤回次数', requirement: '以已生效规则为准', actual: '4次', result: '满足' },
      { condition: '调价幅度', requirement: '以已生效规则为准', actual: '35%', result: '满足' },
      { condition: '数据条件', requirement: '关键数据完整', actual: '完整', result: '满足' },
      { condition: '排除情形', requirement: '不存在明确不适用情况', actual: '暂未发现', result: '待核实' },
    ],
    reasonableChecks: [
      '是否受到系统或交易参数临时调整影响',
      '是否存在公开市场信息变化导致的正常调价',
      '撤回及重新申报记录是否存在其他业务原因',
    ],
    comparison: { self: '主体近30日中位数1次', peers: '同场主体中位数0次', position: '位于同场主体前10%' },
    evidence: ['申报撤回记录 12条｜完整', '计算明细 2项｜已复核', '规则依据 1份｜已生效', '市场背景 3项｜部分缺失'],
    version: { current: 'v1', scenarioVersion: 'v0.5', ruleVersion: '2026-08-01', updated: false },
  },
}

export default function ResultDetailPage() {
  const { resultId } = useParams<{ resultId: string }>()
  const r = RESULT_DATA[resultId] ?? RESULT_DATA['JR-20260802-0017']

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-xs text-gray-400">
        <Link href="/monitoring-results" className="hover:text-gray-600 flex items-center gap-1"><ArrowLeft className="h-3 w-3" /> 风险监测结果</Link>
        <span>›</span>
        <span className="text-gray-600">{r.id}</span>
      </div>

      {/* Top Summary */}
      <div className="bg-white rounded-lg border p-5">
        <h1 className="text-lg font-bold text-gray-900">{r.title}</h1>
        <p className="text-xs text-gray-500 mt-1">{r.scenario}</p>
        <div className="flex items-center gap-3 mt-3 text-sm flex-wrap">
          <span>判断结果：<Badge className="bg-orange-100 text-orange-800">{r.judgement}</Badge></span>
          <span>数据状态：<Badge className="bg-green-100 text-green-800">{r.dataStatus}</Badge></span>
          <span>当前去向：<Badge className="bg-blue-100 text-blue-800">{r.destination}</Badge></span>
          <span className="text-xs text-gray-400">形成时间：{r.formationTime}</span>
        </div>
        {r.associatedClueId && (
          <Link href={`/clues/${r.associatedClueId}`} className="inline-flex items-center gap-1 mt-3 bg-orange-50 border border-orange-200 rounded px-3 py-1.5 text-sm text-orange-700 hover:bg-orange-100">
            查看异常行为线索 <ExternalLink className="h-3 w-3" />
          </Link>
        )}
      </div>

      {/* Page Nav */}
      <div className="flex gap-1 text-xs border-b pb-2">
        {['结果概览', '行为过程', '规则核对', '比较参考', '证据记录'].map(l => (
          <span key={l} className="px-3 py-1 text-gray-500 cursor-pointer hover:text-gray-700">{l}</span>
        ))}
      </div>

      {/* Summary */}
      <Card>
        <CardHeader><CardTitle className="text-base">结果形成说明</CardTitle></CardHeader>
        <CardContent><p className="text-sm text-gray-600">{r.summary}</p></CardContent>
      </Card>

      {/* Key Facts */}
      <Card>
        <CardHeader><CardTitle className="text-base">关键事实</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-5 gap-3 text-center">
            {r.keyFacts.map(f => (
              <div key={f.label} className="bg-gray-50 rounded p-3">
                <div className="text-xs text-gray-500">{f.label}</div>
                <div className="text-lg font-bold text-gray-900 mt-1">{f.value}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Timeline */}
      <Card>
        <CardHeader><CardTitle className="text-base">行为过程</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3">
            {r.timeline.map((e, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="text-xs font-medium text-gray-900 w-12">{e.time}</span>
                <div className="w-2 h-2 rounded-full bg-blue-400" />
                <span className="text-sm text-gray-600">{e.event}</span>
                {i < r.timeline.length - 1 && <div className="absolute left-[59px] w-px h-8 bg-gray-200 ml-2" />}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Rule Checks */}
      <Card>
        <CardHeader><CardTitle className="text-base">规则条件逐项核对</CardTitle></CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-gray-500">
                <th className="pb-2">判断内容</th><th className="pb-2">规则要求</th><th className="pb-2">本次实际情况</th><th className="pb-2">核对结果</th>
              </tr>
            </thead>
            <tbody>
              {r.ruleChecks.map((c, i) => (
                <tr key={i} className="border-b">
                  <td className="py-2">{c.condition}</td><td className="py-2 text-gray-600">{c.requirement}</td><td className="py-2">{c.actual}</td>
                  <td className="py-2"><Badge className="text-[10px] bg-green-100 text-green-800">{c.result}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-sm font-medium text-gray-900 mt-3">结论：已达到当前生效规则规定的线索生成条件。</p>
        </CardContent>
      </Card>

      {/* Reasonable Scenarios */}
      <Card>
        <CardHeader><CardTitle className="text-base">需要进一步核实</CardTitle></CardHeader>
        <CardContent>
          <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
            {r.reasonableChecks.map((item, i) => <li key={i}>{item}</li>)}
          </ul>
        </CardContent>
      </Card>

      {/* Comparison */}
      <Card>
        <CardHeader><CardTitle className="text-base">比较参考</CardTitle></CardHeader>
        <CardContent>
          <div className="text-sm text-gray-600 space-y-1">
            <p>本次撤回4次｜{r.comparison.self}｜{r.comparison.peers}</p>
            <p>{r.comparison.position}</p>
          </div>
          <p className="text-xs text-gray-400 mt-2">仅用于解释和排序，不改变正式规则。</p>
        </CardContent>
      </Card>

      {/* Evidence */}
      <Card>
        <CardHeader><CardTitle className="text-base">证据记录</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2 text-xs">
            {r.evidence.map((e, i) => <span key={i} className="bg-gray-50 border rounded px-2 py-1">{e}</span>)}
          </div>
          <div className="flex gap-3 mt-3">
            <Link href="/monitoring-data" className="text-xs text-blue-600 hover:underline">查看原始记录</Link>
            <Link href="/rules-knowledge" className="text-xs text-blue-600 hover:underline">查看规则依据</Link>
          </div>
        </CardContent>
      </Card>

      {/* Version */}
      <Card>
        <CardHeader><CardTitle className="text-base">数据与版本</CardTitle></CardHeader>
        <CardContent>
          <p className="text-xs text-gray-500">场景版本{r.version.scenarioVersion}｜规则版本{r.version.ruleVersion}｜当前结果版本{r.version.current}</p>
        </CardContent>
      </Card>
    </div>
  )
}
