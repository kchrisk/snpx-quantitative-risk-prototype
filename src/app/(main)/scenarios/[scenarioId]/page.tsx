'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, ArrowRight, FileSearch, AlertTriangle, BookOpen, Database } from 'lucide-react'

type ScenarioDetail = {
  name: string; id: string; domain: string; target: string; scope: string; ruleStatus: string; runStatus: string
  dataUpdateTime: string; description: string; logicSteps: string[]
  keyFacts: { name: string; currentThreshold: string; status: string }[]
  reasonableScenarios: string[]; comparisonRefs: string[]; dataRequirements: string
  dataStatus: { key: string; aux: string; impact: string }
  formalResults: number; trialResults: number; clues: number; entities: number; recentRunTime: string
}

const SCENARIO_DATA: Record<string, ScenarioDetail> = {
  'R2-S10': {
    id: 'R2-S10', name: '关门前频繁撤回并大幅调价', domain: '交易申报行为', target: '经营主体',
    scope: '指定交易活动、申报方向和关门前监测窗口', ruleStatus: '待核准', runStatus: '正常',
    dataUpdateTime: '2026年8月2日 18:00',
    description: '识别经营主体是否在交易关门前较短时间内多次撤回申报，并在重新申报时进行较大幅度调价。系统记录有关操作事实，判断是否达到正式线索生成条件，并为后续核实提供时间线、价格变化和申报记录。',
    logicSteps: ['获取申报和撤回记录', '还原关门前操作过程', '计算撤回次数和调价幅度', '核对适用范围和数据完整性', '按已生效规则判断', '形成监测结果', '达到线索生成条件时生成异常行为线索'],
    keyFacts: [
      { name: '监测时间范围', currentThreshold: '关门前规定时间窗口', status: '已明确' },
      { name: '撤回次数', currentThreshold: '以当前生效规则为准', status: '待核准' },
      { name: '调价幅度', currentThreshold: '以当前生效规则为准', status: '待核准' },
      { name: '条件组合关系', currentThreshold: '时间、次数和幅度共同判断', status: '待核准' },
    ],
    reasonableScenarios: ['交易规则或系统参数临时调整', '系统异常导致重复提交', '经营主体根据公开市场信息正常调整申报', '撤回记录是否属于有效申报', '其他经核实成立的业务原因'],
    comparisonRefs: ['主体自身历史撤回情况', '同场其他主体', '相同交易活动正常水平', '近期市场整体变化'],
    dataRequirements: '主体与交易账号、申报/修改/撤回记录、交易关门时间、申报价格和电量、交易活动及申报方向、系统操作记录、相关市场运行信息',
    dataStatus: { key: '完整', aux: '部分缺失', impact: '不影响撤回次数判断，可能影响操作原因解释' },
    formalResults: 0, trialResults: 12, clues: 0, entities: 6, recentRunTime: '2026-08-02 18:10',
  },
}

export default function ScenarioDetailPage() {
  const { scenarioId } = useParams<{ scenarioId: string }>()
  const s = SCENARIO_DATA[scenarioId] ?? SCENARIO_DATA['R2-S10']

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-2 text-xs text-gray-400">
        <Link href="/scenarios" className="hover:text-gray-600 flex items-center gap-1"><ArrowLeft className="h-3 w-3" /> 风险监测场景</Link>
        <span>›</span>
        <span className="text-gray-600">{s.name}</span>
      </div>

      {/* Top */}
      <div className="bg-white rounded-lg border p-5">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-900">{s.name}</h1>
            <p className="text-xs text-gray-500 mt-1">{s.id}｜{s.domain}</p>
            <p className="text-sm text-gray-600 mt-2">{s.description}</p>
          </div>
          <Link href={`/monitoring-results?scenarioId=${s.id}`}
            className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 shrink-0">
            查看监测结果
          </Link>
        </div>
        <div className="flex items-center gap-4 mt-4 text-xs text-gray-500 flex-wrap">
          <span>监测对象：{s.target}</span><span>|</span>
          <span>规则状态：<Badge className="text-[10px] bg-yellow-100 text-yellow-800">{s.ruleStatus}</Badge></span><span>|</span>
          <span>运行情况：<Badge className="text-[10px] bg-green-100 text-green-800">{s.runStatus}</Badge></span><span>|</span>
          <span>数据更新至：{s.dataUpdateTime}</span>
        </div>
        {s.ruleStatus === '待核准' && (
          <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded px-3 py-2 text-sm text-yellow-800">
            ⚠ 当前规则尚未正式生效，试算结果不生成正式异常行为线索。
          </div>
        )}
      </div>

      {/* Page Nav */}
      <div className="flex gap-1 text-xs border-b pb-2">
        {['场景说明', '监测逻辑', '规则与依据', '近期运行'].map(l => (
          <span key={l} className="px-3 py-1 text-gray-500 cursor-pointer hover:text-gray-700">{l}</span>
        ))}
      </div>

      {/* Monitoring Logic */}
      <Card>
        <CardHeader><CardTitle className="text-base">监测过程</CardTitle></CardHeader>
        <CardContent>
          <div className="flex items-center gap-3 flex-wrap">
            {s.logicSteps.map((step, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="bg-blue-50 border border-blue-200 rounded px-3 py-2 text-xs text-blue-800">{step}</div>
                {i < s.logicSteps.length - 1 && <ArrowRight className="h-3 w-3 text-gray-300" />}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Key Judgements */}
      <Card>
        <CardHeader><CardTitle className="text-base">关键判断</CardTitle></CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-gray-500">
                <th className="pb-2">判断内容</th><th className="pb-2">当前口径</th><th className="pb-2">状态</th>
              </tr>
            </thead>
            <tbody>
              {s.keyFacts.map(f => (
                <tr key={f.name} className="border-b">
                  <td className="py-2">{f.name}</td>
                  <td className="py-2 text-gray-600">{f.currentThreshold}</td>
                  <td className="py-2"><Badge className="text-[10px]">{f.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Reasonable Scenarios */}
      <Card>
        <CardHeader><CardTitle className="text-base">需要核实的合理情形</CardTitle></CardHeader>
        <CardContent>
          <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
            {s.reasonableScenarios.map((r, i) => <li key={i}>{r}</li>)}
          </ul>
        </CardContent>
      </Card>

      {/* Comparison Reference */}
      <Card>
        <CardHeader><CardTitle className="text-base">比较参考</CardTitle></CardHeader>
        <CardContent>
          <div className="flex gap-2 text-sm text-gray-600">{s.comparisonRefs.join(' ｜ ')}</div>
          <p className="text-xs text-gray-400 mt-2">提示：仅用于解释和排序，不改变正式规则。</p>
        </CardContent>
      </Card>

      {/* Data Status */}
      <Card>
        <CardHeader><CardTitle className="text-base">数据状态</CardTitle></CardHeader>
        <CardContent>
          <div className="text-sm text-gray-600">
            <span>关键数据{s.dataStatus.key}</span><span className="mx-2">|</span>
            <span>辅助市场信息{s.dataStatus.aux}</span><span className="mx-2">|</span>
            <span>{s.dataStatus.impact}</span>
          </div>
          <Link href="/data-operations" className="text-xs text-blue-600 hover:underline mt-1 inline-block">查看数据问题</Link>
        </CardContent>
      </Card>

      {/* Recent Run */}
      <Card>
        <CardHeader><CardTitle className="text-base">近期试算情况</CardTitle></CardHeader>
        <CardContent>
          <div className="flex gap-6 text-sm mb-3">
            <div>试算结果 <span className="font-bold">{s.trialResults}条</span></div>
            <div>涉及主体 <span className="font-bold">{s.entities}家</span></div>
            <div>正式线索 <span className="font-bold text-gray-400">0条</span></div>
          </div>
          <div className="h-20 flex items-end gap-4">
            {[1, 2, 1, 3, 2, 1, 2].map((v, i) => (
              <div key={i} className="flex-1 bg-blue-100 rounded-t" style={{ height: `${v * 16}px` }} />
            ))}
          </div>
          <div className="flex gap-3 mt-2">
            <Link href={`/monitoring-results?scenarioId=${s.id}&resultType=trial`} className="text-xs text-blue-600 hover:underline">查看试算结果</Link>
            <Link href={`/rules-knowledge?scenarioId=${s.id}`} className="text-xs text-blue-600 hover:underline">查看规则依据</Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
