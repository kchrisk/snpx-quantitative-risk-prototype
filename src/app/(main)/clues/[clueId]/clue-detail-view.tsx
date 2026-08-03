'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ExternalLink, AlertTriangle, ClipboardCheck, FileCheck2 } from 'lucide-react'
import { ContextBackLink } from '@/components/common/ContextBackLink'
import { DetailStatusSummary, type DetailStatusItem } from '@/components/common/detail/DetailStatusSummary'
import { PrimaryNextAction } from '@/components/common/detail/PrimaryNextAction'
import { DetailTabs, type DetailTabItem } from '@/components/common/detail/DetailTabs'
import { parseListParams, updateParam, type ListParams } from '@/lib/search-params'
import { getClueById } from '@/mocks/selectors'
import { getClueDetailView } from '@/mocks'
import type { AbnormalBehaviorClue } from '@/domains/types'

const WORKSPACES: DetailTabItem[] = [
  { key: 'overview', label: '线索概览' },
  { key: 'verification', label: '核实' },
  { key: 'recognition', label: '认定' },
  { key: 'disposal', label: '处置' },
  { key: 'evidence', label: '证据资料' },
  { key: 'records', label: '办理记录' },
  { key: 'related', label: '关联信息' },
]

type WorkspaceKey = (typeof WORKSPACES)[number]['key']

const stageTone: Record<string, DetailStatusItem['tone']> = {
  待核实: 'blue',
  核实中: 'yellow',
  待认定: 'orange',
  已认定待处置: 'purple',
  处置中: 'red',
  已办结: 'gray',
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
  const router = useRouter()
  const listParams = useMemo(() => parseListParams(searchParams), [searchParams])
  const original = getClueById(clueId)

  // ---- Hooks 无条件调用，满足 Rules of Hooks ----
  const [tasks, setTasks] = useState<Task[]>(original?.verificationTasks ?? [])
  const [timeline, setTimeline] = useState<TimelineItem[]>(original?.timeline ?? [])
  const [stage, setStage] = useState(original?.stage ?? '待核实')
  const [recognitionResult, setRecognitionResult] = useState(original?.recognitionResult ?? '尚未认定')
  const [recognitionRecord, setRecognitionRecord] = useState<{ result: AbnormalBehaviorClue['recognitionResult']; basis: string; personnel: string; date: string } | null>(null)
  const [disposalMeasures, setDisposalMeasures] = useState<string[]>(original?.disposal?.measures ?? [])
  const [disposalStatus, setDisposalStatus] = useState(original?.disposal?.status ?? '')

  const [progressOpen, setProgressOpen] = useState(false)
  const [recognitionOpen, setRecognitionOpen] = useState(false)
  const [disposalOpen, setDisposalOpen] = useState(false)
  // 初始工作区：优先 URL ws 参数，否则按线索初始阶段派生
  const [workspace, setWorkspace] = useState<WorkspaceKey>(() => {
    if (listParams.ws && WORKSPACES.some(w => w.key === listParams.ws)) return listParams.ws as WorkspaceKey
    return original ? getClueDetailView(original).defaultWorkspace : 'overview'
  })
  // 用户是否手动选择了工作区：手动选择后不再跟随阶段变化
  const [userSelectedWs, setUserSelectedWs] = useState<boolean>(() => Boolean(listParams.ws && WORKSPACES.some(w => w.key === listParams.ws)))

  // 当前线索 = 原对象 + 演示交互状态（不影响 Mock）
  const currentClue: AbnormalBehaviorClue | null = useMemo(() => {
    if (!original) return null
    return {
      ...original,
      stage: stage as AbnormalBehaviorClue['stage'],
      recognitionResult: recognitionResult as AbnormalBehaviorClue['recognitionResult'],
      verificationTasks: tasks,
      recognition: recognitionRecord ?? original.recognition,
      disposal:
        disposalMeasures.length > 0 || disposalStatus
          ? { measures: disposalMeasures, execution: original.disposal?.execution ?? '', status: disposalStatus || original.disposal?.status || '待执行' }
          : original.disposal,
      timeline,
    }
  }, [original, stage, recognitionResult, tasks, recognitionRecord, disposalMeasures, disposalStatus, timeline])

  const view = currentClue ? getClueDetailView(currentClue) : null
  const defaultWorkspace = view?.defaultWorkspace ?? 'verification'
  // 实际生效工作区：未手动选择时跟随当前阶段（当前阶段优先）
  const activeWorkspace = userSelectedWs ? workspace : defaultWorkspace

  // 从预警处置等新入口进入时，定位到线索详情对应区域
  useEffect(() => {
    if (!listParams.section) return
    const el = document.getElementById(`clue-section-${listParams.section}`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [listParams.section])

  if (!original || !view) {
    return (
      <div className="p-6">
        <ContextBackLink href="/clues" source="异常行为线索列表" backParams={listParams} />
        <div className="mt-6 bg-white rounded-lg border p-8 text-center text-sm text-gray-500">
          未找到该异常行为线索（{clueId}）。
        </div>
      </div>
    )
  }

  // 返回上下文：从预警处置 / 业务办理看板 / 监测结果 / 主体详情进入时返回对应页面并保留来源
  const fromWarning = listParams.from === 'warning-disposition'
  const fromTaskBoard = listParams.from === 'task-board'
  const fromResults = listParams.from === 'monitoring-results'
  const fromEntity = listParams.from === 'market-entities'
  const backHref = fromWarning ? '/warning-disposition' : fromTaskBoard ? '/task-board' : fromResults ? '/monitoring-results' : fromEntity ? '/market-entities' : '/clues'
  const backParams: Partial<ListParams> | undefined = fromWarning
    ? { tab: (listParams.backTab as ListParams['tab']) ?? 'warnings' }
    : fromTaskBoard
      ? undefined
      : listParams
  const backSource = fromWarning ? '预警处置' : fromTaskBoard ? '业务办理看板' : fromResults ? '风险监测结果' : fromEntity ? '重点主体监测' : '线索工作台'

  const c = view.clue

  const handlePrimaryAction = () => {
    const trigger = view.primaryAction?.trigger
    if (trigger === 'verification') setProgressOpen(true)
    else if (trigger === 'recognition') setRecognitionOpen(true)
    else if (trigger === 'disposal') setDisposalOpen(true)
    else if (trigger === 'archive') setWorkspace('records')
  }

  const addTimeline = (event: string) => {
    setTimeline(prev => [...prev, { time: '8月2日 演示操作', event }])
  }

  const switchWorkspace = (key: string) => {
    setWorkspace(key as WorkspaceKey)
    setUserSelectedWs(true)
    router.replace(`/clues/${clueId}${updateParam(searchParams, 'ws', key)}`, { scroll: false })
  }

  const statusItems: DetailStatusItem[] = [
    { label: '涉及主体', value: c.entityName },
    { label: '风险场景', value: c.scenarioName },
    { label: '监测等级或场景阶段', value: c.monitoringLevel, tone: c.monitoringLevel === '严重' ? 'red' : undefined },
    { label: '办理阶段', value: c.stage, tone: stageTone[c.stage] ?? 'gray' },
    { label: '负责人', value: c.assignee },
    { label: '办理期限', value: `${c.deadline}${c.deadlineStatus !== '正常' ? `（${c.deadlineStatus}）` : ''}`, tone: c.deadlineStatus === '已超期' ? 'red' : c.deadlineStatus === '临期' ? 'yellow' : undefined },
  ]

  const primaryTone = view.primaryAction?.trigger === 'disposal' ? 'purple' : view.primaryAction?.trigger === 'recognition' ? 'orange' : view.primaryAction?.trigger === 'archive' ? 'gray' : 'blue'

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <ContextBackLink href={backHref} source={backSource} backParams={backParams} />
        <span className="text-xs text-gray-400">
          来源：{backSource}
          {listParams.monitoringLevel ? `／${listParams.monitoringLevel}` : listParams.clueStage ? `／${listParams.clueStage}` : ''}
        </span>
      </div>

      {/* 来源数据更新提示（独立于办理状态） */}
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

      {/* 第一屏：线索身份 + 两类状态 + 当前结论 + 唯一主要操作 */}
      <div className="bg-white rounded-lg border p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-gray-900">{c.factSummary.split('。')[0]}。</h1>
            <p className="text-xs text-gray-500 mt-1">
              {c.id}｜来源：{c.source}｜形成时间 {c.formationTime.slice(0, 16).replace('T', ' ')}
            </p>
          </div>
          {view.primaryAction && (
            <div className="shrink-0">
              <PrimaryNextAction label={view.primaryAction.label} onClick={handlePrimaryAction} tone={primaryTone} />
            </div>
          )}
        </div>

        <DetailStatusSummary items={statusItems} className="mt-4 grid-cols-2 md:grid-cols-6" />

        <div className="mt-4 bg-gray-50 border rounded p-3">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-gray-500">当前结论</p>
              <p className="text-sm text-gray-800 mt-0.5">{view.conclusion}</p>
              {view.hint && <p className="text-xs text-orange-700 mt-1">{view.hint}</p>}
            </div>
          </div>
        </div>

        <p className="text-xs text-gray-400 mt-3">
          监测等级或场景阶段与办理阶段相互独立；两者均不等于异常行为认定。认定结果只能在线索办理过程中形成。
        </p>
      </div>

      {/* 当前待办 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">当前待办</CardTitle>
            {view.primaryAction && (
              <button onClick={handlePrimaryAction} className="text-xs text-blue-600 border border-blue-600 rounded px-2 py-1 hover:bg-blue-50">
                {view.primaryAction.label}
              </button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-gray-700 space-y-1.5">
            <p><span className="text-gray-500">当前阶段：</span><span className="font-medium">{c.stage}</span></p>
            <ul className="list-disc list-inside space-y-0.5">
              {view.todo.map((t, i) => <li key={i}>{t}</li>)}
            </ul>
            {view.nextStageNote && <p className="text-xs text-gray-500">完成后：{view.nextStageNote}</p>}
          </div>
        </CardContent>
      </Card>

      {/* 办理阶段导航 */}
      <Card>
        <CardContent className="py-3">
          <div className="flex items-center justify-between text-xs flex-wrap gap-2">
            {view.phases.map((p, i) => (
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
                {i < view.phases.length - 1 && <span className="text-gray-300">→</span>}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 工作区页签（当前阶段工作区默认打开） */}
      <div className="flex items-center justify-between">
        <DetailTabs tabs={WORKSPACES} active={activeWorkspace} onChange={switchWorkspace} className="flex-1" />
        {activeWorkspace !== defaultWorkspace && (
          <button onClick={() => { setUserSelectedWs(false); setWorkspace(defaultWorkspace) }} className="ml-3 text-xs text-blue-600 hover:underline shrink-0">
            返回当前阶段（{workspaceLabel(defaultWorkspace)}）
          </button>
        )}
      </div>

      {activeWorkspace === 'overview' && <OverviewWorkspace current={c} />}
      {activeWorkspace === 'verification' && <VerificationWorkspace view={view} current={c} onOpenProgress={() => setProgressOpen(true)} />}
      {activeWorkspace === 'recognition' && <RecognitionWorkspace view={view} current={c} onOpenRecognition={() => setRecognitionOpen(true)} />}
      {activeWorkspace === 'disposal' && <DisposalWorkspace view={view} current={c} onOpenDisposal={() => setDisposalOpen(true)} />}
      {activeWorkspace === 'evidence' && <EvidenceWorkspace current={c} />}
      {activeWorkspace === 'records' && <RecordsWorkspace timeline={timeline} />}
      {activeWorkspace === 'related' && <RelatedWorkspace current={c} />}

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
        <DemoModal title="登记认定意见" onClose={() => setRecognitionOpen(false)}>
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
              setRecognitionRecord({ result: result as AbnormalBehaviorClue['recognitionResult'], basis, personnel: c.assignee, date: '2026-08-02（演示）' })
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
        <DemoModal title={c.stage === '处置中' ? '更新处置进展' : '登记处置措施'} onClose={() => setDisposalOpen(false)}>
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
              addTimeline(c.stage === '处置中' ? '更新处置执行情况' : '制定分类处置措施')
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
            <p className="text-xs text-gray-400">正式分类处置必须以“认定为异常行为”为前提；临时系统保护措施与正式分类处置分开。</p>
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

function workspaceLabel(key: ClueWorkspaceKey): string {
  return WORKSPACES.find(w => w.key === key)?.label ?? key
}

type ClueWorkspaceKey = WorkspaceKey

// ============================================================
// 线索概览
// ============================================================
function OverviewWorkspace({ current }: { current: AbnormalBehaviorClue }) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">核心事实</CardTitle></CardHeader>
        <CardContent>
          {(current.facts ?? []).length === 0 ? (
            <p className="text-sm text-gray-500">当前线索暂无已确认的核心事实。</p>
          ) : (
            <ul className="space-y-2">
              {(current.facts ?? []).map(f => (
                <li key={f.item} className="flex items-start gap-2 text-sm">
                  <span className="text-gray-500 shrink-0">· {f.item}：</span>
                  <span className="text-gray-800">{f.detail}</span>
                  <Badge className={`ml-auto text-[10px] shrink-0 ${f.status === '已确认' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>{f.status}</Badge>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-gray-400 mt-2">这些是事实摘要，不是认定结论。</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">线索来源</CardTitle></CardHeader>
        <CardContent className="text-sm text-gray-600 space-y-1">
          <p>来源：{current.source}</p>
          {current.sourceMaterialRef && <p>来源材料：{current.sourceMaterialRef}</p>}
          {current.regulatoryTransferInfo && <p>监管转办信息：{current.regulatoryTransferInfo}</p>}
          {current.primaryResultId && (
            <Link href={`/monitoring-results/${current.primaryResultId}`} className="text-blue-600 hover:underline inline-flex items-center gap-1">
              主监测结果：{current.primaryResultId} <ExternalLink className="h-3 w-3" />
            </Link>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// 事实核实工作区
// ============================================================
function VerificationWorkspace({ view, current, onOpenProgress }: { view: ReturnType<typeof getClueDetailView>; current: AbnormalBehaviorClue; onOpenProgress: () => void }) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">事实核实</CardTitle>
            {(current.stage === '待核实' || current.stage === '核实中') && (
              <button onClick={onOpenProgress} className="text-xs text-blue-600 border border-blue-600 rounded px-2 py-1 hover:bg-blue-50">
                {current.stage === '待核实' ? '开始核实' : '更新核实进展'}
              </button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {(current.verificationTasks ?? []).length === 0 ? (
            <p className="text-sm text-gray-500">暂无待核实问题。</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-gray-500">
                  <th className="pb-2">核实问题</th><th className="pb-2">负责人</th><th className="pb-2">当前状态</th><th className="pb-2">结论摘要</th><th className="pb-2">证据引用</th><th className="pb-2">下一步</th>
                </tr>
              </thead>
              <tbody>
                {(current.verificationTasks ?? []).map((t, i) => (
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
          )}
          {current.entityStatement && (
            <div className="mt-3 bg-gray-50 rounded p-3">
              <p className="text-xs font-medium text-gray-600">主体说明</p>
              <p className="text-sm text-gray-600 mt-1">{current.entityStatement}</p>
              <p className="text-xs text-gray-400 mt-1">主体说明是证据之一，不直接等于核实结论；核实阶段记录事实，不提前写认定结论。</p>
            </div>
          )}
          {view.nextStageNote && <p className="text-xs text-gray-500 mt-2">完成后：{view.nextStageNote}</p>}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// 异常行为认定工作区
// ============================================================
function RecognitionWorkspace({ view, current, onOpenRecognition }: { view: ReturnType<typeof getClueDetailView>; current: AbnormalBehaviorClue; onOpenRecognition: () => void }) {
  const recognized = view.recognized
  const notRecognized = view.notRecognized
  const undecided = view.undecided
  return (
    <div className="space-y-4">
      <Card id="clue-section-recognition">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">异常行为认定</CardTitle>
            {!recognized && !notRecognized && current.stage !== '已办结' && (
              <button
                onClick={onOpenRecognition}
                disabled={!view.canRecognize && current.stage !== '待认定'}
                className="text-xs bg-orange-600 text-white rounded px-2 py-1 hover:bg-orange-700 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                登记认定意见
              </button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {recognized || notRecognized || undecided || current.recognition ? (
            <div className="space-y-2 text-sm text-gray-600">
              <div>
                <span>认定结果：</span>
                <Badge className={`ml-1 text-[10px] ${recognized ? 'bg-red-100 text-red-800' : notRecognized ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                  {view.recognitionResult}
                </Badge>
              </div>
              {current.recognition && (
                <p className="text-xs text-gray-500">
                  依据：{current.recognition.basis}｜人员：{current.recognition.personnel}｜日期：{current.recognition.date}
                </p>
              )}
              {undecided && (
                <p className="text-xs text-yellow-700">
                  当前关键事实或证据不足，暂无法形成认定结论。需补充材料、明确负责人与复查时间，不得直接作为永久关闭理由。
                </p>
              )}
              <p className="text-xs text-gray-400">
                提示：监测等级或场景阶段（{current.monitoringLevel}）与认定结果相互独立，两者不得相互覆盖。系统不根据预警等级自动填写认定结果。
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-gray-500">
                {current.stage === '待认定'
                  ? '主要事实核实已完成，等待根据事实、规则依据和合理情形登记认定意见。'
                  : '当前尚未进入认定。完成全部关键事实核实后可提交形成认定意见。'}
              </p>
              <div className="flex gap-6 text-sm">
                <span>已确认关键事实：<span className="font-medium">{view.readiness.confirmed}项</span></span>
                <span>待核实关键事实：<span className="font-medium text-yellow-700">{view.readiness.pending}项</span></span>
                <span>主体说明：<span className="font-medium">{view.readiness.statementReceived ? '已收到' : '未收到'}</span></span>
              </div>
              {!view.canRecognize && current.stage !== '待认定' && (
                <p className="text-xs text-gray-400">关键核实问题尚未全部完成，登记认定结果暂不可用。</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// 预警与分类处置工作区
// ============================================================
function DisposalWorkspace({ view, current, onOpenDisposal }: { view: ReturnType<typeof getClueDetailView>; current: AbnormalBehaviorClue; onOpenDisposal: () => void }) {
  const recognized = view.recognized
  const notRecognized = view.notRecognized
  const undecided = view.undecided
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">预警信息</CardTitle></CardHeader>
        <CardContent className="text-sm text-gray-600 space-y-1">
          <div className="flex items-center gap-2">
            <span>监测等级或场景阶段：</span>
            <Badge className={`text-[10px] ${current.monitoringLevel === '严重' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-600'}`}>{current.monitoringLevel}</Badge>
          </div>
          <p className="text-xs text-gray-400">监测等级用于确定办理和关注优先级，不等于异常行为认定结果。</p>
        </CardContent>
      </Card>

      <Card id="clue-section-disposal">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">正式分类处置</CardTitle>
            {view.canDispose && (
              <button onClick={onOpenDisposal} className="text-xs bg-purple-600 text-white rounded px-2 py-1 hover:bg-purple-700">
                {current.stage === '处置中' ? '更新处置进展' : '登记处置措施'}
              </button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {notRecognized ? (
            <p className="text-sm text-gray-500">经核实本线索未认定为异常行为，不进入正式分类处置，直接办结归档。</p>
          ) : undecided ? (
            <p className="text-sm text-yellow-700">暂无法认定，返回补充核实或持续观察，不进入正式分类处置。</p>
          ) : recognized ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-purple-600" />
                <span className="text-sm text-gray-600">已认定为异常行为，进入分类处置。</span>
                {view.canDispose && (
                  <button onClick={onOpenDisposal} className="ml-auto text-xs bg-purple-600 text-white rounded px-2 py-1 hover:bg-purple-700">
                    {current.stage === '处置中' ? '更新处置进展' : '登记处置措施'}
                  </button>
                )}
              </div>
              {(current.disposal?.measures.length ?? 0) > 0 && (
                <div className="bg-purple-50 border border-purple-200 rounded p-3">
                  <p className="text-xs font-medium text-purple-800">已记录处置措施（仅原型演示）</p>
                  <ul className="list-disc list-inside text-sm text-purple-800 mt-1 space-y-0.5">
                    {current.disposal!.measures.map((m, i) => <li key={i}>{m}</li>)}
                  </ul>
                  <p className="text-xs text-purple-700 mt-1">执行状态：{current.disposal!.status || '待执行'}</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-500">尚未形成异常行为认定结果，暂不进入正式分类处置。正式处置必须以“认定为异常行为”为前提。</p>
          )}
        </CardContent>
      </Card>

      {/* 临时系统保护措施（与正式处置分开） */}
      {current.tempProtection && (
        <Card className="border-orange-200">
          <CardHeader><CardTitle className="text-base text-orange-800">临时系统保护措施</CardTitle></CardHeader>
          <CardContent>
            <p className="text-xs text-orange-700">原因：{current.tempProtection.reason}｜开始时间：{current.tempProtection.startTime}</p>
            <ul className="list-disc list-inside text-xs text-orange-700 mt-1 space-y-0.5">
              {current.tempProtection.measures.map((m, i) => <li key={i}>{m}</li>)}
            </ul>
            <p className="text-xs text-orange-600 mt-1">{current.tempProtection.note}</p>
            <p className="text-xs text-gray-400 mt-1">临时系统保护措施不等于异常行为认定，也不等于正式分类处置。</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ============================================================
// 证据资料工作区
// ============================================================
function EvidenceWorkspace({ current }: { current: AbnormalBehaviorClue }) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">事实与证据对应</CardTitle></CardHeader>
        <CardContent>
          {(current.facts ?? []).length === 0 ? (
            <p className="text-sm text-gray-500">当前暂无证据资料。</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-gray-500">
                  <th className="pb-2">事实项目</th><th className="pb-2">当前情况</th><th className="pb-2">证据来源</th><th className="pb-2">状态</th>
                </tr>
              </thead>
              <tbody>
                {(current.facts ?? []).map(f => (
                  <tr key={f.item} className="border-b">
                    <td className="py-2">{f.item}</td>
                    <td className="py-2 text-gray-600">{f.detail}</td>
                    <td className="py-2 text-gray-500">{f.evidence}</td>
                    <td className="py-2"><Badge className={`text-[10px] ${f.status === '已确认' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>{f.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="flex gap-3 mt-3">
            <Link href={`/monitoring-data?resultId=${current.primaryResultId || ''}&entityId=${current.entityId}`} className="text-xs text-blue-600 hover:underline flex items-center gap-1">
              查看监测数据（原始记录） <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// 办理记录工作区
// ============================================================
function RecordsWorkspace({ timeline }: { timeline: TimelineItem[] }) {
  return (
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
  )
}

// ============================================================
// 关联信息工作区
// ============================================================
function RelatedWorkspace({ current }: { current: AbnormalBehaviorClue }) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">主监测结果与关联结果</CardTitle></CardHeader>
        <CardContent className="text-sm text-gray-600 space-y-2">
          {current.primaryResultId ? (
            <Link href={`/monitoring-results/${current.primaryResultId}`} className="text-blue-600 hover:underline inline-flex items-center gap-1">
              主监测结果：{current.primaryResultId} <ExternalLink className="h-3 w-3" />
            </Link>
          ) : (
            <p className="text-sm text-gray-500">该线索未关联主监测结果（来源：{current.source}）。</p>
          )}
          {(current.associatedResultIds ?? []).filter(id => id !== current.primaryResultId).length > 0 && (
            <div>
              <p className="text-xs text-gray-500 mt-1">关联监测结果（作为关联证据，不重复生成主承办线索）：</p>
              <div className="flex flex-wrap gap-2 mt-1">
                {(current.associatedResultIds ?? []).filter(id => id !== current.primaryResultId).map(id => (
                  <Link key={id} href={`/monitoring-results/${id}`} className="text-xs text-blue-600 hover:underline">{id}</Link>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">关联线索</CardTitle></CardHeader>
        <CardContent>
          {(current.relatedClueIds ?? []).length === 0 ? (
            <p className="text-sm text-gray-500">暂无关联线索。</p>
          ) : (
            <div className="space-y-1 text-sm text-gray-600">
              {(current.relatedClueIds ?? []).map(id => (
                <Link key={id} href={`/clues/${id}`} className="text-blue-600 hover:underline block">{id}</Link>
              ))}
            </div>
          )}
          <p className="text-xs text-gray-400 mt-2">关联线索只作为参考，不自动决定当前线索的认定。</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">主体与场景</CardTitle></CardHeader>
        <CardContent className="text-sm text-gray-600 space-y-1">
          <p>涉及主体：<Link href={`/market-entities/${current.entityId}?from=clues&tab=clues`} className="text-blue-600 hover:underline">{current.entityName}</Link></p>
          <p>风险场景：<Link href={`/scenarios/${current.scenarioId}?from=clues`} className="text-blue-600 hover:underline">{current.scenarioName}</Link></p>
        </CardContent>
      </Card>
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
