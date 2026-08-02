'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, ExternalLink } from 'lucide-react'

const CLUE_DATA: Record<string, {
  id: string; title: string; source: string; entity: string; entityId: string; scenario: string
  formationTime: string; associatedResultId: string; stage: string; level: string
  assignee: string; deadline: string; deadlineStatus: string; currentTask: string
  latestProgress: string; recognitionResult: string; summary: string
  facts: { item: string; status: string; evidence: string; detail: string }[]
  verifyTasks: { question: string; assignee: string; status: string; conclusion: string }[]
  entityStatement: string
  timeline: { time: string; event: string }[]
}> = {
  'XS-20260802-0003': {
    id: 'XS-20260802-0003',
    title: '陕西示范能源一公司关门前多次撤回申报并大幅调整价格',
    source: '系统监测',
    entity: '陕西示范能源一公司',
    entityId: 'ENT-0001',
    scenario: 'R2-S10 关门前频繁撤回并大幅调价',
    formationTime: '2026-08-02 18:10',
    associatedResultId: 'JR-20260802-0017',
    stage: '核实中',
    level: '一般',
    assignee: '张某',
    deadline: '2026年8月5日',
    deadlineStatus: '剩余2个工作日',
    currentTask: '完成撤回原因和市场背景核实',
    latestProgress: '已收到主体说明，待核对交易记录',
    recognitionResult: '尚未认定',
    summary: '系统发现该主体在指定交易活动关门前规定时间内发生4次有效撤回，最大调价幅度为35%，并已达到该场景当前生效的线索生成条件。',
    facts: [
      { item: '行为发生时间', status: '已确认', evidence: '申报操作记录', detail: '8月2日14:10—14:48' },
      { item: '有效撤回次数', status: '已确认', evidence: '申报撤回记录', detail: '4次' },
      { item: '最大调价幅度', status: '已确认', evidence: '申报价格记录', detail: '35%' },
      { item: '是否受系统故障影响', status: '待核实', evidence: '系统运行记录', detail: '暂未发现' },
      { item: '是否存在合理业务原因', status: '待核实', evidence: '主体说明材料', detail: '已提交说明' },
    ],
    verifyTasks: [
      { question: '撤回记录是否有效', assignee: '张某', status: '已完成', conclusion: '是' },
      { question: '调价幅度是否准确', assignee: '李某', status: '已完成', conclusion: '是' },
      { question: '是否受到系统故障影响', assignee: '王某', status: '核实中', conclusion: '暂未发现' },
      { question: '主体提出的合理原因是否成立', assignee: '张某', status: '等待材料', conclusion: '待核实' },
    ],
    entityStatement: '8月3日已收到书面说明：因市场供需信息变化调整报价。核实意见：能够解释价格调整，但尚不能完全解释多次撤回。',
    timeline: [
      { time: '8月2日 18:10', event: '系统生成线索' },
      { time: '8月2日 18:20', event: '分派给张某' },
      { time: '8月3日 09:00', event: '发出主体说明要求' },
      { time: '8月3日 16:30', event: '收到主体书面说明' },
      { time: '8月4日 10:15', event: '完成交易记录核对' },
    ],
  },
}

export default function ClueDetailPage() {
  const { clueId } = useParams<{ clueId: string }>()
  const c = CLUE_DATA[clueId] ?? CLUE_DATA['XS-20260802-0003']

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-xs text-gray-400">
        <Link href="/clues" className="hover:text-gray-600 flex items-center gap-1"><ArrowLeft className="h-3 w-3" /> 异常行为线索</Link>
        <span>›</span>
        <span className="text-gray-600">{c.id}</span>
      </div>

      {/* Top - Fixed Summary */}
      <div className="bg-white rounded-lg border p-5">
        <h1 className="text-lg font-bold text-gray-900">{c.title}</h1>
        <div className="flex items-center gap-2 mt-1 text-xs text-gray-500 flex-wrap">
          <span>来源：{c.source}</span><span>|</span>
          <span>场景：{c.scenario}</span><span>|</span>
          <span>主体：<Link href={`/market-entities/${c.entityId}`} className="text-blue-600 hover:underline">{c.entity}</Link></span>
        </div>
        <div className="grid grid-cols-4 gap-4 mt-4">
          <div><span className="text-xs text-gray-400">办理阶段</span><div><Badge className="bg-yellow-100 text-yellow-800">{c.stage}</Badge></div></div>
          <div><span className="text-xs text-gray-400">监测等级/场景阶段</span><div className="text-sm font-medium">{c.level}</div></div>
          <div><span className="text-xs text-gray-400">负责人</span><div className="text-sm font-medium">{c.assignee}</div></div>
          <div><span className="text-xs text-gray-400">办理期限</span><div className="text-sm font-medium">{c.deadline}（{c.deadlineStatus}）</div></div>
        </div>
        <div className="mt-3 bg-blue-50 rounded p-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs text-blue-600 font-medium">当前待办：</span>
              <span className="text-sm text-blue-900 ml-1">{c.currentTask}</span>
            </div>
            <button className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700">更新核实进展</button>
          </div>
          <p className="text-xs text-blue-600 mt-1">最新进展：{c.latestProgress}</p>
        </div>
      </div>

      {/* Process Stepper */}
      <Card>
        <CardContent className="py-3">
          <div className="flex items-center justify-between text-xs">
            {[
              { label: '线索形成', status: 'completed' },
              { label: '事实核实', status: 'current' },
              { label: '异常行为认定', status: 'pending' },
              { label: '分类处置', status: 'pending' },
              { label: '办结归档', status: 'pending' },
            ].map((step, i, arr) => (
              <div key={i} className="flex items-center gap-1">
                <span className={`px-2 py-1 rounded-full text-[10px] font-medium ${
                  step.status === 'completed' ? 'bg-green-100 text-green-700' :
                  step.status === 'current' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-400'
                }`}>{step.label}</span>
                {i < arr.length - 1 && <span className="text-gray-300">──</span>}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Page Nav */}
      <div className="flex gap-1 text-xs border-b pb-2">
        {['线索概览', '事实与证据', '事实核实', '认定记录', '分类处置'].map(l => (
          <span key={l} className="px-3 py-1 text-gray-500 cursor-pointer hover:text-gray-700">{l}</span>
        ))}
      </div>

      {/* Facts & Evidence */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">事实与证据</CardTitle>
            <span className="text-xs text-gray-400">关联风险监测结果：<Link href={`/monitoring-results/${c.associatedResultId}`} className="text-blue-600 hover:underline">{c.associatedResultId}</Link></span>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600 mb-3">{c.summary}</p>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-gray-500">
                <th className="pb-2">事实项目</th><th className="pb-2">当前情况</th><th className="pb-2">证据来源</th><th className="pb-2">状态</th>
              </tr>
            </thead>
            <tbody>
              {c.facts.map(f => (
                <tr key={f.item} className="border-b">
                  <td className="py-2">{f.item}</td><td className="py-2 text-gray-600">{f.detail}</td><td className="py-2 text-gray-500">{f.evidence}</td>
                  <td className="py-2"><Badge className="text-[10px]">{f.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex gap-3 mt-3">
            <Link href="/monitoring-data" className="text-xs text-blue-600 hover:underline flex items-center gap-1">查看原始数据 <ExternalLink className="h-3 w-3" /></Link>
          </div>
        </CardContent>
      </Card>

      {/* Verification Tasks */}
      <Card>
        <CardHeader><CardTitle className="text-base">事实核实</CardTitle></CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-gray-500">
                <th className="pb-2">核实问题</th><th className="pb-2">负责人</th><th className="pb-2">状态</th><th className="pb-2">结论</th>
              </tr>
            </thead>
            <tbody>
              {c.verifyTasks.map(t => (
                <tr key={t.question} className="border-b">
                  <td className="py-2">{t.question}</td><td className="py-2">{t.assignee}</td>
                  <td className="py-2"><Badge className="text-[10px]">{t.status}</Badge></td><td className="py-2 text-gray-600">{t.conclusion}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Entity Statement */}
      <Card>
        <CardHeader><CardTitle className="text-base">主体说明</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600">{c.entityStatement}</p>
          <button className="text-xs text-blue-600 hover:underline mt-1">查看材料</button>
        </CardContent>
      </Card>

      {/* Recognition (future) */}
      <Card>
        <CardHeader><CardTitle className="text-base">异常行为认定</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-gray-400">当前状态：尚未进入认定。完成全部关键事实核实后，可提交形成认定意见。</p>
        </CardContent>
      </Card>

      {/* Disposal (future) */}
      <Card>
        <CardHeader><CardTitle className="text-base">分类处置</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-gray-400">尚未形成异常行为认定结果，暂不进入分类处置。</p>
        </CardContent>
      </Card>

      {/* Full Timeline */}
      <Card>
        <CardHeader><CardTitle className="text-base">全过程记录</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3">
            {c.timeline.map((e, i) => (
              <div key={i} className="flex items-center gap-3 text-sm">
                <span className="text-xs font-medium text-gray-400 w-28">{e.time}</span>
                <div className="w-2 h-2 rounded-full bg-blue-400" />
                <span className="text-gray-600">{e.event}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
