'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ExternalLink, AlertTriangle, ClipboardCheck, FileCheck2 } from 'lucide-react'
import { ContextBackLink } from '@/components/common/ContextBackLink'
import { parseListParams, type ListParams } from '@/lib/search-params'
import { getClueById } from '@/mocks/selectors'
import { getCluePhaseStatuses, canEnterRecognition, getRecognitionReadiness } from '@/lib/clue-progress'
import type { AbnormalBehaviorClue } from '@/domains/types'

const stageColors: Record<string, string> = {
  待核实: 'bg-blue-100 text-blue-800',
  核实中: 'bg-yellow-100 text-yellow-800',
  待认定: 'bg-orange-100 text-orange-800',
  已认定待处置: 'bg-purple-100 text-purple-800',
  处置中: 'bg-red-100 text-red-800',
  已办结: 'bg-gray-100 text-gray-600',
}
const MOCK_MEASURES = [
  '提醒、提示或约谈',
  '书面说明或整改',
  '公开通报或信用处理',
  '交易相关措施',
  '系统访问或权限措施',
  '向监管部门报告',
  '移交其他部门处理',
]

type Task = NonNullable<AbnormalBehaviorClue['verificationTasks']>[number]
type TimelineItem = { time: string; event: string }

function demoNote() {
  return '以下操作仅更新当前原型演示状态，不代表生产提交；刷新后恢复确定性Mock初始状态。'
}

export function ClueDetailView() {
  const { clueId } = useParams<{ clueId: string }>()
  const searchParams = useSearchParams()
  const listParams = useMemo(() => parseListParams(searchParams), [searchParams])
  const original = getClueById(clueId)

  const [tasks, setTasks] = useState<Task[]>(original?.verificationTasks ?? [])
  const [timeline, setTimeline] = useState<TimelineItem[]>(original?.timeline ?? [])
  const [stage, setStage] = useState(original?.stage ?? '待核实')
  const [recognitionResult, setRecognitionResult] = useState(original?.recognitionResult ?? '尚未认定')
  const [recognitionRecord, setRecognitionRecord] = useState<{ result: string; basis: string; personnel: string; date: string } | null>(null)
  const [disposalMeasures, setDisposalMeasures] = useState<string[]>(original?.disposal?.measures ?? [])
  const [disposalStatus, setDisposalStatus] = useState(original?.disposal?.status ?? '')

  const [progressOpen, setProgressOpen] = useState(false)
  const [recognitionOpen, setRecognitionOpen] = useState(false)
  const [disposalOpen, setDisposalOpen] = useState(false)

  // 从预警处置等新入口进入时，定位到线索详情对应区域
  useEffect(() => {
    if (!listParams.section) return
    const el = document.getElementById(`clue-section-${listParams.section}`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [listParams.section])

  if (!original) {
    return (
      <div className="p-6">
        <ContextBackLink href="/clues" source="异常行为线索列表" backParams={listParams} />
        <div className="mt-6 bg-white rounded-lg border p-8 text-center text-sm text-gray-500">
          未找到该异常行为线索（{clueId}）。
        </div>
      </div>
    )
  }

  const c = original
  const currentClue: Pick<AbnormalBehaviorClue, 'stage' | 'recognitionResult' | 'verificationTasks'> = {
    stage,
    recognitionResult,
    verificationTasks: tasks,
  }
  const phases = getCluePhaseStatuses(currentClue)
  const readiness = getRecognitionReadiness(currentClue)
  const recognitionReady = canEnterRecognition(currentClue)
  const recognized = recognitionResult === '认定为异常行为'
  const notRecognized = recognitionResult === '不认定为异常行为'
  const undecided = recognitionResult === '暂无法认定'

  const mainActionLabel =
    stage === '待核实' ? '开始事实核实'
    : stage === '核实中' ? '更新核实进展'
    : stage === '待认定' ? '登记认定结果'
    : stage === '已认定待处置' ? '制定处置措施'
    : stage === '处置中' ? '更新执行情况'
    : stage === '已办结' ? '已办结归档'
    : '更新核实进展'

  const mainAction =
    stage === '已办结' ? null
    : stage === '待认定' ? (
        <button
          onClick={() => setRecognitionOpen(true)}
          className="bg-orange-600 text-white px-4 py-2 rounded text-sm hover:bg-orange-700"
        >
          登记认定结果
        </button>
      )
    : stage === '已认定待处置' ? (
        <button onClick={() => setDisposalOpen(true)} className="bg-purple-600 text-white px-4 py-2 rounded text-sm hover:bg-purple-700">
          制定处置措施
        </button>
      )
    : stage === '处置中' ? (
        <button onClick={() => setDisposalOpen(true)} className="bg-purple-600 text-white px-4 py-2 rounded text-sm hover:bg-purple-700">
          更新执行情况
        </button>
      )
    : (
        <button
          onClick={() => (stage === '待核实' ? setProgressOpen(true) : setProgressOpen(true))}
          className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700"
        >
          {mainActionLabel}
        </button>
      )

  const addTimeline = (event: string) => {
    setTimeline(prev => [...prev, { time: '8月2日 演示操作', event }])
  }

  // 从预警处置 / 业务办理看板进入时，返回来源页面并保留来源页签
  const fromWarning = listParams.from === 'warning-disposition'
  const fromTaskBoard = listParams.from === 'task-board'
  const backHref = fromWarning ? '/warning-disposition' : fromTaskBoard ? '/task-board' : '/clues'
  const backParams: Partial<ListParams> | undefined = fromWarning
    ? { tab: (listParams.backTab as ListParams['tab']) ?? 'warnings' }
    : fromTaskBoard
      ? undefined
      : listParams
  const backSource = fromWarning ? '预警处置' : fromTaskBoard ? '业务办理看板' : '异常行为线索列表'

  return (
    <div className="space-y-5">
      <ContextBackLink href={backHref} source={backSource} backParams={backParams} />

      {/* 来源数据更新提示 */}
      {c.dataUpdateNotice && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
          <div className="text-sm text-red-800">
            <p className="font-medium">{c.dataUpdateNotice.text}</p>
            <p className="text-xs mt-1">需重新核实的要点：{c.dataUpdateNotice.reVerifyFacts.join('、')}。</p>
            <p className="text-xs mt-1">系统不自动关闭线索，也不自动修改认定结果。</p>
          </div>
        </div>
      )}

      {/* 第一屏：线索概览 */}
      <div className="bg-white rounded-lg border p-5">
        <h1 className="text-lg font-bold text-gray-900">{c.factSummary.split('。')[0]}。</h1>
        <div className="flex items-center gap-2 mt-1 text-xs text-gray-500 flex-wrap">
          <span>{c.id}</span><span>|</span>
          <span>来源：{c.source}</span><span>|</span>
          <span>主体：<Link href={`/market-entities/${c.entityId}?tab=clues&highlightId=${c.id}`} className="text-blue-600 hover:underline">{c.entityName}</Link></span><span>|</span>
          <span>场景：<Link href={`/scenarios/${c.scenarioId}`} className="text-blue-600 hover:underline">{c.scenarioName}</Link></span>
          {c.primaryResultId && (
            <span>| 主关联结果：<Link href={`/monitoring-results/${c.primaryResultId}`} className="text-blue-600 hover:underline">{c.primaryResultId}</Link></span>
          )}
        </div>

        {/* 当前状态（第一屏视觉重点） */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mt-4">
          <div>
            <div className="text-xs text-gray-400">办理阶段</div>
            <Badge className={`mt-1 text-[10px] ${stageColors[stage] ?? ''}`}>{stage}</Badge>
          </div>
          <div>
            <div className="text-xs text-gray-400">监测等级/场景阶段</div>
            <div className="text-sm font-medium mt-1">{c.monitoringLevel}</div>
          </div>
          <div>
            <div className="text-xs text-gray-400">当前负责人</div>
            <div className="text-sm font-medium mt-1">{c.assignee}</div>
          </div>
          <div>
            <div className="text-xs text-gray-400">办理期限</div>
            <div className={`text-sm font-medium mt-1 ${c.deadlineStatus === '已超期' ? 'text-red-600' : c.deadlineStatus === '临期' ? 'text-yellow-600' : ''}`}>
              {c.deadline}
              {c.deadlineStatus !== '正常' && `（${c.deadlineStatus}）`}
            </div>
          </div>
          <div>
            <div className="text-xs text-gray-400">认定结果</div>
            <div className="text-sm font-medium mt-1">
              {recognitionResult === '尚未认定' ? <span className="text-gray-400">尚未认定</span> : (
                <Badge className={`text-[10px] ${recognized ? 'bg-red-100 text-red-800' : notRecognized ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                  {recognitionResult}
                </Badge>
              )}
            </div>
          </div>
          <div>
            <div className="text-xs text-gray-400">最新进展</div>
            <div className="text-xs text-gray-600 mt-1">{c.latestProgress}</div>
          </div>
        </div>

        {/* 当前待办 —— 第一屏视觉重点 */}
        <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-blue-700">当前待办：</span>
              <span className="text-sm font-medium text-blue-900">{c.currentTask}</span>
            </div>
            {mainAction}
          </div>
        </div>

        <p className="text-xs text-gray-400 mt-3">监测等级或场景阶段与认定结果相互独立，不代表认定结论。</p>
        {c.stage !== '已办结' && (
          <p className="text-xs text-blue-600 mt-1">
            当前阶段为【{c.stage}】，请在下方【{c.stage === '待核实' || c.stage === '核实中' ? '事实核实' : c.stage === '待认定' ? '认定记录' : c.stage === '已认定待处置' || c.stage === '处置中' ? '分类处置' : '事实核实'}】区域继续办理。
          </p>
        )}
      </div>

      {/* 办理进度 */}
      <Card>
        <CardContent className="py-3">
          <div className="flex items-center justify-between text-xs flex-wrap gap-2">
            {phases.map((p, i) => (
              <div key={p.phase} className="flex items-center gap-1">
                <div
                  className={`px-2 py-1 rounded-full text-[10px] font-medium ${
                    p.status === '已完成' ? 'bg-green-100 text-green-700'
                    : p.status === '进行中' ? 'bg-blue-100 text-blue-700'
                    : p.status === '不适用' ? 'bg-gray-100 text-gray-400 line-through'
                    : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  {p.phase}{p.note ? `｜${p.note}` : ''}
                </div>
                {i < phases.length - 1 && <span className="text-gray-300">→</span>}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 事实与证据 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">事实与证据</CardTitle>
            <span className="text-xs text-gray-400">线索形成时间 {c.formationTime.slice(0, 16).replace('T', ' ')}</span>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600 mb-3">{c.factSummary}</p>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-gray-500">
                <th className="pb-2">事实项目</th><th className="pb-2">当前情况</th><th className="pb-2">证据来源</th><th className="pb-2">状态</th>
              </tr>
            </thead>
            <tbody>
              {(c.facts ?? []).map(f => (
                <tr key={f.item} className="border-b">
                  <td className="py-2">{f.item}</td>
                  <td className="py-2 text-gray-600">{f.detail}</td>
                  <td className="py-2 text-gray-500">{f.evidence}</td>
                  <td className="py-2"><Badge className={`text-[10px] ${f.status === '已确认' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>{f.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex gap-3 mt-3">
            <Link href={`/monitoring-data?resultId=${c.primaryResultId || ''}`} className="text-xs text-blue-600 hover:underline flex items-center gap-1">
              查看原始数据 <ExternalLink className="h-3 w-3" />
            </Link>
            {c.primaryResultId && (
              <Link href={`/monitoring-results/${c.primaryResultId}`} className="text-xs text-blue-600 hover:underline">
                查看主关联风险监测结果
              </Link>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 事实核实 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">事实核实</CardTitle>
            {(stage === '待核实' || stage === '核实中') && (
              <button onClick={() => setProgressOpen(true)} className="text-xs text-blue-600 border border-blue-600 rounded px-2 py-1 hover:bg-blue-50">
                更新核实进展
              </button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-gray-500">
                <th className="pb-2">核实问题</th><th className="pb-2">负责人</th><th className="pb-2">当前状态</th><th className="pb-2">结论摘要</th><th className="pb-2">证据引用</th><th className="pb-2">下一步</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((t, i) => (
                <tr key={i} className="border-b">
                  <td className="py-2">{t.question}</td>
                  <td className="py-2 text-gray-600">{t.assignee}</td>
                  <td className="py-2">
                    <Badge className={`text-[10px] ${t.status === '已完成' ? 'bg-green-100 text-green-800' : t.status === '核实中' ? 'bg-yellow-100 text-yellow-800' : t.status === '等待材料' ? 'bg-orange-100 text-orange-800' : 'bg-gray-100 text-gray-600'}`}>{t.status}</Badge>
                  </td>
                  <td className="py-2 text-gray-600">{t.conclusion}</td>
                  <td className="py-2 text-gray-500">{t.evidenceRef}</td>
                  <td className="py-2 text-gray-500">{t.nextStep}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {c.entityStatement && (
            <div className="mt-3 bg-gray-50 rounded p-3">
              <p className="text-xs font-medium text-gray-600">主体说明</p>
              <p className="text-sm text-gray-600 mt-1">{c.entityStatement}</p>
              <p className="text-xs text-gray-400 mt-1">主体说明是证据之一，不直接等于核实结论。</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 异常行为认定 */}
      <Card id="clue-section-recognition">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">异常行为认定</CardTitle>
            {!recognized && !notRecognized && stage !== '已办结' && (
              <button
                onClick={() => setRecognitionOpen(true)}
                disabled={!recognitionReady}
                className="text-xs bg-orange-600 text-white rounded px-2 py-1 hover:bg-orange-700 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                登记认定结果
              </button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {recognized || notRecognized || undecided || recognitionRecord ? (
            <div className="space-y-2 text-sm text-gray-600">
              <div>
                <span>认定结果：</span>
                <Badge className={`ml-1 text-[10px] ${recognized ? 'bg-red-100 text-red-800' : notRecognized ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                  {recognitionResult}
                </Badge>
              </div>
              {(recognitionRecord ?? c.recognition) && (
                <p className="text-xs text-gray-500">
                  依据：{recognitionRecord?.basis ?? c.recognition?.basis}｜人员：{recognitionRecord?.personnel ?? c.recognition?.personnel}｜日期：{recognitionRecord?.date ?? c.recognition?.date}
                </p>
              )}
              {undecided && (
                <p className="text-xs text-yellow-700">
                  当前关键事实或证据不足，暂无法形成认定结论。需补充材料、明确负责人与复查时间，不得直接作为永久关闭理由。
                </p>
              )}
              <p className="text-xs text-gray-400">
                提示：监测等级或场景阶段（{c.monitoringLevel}）与认定结果相互独立，两者不得相互覆盖。
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-gray-500">
                {stage === '待认定'
                  ? '主要事实核实已完成，等待形成异常行为认定结果。'
                  : '当前尚未进入认定。完成全部关键事实核实后可提交形成认定意见。'}
              </p>
              <div className="flex gap-6 text-sm">
                <span>已确认关键事实：<span className="font-medium">{readiness.confirmed}项</span></span>
                <span>待核实关键事实：<span className="font-medium text-yellow-700">{readiness.pending}项</span></span>
                <span>主体说明：<span className="font-medium">{readiness.statementReceived ? '已收到' : '未收到'}</span></span>
              </div>
              {!recognitionReady && (
                <p className="text-xs text-gray-400">关键核实问题尚未全部完成，登记认定结果暂不可用。</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 分类处置 */}
      <Card id="clue-section-disposal">
        <CardHeader><CardTitle className="text-base">分类处置</CardTitle></CardHeader>
        <CardContent>
          {notRecognized ? (
            <p className="text-sm text-gray-500">经核实本线索未认定为异常行为，不进入分类处置，直接办结归档。</p>
          ) : undecided ? (
            <p className="text-sm text-yellow-700">暂无法认定，返回补充核实或持续观察，不进入正式处置。</p>
          ) : recognized ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-purple-600" />
                <span className="text-sm text-gray-600">已认定为异常行为，进入分类处置。</span>
                {(stage === '已认定待处置' || stage === '处置中') && (
                  <button onClick={() => setDisposalOpen(true)} className="ml-auto text-xs bg-purple-600 text-white rounded px-2 py-1 hover:bg-purple-700">
                    {stage === '处置中' ? '更新执行情况' : '制定处置措施'}
                  </button>
                )}
              </div>
              {disposalMeasures.length > 0 && (
                <div className="bg-purple-50 border border-purple-200 rounded p-3">
                  <p className="text-xs font-medium text-purple-800">已记录处置措施（仅原型演示）</p>
                  <ul className="list-disc list-inside text-sm text-purple-800 mt-1 space-y-0.5">
                    {disposalMeasures.map((m, i) => <li key={i}>{m}</li>)}
                  </ul>
                  <p className="text-xs text-purple-700 mt-1">执行状态：{disposalStatus || '待执行'}</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-500">尚未形成异常行为认定结果，暂不进入分类处置。</p>
          )}

          {/* 临时系统保护措施（与正式处置分开） */}
          {c.tempProtection && (
            <div className="mt-3 bg-orange-50 border border-orange-200 rounded p-3">
              <p className="text-xs font-medium text-orange-800">临时系统保护措施</p>
              <p className="text-xs text-orange-700 mt-1">原因：{c.tempProtection.reason}｜开始时间：{c.tempProtection.startTime}</p>
              <ul className="list-disc list-inside text-xs text-orange-700 mt-1 space-y-0.5">
                {c.tempProtection.measures.map((m, i) => <li key={i}>{m}</li>)}
              </ul>
              <p className="text-xs text-orange-600 mt-1">{c.tempProtection.note}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 全过程记录 */}
      <Card id="clue-section-archive">
        <CardHeader><CardTitle className="text-base">全过程记录</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3">
            {timeline.map((e, i) => (
              <div key={i} className="flex items-center gap-3 text-sm">
                <span className="text-xs font-medium text-gray-400 w-28 shrink-0">{e.time}</span>
                <div className="w-2 h-2 rounded-full bg-blue-400 shrink-0" />
                <span className="text-gray-600">{e.event}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-3">{demoNote()}</p>
        </CardContent>
      </Card>

      {/* 更新核实进展演示弹窗 */}
      {progressOpen && (
        <DemoModal title="更新核实进展" onClose={() => setProgressOpen(false)}>
          <form
            className="space-y-2"
            onSubmit={e => {
              e.preventDefault()
              const form = new FormData(e.target as HTMLFormElement)
              const question = String(form.get('question') || '')
              const status = String(form.get('status') || '核实中')
              const conclusion = String(form.get('conclusion') || '')
              const evidenceRef = String(form.get('evidenceRef') || '')
              const nextStep = String(form.get('nextStep') || '')
              setTasks(prev => prev.map(t => (t.question === question ? { ...t, status: status as Task['status'], conclusion, evidenceRef, nextStep } : t)))
              addTimeline(`更新核实进展：${question} → ${status}`)
              if (status === '已完成' && stage === '待核实') setStage('核实中')
              setProgressOpen(false)
            }}
          >
            <label className="block text-xs">
              <span className="text-gray-500">核实问题</span>
              <select name="question" className="border rounded px-2 py-1 w-full mt-1 text-sm" required>
                {tasks.map(t => (
                  <option key={t.question} value={t.question}>{t.question}</option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs">
                <span className="text-gray-500">当前状态</span>
                <select name="status" className="border rounded px-2 py-1 w-full mt-1 text-sm" defaultValue="已完成">
                  <option value="已完成">已完成</option>
                  <option value="核实中">核实中</option>
                  <option value="等待材料">等待材料</option>
                  <option value="未开始">未开始</option>
                </select>
              </label>
              <label className="block text-xs">
                <span className="text-gray-500">结论摘要</span>
                <input name="conclusion" className="border rounded px-2 py-1 w-full mt-1 text-sm" placeholder="是 / 否 / 待核实" />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs">
                <span className="text-gray-500">证据引用</span>
                <input name="evidenceRef" className="border rounded px-2 py-1 w-full mt-1 text-sm" placeholder="证据名称" />
              </label>
              <label className="block text-xs">
                <span className="text-gray-500">下一步</span>
                <input name="nextStep" className="border rounded px-2 py-1 w-full mt-1 text-sm" placeholder="后续动作" />
              </label>
            </div>
            <p className="text-xs text-orange-600 pt-1">{demoNote()}</p>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" className="border rounded px-3 py-1.5 text-sm hover:bg-gray-50" onClick={() => setProgressOpen(false)}>取消</button>
              <button type="submit" className="bg-blue-600 text-white rounded px-3 py-1.5 text-sm hover:bg-blue-700">保存核实进展</button>
            </div>
          </form>
        </DemoModal>
      )}

      {/* 登记认定结果演示弹窗 */}
      {recognitionOpen && (
        <DemoModal title="登记认定结果" onClose={() => setRecognitionOpen(false)}>
          <form
            className="space-y-2"
            onSubmit={e => {
              e.preventDefault()
              const form = new FormData(e.target as HTMLFormElement)
              const result = String(form.get('result') || '')
              const basis = String(form.get('basis') || '')
              const nextStep = String(form.get('nextStep') || '')
              if (result === '暂无法认定' && !nextStep.trim()) {
                window.alert('暂无法认定必须填写下一步（补充核实/持续观察/等待材料等）。')
                return
              }
              setRecognitionResult(result as AbnormalBehaviorClue['recognitionResult'])
              setRecognitionRecord({ result, basis, personnel: c.assignee, date: '2026-08-02（演示）' })
              if (result === '认定为异常行为') {
                setStage('已认定待处置')
                addTimeline('登记认定结果：认定为异常行为，进入分类处置')
              } else if (result === '不认定为异常行为') {
                setStage('已办结')
                addTimeline('登记认定结果：不认定为异常行为，直接办结归档')
              } else {
                setStage('核实中')
                addTimeline('登记认定结果：暂无法认定，安排补充核实')
              }
              setRecognitionOpen(false)
            }}
          >
            <div>
              <span className="text-xs text-gray-500">认定结果</span>
              <div className="grid grid-cols-3 gap-2 mt-1">
                <label className="border rounded p-2 text-xs flex items-center gap-1.5 cursor-pointer">
                  <input type="radio" name="result" value="认定为异常行为" defaultChecked /> 认定为异常行为
                </label>
                <label className="border rounded p-2 text-xs flex items-center gap-1.5 cursor-pointer">
                  <input type="radio" name="result" value="不认定为异常行为" /> 不认定为异常行为
                </label>
                <label className="border rounded p-2 text-xs flex items-center gap-1.5 cursor-pointer">
                  <input type="radio" name="result" value="暂无法认定" /> 暂无法认定
                </label>
              </div>
            </div>
            <label className="block text-xs">
              <span className="text-gray-500">适用依据</span>
              <input name="basis" className="border rounded px-2 py-1 w-full mt-1 text-sm" defaultValue="《陕西电力市场监管办法》相关条款" />
            </label>
            <label className="block text-xs">
              <span className="text-gray-500">下一步（暂无法认定必填）</span>
              <input name="nextStep" className="border rounded px-2 py-1 w-full mt-1 text-sm" placeholder="补充核实 / 持续观察 / 等待外部材料" />
            </label>
            <p className="text-xs text-gray-400">认定结果与监测等级相互独立；暂无法认定必须填写后续动作，不直接作为永久关闭理由。</p>
            <p className="text-xs text-orange-600">{demoNote()}</p>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" className="border rounded px-3 py-1.5 text-sm hover:bg-gray-50" onClick={() => setRecognitionOpen(false)}>取消</button>
              <button type="submit" className="bg-orange-600 text-white rounded px-3 py-1.5 text-sm hover:bg-orange-700">保存认定结果</button>
            </div>
          </form>
        </DemoModal>
      )}

      {/* 制定处置措施演示弹窗 */}
      {disposalOpen && (
        <DemoModal title={stage === '处置中' ? '更新执行情况' : '制定处置措施'} onClose={() => setDisposalOpen(false)}>
          <form
            className="space-y-2"
            onSubmit={e => {
              e.preventDefault()
              const form = new FormData(e.target as HTMLFormElement)
              const selected = MOCK_MEASURES.filter(m => form.get(m) === 'on')
              const status = String(form.get('status') || '执行中')
              setDisposalMeasures(selected.length > 0 ? selected : disposalMeasures)
              setDisposalStatus(status)
              setStage(prev => (prev === '已认定待处置' ? '处置中' : prev))
              addTimeline(stage === '处置中' ? '更新处置执行情况' : '制定分类处置措施')
              setDisposalOpen(false)
            }}
          >
            <div>
              <span className="text-xs text-gray-500">处置措施（仅使用Mock中已定义措施类型）</span>
              <div className="grid grid-cols-2 gap-1 mt-1">
                {MOCK_MEASURES.map(m => (
                  <label key={m} className="flex items-center gap-1.5 text-xs border rounded px-2 py-1.5 cursor-pointer">
                    <input type="checkbox" name={m} defaultChecked={disposalMeasures.includes(m)} /> {m}
                  </label>
                ))}
              </div>
            </div>
            <label className="block text-xs">
              <span className="text-gray-500">执行状态</span>
              <select name="status" className="border rounded px-2 py-1 w-full mt-1 text-sm" defaultValue={disposalStatus || '执行中'}>
                <option value="待执行">待执行</option>
                <option value="执行中">执行中</option>
                <option value="已完成">已完成</option>
              </select>
            </label>
            <p className="text-xs text-gray-400">处置措施类型严格依据正式制度，系统不自行创造处置类型；临时系统保护措施与正式分类处置分开。</p>
            <p className="text-xs text-orange-600">{demoNote()}</p>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" className="border rounded px-3 py-1.5 text-sm hover:bg-gray-50" onClick={() => setDisposalOpen(false)}>取消</button>
              <button type="submit" className="bg-purple-600 text-white rounded px-3 py-1.5 text-sm hover:bg-purple-700">保存</button>
            </div>
          </form>
        </DemoModal>
      )}
    </div>
  )
}

function DemoModal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-lg shadow-xl p-5 w-[520px] max-w-[92vw] max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-bold text-gray-900">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <ClipboardCheck className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
