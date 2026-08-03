'use client'

import { useMemo, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowRight, ExternalLink, ShieldCheck, FileText, AlertTriangle } from 'lucide-react'
import { ContextBackLink } from '@/components/common/ContextBackLink'
import { DetailStatusSummary, type DetailStatusItem } from '@/components/common/detail/DetailStatusSummary'
import { PrimaryNextAction } from '@/components/common/detail/PrimaryNextAction'
import { DetailTabs } from '@/components/common/detail/DetailTabs'
import { parseListParams, updateParam, buildListQuery } from '@/lib/search-params'
import { getScenarioDetailView } from '@/mocks'
import type { DetailTabItem } from '@/components/common/detail/DetailTabs'

const WORKSPACES: DetailTabItem[] = [
  { key: 'monitor', label: '监测说明' },
  { key: 'rules', label: '规则与口径' },
  { key: 'results', label: '近期结果' },
  { key: 'data', label: '数据与运行' },
  { key: 'materials', label: '相关资料' },
]

type WorkspaceKey = (typeof WORKSPACES)[number]['key']

const ruleStatusTone: Record<string, DetailStatusItem['tone']> = {
  已生效: 'green',
  待核准: 'yellow',
  未启用: 'gray',
}
const runStatusTone: Record<string, DetailStatusItem['tone']> = {
  正常: 'green',
  部分受影响: 'yellow',
  暂不可监测: 'red',
}

export function ScenarioDetailView() {
  const { scenarioId } = useParams<{ scenarioId: string }>()
  const searchParams = useSearchParams()
  const router = useRouter()
  const listParams = useMemo(() => parseListParams(searchParams), [searchParams])

  const view = getScenarioDetailView(scenarioId)
  const [workspace, setWorkspace] = useState<WorkspaceKey>(
    WORKSPACES.some(w => w.key === listParams.ws) ? (listParams.ws as WorkspaceKey) : 'monitor',
  )

  // 返回上下文：从不同来源进入时返回对应页面并保留来源筛选
  const backHref = listParams.from === 'dashboard' ? '/dashboard' : listParams.from === 'data-operations' ? '/data-operations' : '/scenarios'
  const backSource = listParams.from === 'dashboard' ? '风险监测驾驶舱' : listParams.from === 'data-operations' ? '数据运行监测' : '风险场景目录'

  if (!view) {
    return (
      <div className="space-y-5">
        <ContextBackLink href={backHref} source={backSource} backParams={listParams} />
        <div className="mt-6 bg-white rounded-lg border p-8 text-center text-sm text-gray-500">
          未找到该风险监测场景（{scenarioId}）。
        </div>
      </div>
    )
  }

  const s = view.scenario
  const switchWorkspace = (key: string) => {
    setWorkspace(key as WorkspaceKey)
    router.replace(`/scenarios/${scenarioId}${updateParam(searchParams, 'ws', key)}`, { scroll: false })
  }

  const statusItems: DetailStatusItem[] = [
    { label: '风险域', value: s.riskDomain },
    { label: '规则状态', value: view.ruleStatus, tone: ruleStatusTone[view.ruleStatus] ?? 'gray' },
    { label: '运行状态', value: view.runStatus, tone: runStatusTone[view.runStatus] ?? 'gray' },
    { label: '当前规则版本', value: view.recent.ruleVersion },
    { label: '最近运行', value: view.recent.lastRunTime },
    { label: '数据更新至', value: s.dataUpdateTime.slice(5, 16).replace('T', ' ') },
  ]

  const isFormal = view.ruleStatus === '已生效'
  const isTrialOnly = view.ruleStatus === '待核准'

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <ContextBackLink href={backHref} source={backSource} backParams={listParams} />
        <span className="text-xs text-gray-400">
          来源：{backSource}
          {listParams.ruleStatus ? `／${listParams.ruleStatus}场景` : listParams.operationStatus ? `／${listParams.operationStatus}场景` : ''}
        </span>
      </div>

      {/* 第一屏：场景身份 + 两类状态 + 一句话结论 + 唯一主要操作 */}
      <div className="bg-white rounded-lg border p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-gray-900">{s.name}</h1>
            <p className="text-xs text-gray-500 mt-1">{s.id}｜{s.riskDomain}</p>
            <p className="text-sm text-gray-600 mt-2">{s.description}</p>
          </div>
          <div className="shrink-0">
            <PrimaryNextAction label={view.primaryAction.label} href={view.primaryAction.href} tone={view.runStatus === '暂不可监测' ? 'red' : isTrialOnly ? 'purple' : 'blue'} />
          </div>
        </div>

        <DetailStatusSummary items={statusItems} className="mt-4 grid-cols-2 md:grid-cols-6" />

        <div className="mt-4 bg-gray-50 border rounded p-3">
          <div className="flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-gray-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-medium text-gray-500">当前结论</p>
              <p className="text-sm text-gray-800 mt-0.5">{view.conclusion}</p>
              {view.hint && (
                <p className="text-xs text-orange-700 mt-1">{view.hint}</p>
              )}
            </div>
          </div>
        </div>

        {/* 两类状态独立说明 */}
        <p className="text-xs text-gray-400 mt-3">
          规则状态说明判断依据是否正式生效；运行状态说明当前数据和计算是否足以完成监测。两者相互独立，不得合并为一个“场景状态”。
        </p>
      </div>

      {/* 近期监测情况 */}
      <Card>
        <CardHeader><CardTitle className="text-base">近期监测情况</CardTitle></CardHeader>
        <CardContent>
          {view.runStatus === '暂不可监测' ? (
            <div className="text-sm text-gray-600">
              <p>
                本期运行状态：暂不可监测
                <span className="text-xs text-gray-400 ml-2">（{view.recent.dataImpact ?? '关键数据不足'}）</span>
              </p>
              <p className="mt-1">本期正式结果：尚未形成（不显示“正式结果0条”）。</p>
              {view.activeIssues.length > 0 && (
                <Link href={`/data-operations?scenarioId=${s.id}`} className="text-xs text-red-600 hover:underline inline-flex items-center gap-1 mt-2">
                  查看数据问题 <ArrowRight className="h-3 w-3" />
                </Link>
              )}
            </div>
          ) : isTrialOnly ? (
            <div>
              <div className="flex gap-6 text-sm mb-2">
                <div>试算结果 <span className="font-bold">{view.recent.trialCount}条</span></div>
                <div>试算命中 <span className="font-bold text-purple-700">{view.recent.trialHitCount}条</span></div>
                <div>最近试算 <span className="font-bold">{view.recent.lastRunTime}</span></div>
              </div>
              <p className="text-xs text-purple-700 mb-2">以下结果仅用于业务评审，不生成正式异常行为线索。</p>
              <div className="flex gap-3">
                <Link href={`/monitoring-results?resultType=trial&scenarioId=${s.id}`} className="text-xs text-purple-600 hover:underline inline-flex items-center gap-1">
                  查看试算结果 <ArrowRight className="h-3 w-3" />
                </Link>
                <Link href={view.ruleLinks.candidateRulesHref} className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">
                  查看待核准口径 <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ) : view.ruleStatus === '未启用' ? (
            <div className="text-sm text-gray-600">
              当前场景尚未启用，暂不参与正式监测或试算。相关业务口径和数据条件确认后可启用。
            </div>
          ) : (
            <div>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm mb-3">
                <div>最近一次运行 <span className="font-bold">{view.recent.lastRunTime}</span></div>
                <div>正式结果 <span className="font-bold">{view.recent.formalCount}条</span></div>
                <div>达到线索条件 <span className="font-bold text-orange-700">{view.recent.clueConditionCount}条</span></div>
                {view.recent.dataImpact && <div className="text-yellow-700 inline-flex items-center gap-1"><AlertTriangle className="h-3 w-3" />{view.recent.dataImpact}</div>}
              </div>
              <div className="flex gap-3 flex-wrap">
                <Link href={`/monitoring-results?resultType=formal&scenarioId=${s.id}`} className="text-xs text-blue-600 hover:underline">查看监测结果</Link>
                <Link href={`/clues${buildListQuery({ scenarioId: s.id, tab: 'active' })}`} className="text-xs text-orange-600 hover:underline">查看在办线索</Link>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 工作区页签 */}
      <DetailTabs tabs={WORKSPACES} active={workspace} onChange={switchWorkspace} />

      {workspace === 'monitor' && <MonitorWorkspace view={view} />}
      {workspace === 'rules' && <RulesWorkspace view={view} isFormal={isFormal} />}
      {workspace === 'results' && <ResultsWorkspace view={view} />}
      {workspace === 'data' && <DataWorkspace view={view} />}
      {workspace === 'materials' && <MaterialsWorkspace view={view} />}
    </div>
  )
}

// ============================================================
// 监测说明
// ============================================================
function MonitorWorkspace({ view }: { view: NonNullable<ReturnType<typeof getScenarioDetailView>> }) {
  const s = view.scenario
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">这个场景监测什么</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm text-gray-700">
          <p><span className="text-gray-500">监测对象：</span>{s.monitorTarget}</p>
          <p><span className="text-gray-500">监测范围：</span>{s.applicableScope}</p>
          <p><span className="text-gray-500">系统输出：</span>{view.ruleStatus === '已生效' ? '形成正式监测结果；满足正式条件时，可以生成异常行为线索进入事实核实。' : view.ruleStatus === '待核准' ? '仅形成试算结果，不生成正式异常行为线索。' : '当前未启用，暂不形成监测结果。'}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">系统如何监测</CardTitle></CardHeader>
        <CardContent>
          <ol className="space-y-2">
            {view.detail.logicSteps.map((step, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-gray-700">
                <span className="w-5 h-5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs flex items-center justify-center shrink-0">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">主要监测内容</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {view.detail.dataRequirements.map((d, i) => (
              <span key={i} className="bg-gray-50 border rounded px-2 py-1 text-xs text-gray-700">{d}</span>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">什么情况下形成异常行为线索</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-gray-700">
            正式规则条件满足 ＋ 关键数据完整 ＋ 不存在规则明确排除情形 → 形成“达到线索生成条件”的正式监测结果 → 生成或关联异常行为线索。
          </p>
          {view.ruleStatus === '待核准' ? (
            <p className="text-xs text-purple-700">待核准口径只能形成试算结果，不适用正式线索生成条件。</p>
          ) : (
            <>
              <p className="text-xs text-gray-500">达到线索生成条件只表示需要进入事实核实，不等于已经认定异常行为。</p>
              <p className="text-xs text-gray-500">关注结果不自动生成正式线索；留存结果保留作为历史追溯。</p>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">需要在后续核实中关注什么</CardTitle></CardHeader>
        <CardContent>
          <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
            {view.detail.reasonableScenarios.map((r, i) => <li key={i}>{r}</li>)}
          </ul>
          <p className="text-xs text-gray-400 mt-2">这些情形需要在线索事实核实阶段结合材料判断，系统不自动排除，也不自动认定。</p>
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// 规则与口径
// ============================================================
function RulesWorkspace({ view, isFormal }: { view: NonNullable<ReturnType<typeof getScenarioDetailView>>; isFormal: boolean }) {
  return (
    <div className="space-y-4">
      {view.formalRules.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">正式规则与阈值</CardTitle>
              <Link href={view.ruleLinks.formalRulesHref} className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">
                规则阈值与行为基线 <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {view.formalRules.map(r => (
              <div key={r.id} className="border rounded p-3">
                <div className="flex items-center gap-2 text-sm font-medium flex-wrap">
                  <span>{r.name}</span>
                  <Badge className="text-[10px] bg-green-100 text-green-800">{r.status}</Badge>
                  <span className="text-xs text-gray-400 ml-auto">{r.id}｜v{r.version}</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">生效时间：{r.effectiveDate}｜用途：{r.purpose}</p>
                <p className="text-xs text-gray-500 mt-0.5">来源：{r.sourceBasis}</p>
                <div className="mt-2">
                  <p className="text-[10px] text-gray-400">阈值与判断条件</p>
                  <ul className="list-disc list-inside text-xs text-gray-600 space-y-0.5">
                    {r.conditions.map((c, i) => (
                      <li key={i}><span className="text-gray-500">{c.item}：</span>{c.requirement}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
            <p className="text-xs text-gray-400">监管阈值是正式规则中的动作边界；正式结果必须绑定形成时使用的规则版本。</p>
          </CardContent>
        </Card>
      )}

      {view.candidateRules.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">待核准口径（试算）</CardTitle>
              <Link href={view.ruleLinks.candidateRulesHref} className="text-xs text-purple-600 hover:underline inline-flex items-center gap-1">
                查看待核准口径 <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {view.candidateRules.map(r => (
              <div key={r.id} className="border border-yellow-200 rounded p-3 bg-yellow-50/40">
                <div className="flex items-center gap-2 text-sm font-medium flex-wrap">
                  <span>{r.name}</span>
                  <Badge className="text-[10px] bg-yellow-100 text-yellow-800">待核准</Badge>
                  <span className="text-xs text-gray-400 ml-auto">{r.id}｜试算版本 {r.trialVersion}</span>
                </div>
                <p className="text-xs text-yellow-700 mt-1">{r.pendingIssues}</p>
                {r.candidateThreshold && <p className="text-xs text-yellow-700 mt-0.5">候选阈值：{r.candidateThreshold}</p>}
              </div>
            ))}
            <p className="text-xs text-yellow-700">当前口径尚未正式生效，只能形成试算结果，不生成正式异常行为线索。</p>
          </CardContent>
        </Card>
      )}

      {view.comparisonRefs.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">行为基线（比较参考）</CardTitle>
              <Link href={view.ruleLinks.comparisonRefsHref} className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">
                行为基线 <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2 text-sm text-gray-600">
              {view.comparisonRefs.map(r => (
                <span key={r.id} className="bg-gray-50 border rounded px-2 py-1 text-xs">
                  {r.name}
                  <Badge className={`ml-1 text-[10px] ${r.status === '可用' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-700'}`}>{r.status}</Badge>
                </span>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-2">行为基线只用于解释和排序，不决定正式规则是否命中，不替代正式阈值。</p>
          </CardContent>
        </Card>
      )}

      {!isFormal && view.formalRules.length === 0 && view.candidateRules.length === 0 && view.comparisonRefs.length === 0 && (
        <p className="text-sm text-gray-500">当前场景暂无可展示的规则、口径或基线资料。</p>
      )}
    </div>
  )
}

// ============================================================
// 近期结果（正式与试算分组）
// ============================================================
function ResultsWorkspace({ view }: { view: NonNullable<ReturnType<typeof getScenarioDetailView>> }) {
  return (
    <div className="space-y-4">
      {view.ruleStatus === '已生效' && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">正式监测结果</CardTitle>
              <Link href={`/monitoring-results?resultType=formal&scenarioId=${view.scenario.id}`} className="text-xs text-blue-600 hover:underline">查看全部正式结果 →</Link>
            </div>
          </CardHeader>
          <CardContent>
            {view.recentFormalResults.length === 0 ? (
              <p className="text-sm text-gray-500">
                {view.runStatus === '暂不可监测' ? '本期正式结果尚未形成（受关键数据不足影响，不显示“正式结果0条”）。' : '近7天未形成需要展示的正式监测结果。'}
              </p>
            ) : (
              <div className="space-y-2">
                {view.recentFormalResults.map(r => (
                  <div key={r.id} className="flex items-center justify-between gap-3 border rounded p-2.5">
                    <div className="min-w-0">
                      <p className="text-sm text-gray-800 truncate">{r.factSummary}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{r.id}｜{r.formationTime.slice(5, 16).replace('T', ' ')}｜{r.monitorObject}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge className={`text-[10px] ${r.judgement === '达到线索生成条件' ? 'bg-orange-100 text-orange-800' : r.judgement === '关注结果' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-600'}`}>{r.judgement}</Badge>
                      <Link href={`/monitoring-results/${r.id}`} className="text-xs text-blue-600 hover:underline whitespace-nowrap">查看结果详情 →</Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {view.recentTrialResults.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">试算结果</CardTitle>
              <Link href={`/monitoring-results?resultType=trial&scenarioId=${view.scenario.id}`} className="text-xs text-purple-600 hover:underline">查看全部试算结果 →</Link>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-purple-700 mb-2">以下结果仅用于业务评审，不生成正式异常行为线索。</p>
            <div className="space-y-2">
              {view.recentTrialResults.map(r => (
                <div key={r.id} className="flex items-center justify-between gap-3 border border-purple-100 rounded p-2.5 bg-purple-50/30">
                  <div className="min-w-0">
                    <p className="text-sm text-gray-800 truncate">{r.factSummary}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{r.id}｜{r.formationTime.slice(5, 16).replace('T', ' ')}｜{r.monitorObject}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge className="text-[10px] bg-purple-100 text-purple-800">{r.judgement}</Badge>
                    <Link href={`/monitoring-results/${r.id}`} className="text-xs text-purple-600 hover:underline whitespace-nowrap">查看试算详情 →</Link>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ============================================================
// 数据与运行
// ============================================================
function DataWorkspace({ view }: { view: NonNullable<ReturnType<typeof getScenarioDetailView>> }) {
  const s = view.scenario
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">场景依赖哪些数据</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2 text-sm">
            {view.detail.dataRequirements.map((d, i) => (
              <span key={i} className="bg-gray-50 border rounded px-2 py-1 text-xs">{d}</span>
            ))}
          </div>
          <div className="mt-4 text-sm text-gray-600 space-y-1">
            <p><span className="text-gray-500">关键数据：</span>{view.dataStatus.keyData}</p>
            <p><span className="text-gray-500">辅助数据：</span>{view.dataStatus.auxData}</p>
            <p><span className="text-gray-500">当前影响：</span>{view.dataStatus.impact}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">运行状态与影响范围</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-gray-500">运行状态：</span>
            <Badge className={`text-[10px] ${s.runStatus === '正常' ? 'bg-green-100 text-green-800' : s.runStatus === '部分受影响' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>{s.runStatus}</Badge>
          </div>
          {s.runStatus === '暂不可监测' && (
            <p className="text-xs text-red-700">暂不可监测不等于未发现异常。当前无法形成可靠的正式监测结果。</p>
          )}
          {s.runStatus === '部分受影响' && (
            <p className="text-xs text-yellow-700">正式规则判断仍可完成，部分比较分析或辅助解释不完整。</p>
          )}
          <div>
            <span className="text-gray-500">最近运行：</span>{s.dataUpdateTime.slice(5, 16).replace('T', ' ')}
          </div>
          {view.activeIssues.length > 0 && (
            <div className="mt-2 bg-red-50 border border-red-200 rounded p-3 text-sm">
              <p className="font-medium text-red-800 inline-flex items-center gap-1"><AlertTriangle className="h-4 w-4" />当前数据问题</p>
              {view.activeIssues.map(d => (
                <div key={d.id} className="mt-1 text-xs text-red-700">
                  {d.summary}（{d.type}）
                  <Link href={`/data-operations?scenarioId=${s.id}&issueId=${d.id}`} className="text-red-600 underline ml-2">查看数据问题</Link>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// 相关资料
// ============================================================
function MaterialsWorkspace({ view }: { view: NonNullable<ReturnType<typeof getScenarioDetailView>> }) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">规则与制度依据</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Link href={view.ruleLinks.formalRulesHref} className="flex items-center gap-3 border rounded p-3 hover:bg-gray-50 transition-colors">
            <ShieldCheck className="h-5 w-5 text-blue-600 shrink-0" />
            <div>
              <p className="text-sm font-medium text-gray-800">规则阈值与行为基线</p>
              <p className="text-xs text-gray-500 mt-0.5">查看本场景的正式规则、阈值、待核准口径与行为基线</p>
            </div>
            <ExternalLink className="h-3 w-3 text-gray-400 ml-auto" />
          </Link>
          <Link href={view.ruleLinks.archiveHref} className="flex items-center gap-3 border rounded p-3 hover:bg-gray-50 transition-colors">
            <FileText className="h-5 w-5 text-gray-600 shrink-0" />
            <div>
              <p className="text-sm font-medium text-gray-800">监管资料与案例档案</p>
              <p className="text-xs text-gray-500 mt-0.5">查看来源制度、业务口径、场景设计档案与相关案例</p>
            </div>
            <ExternalLink className="h-3 w-3 text-gray-400 ml-auto" />
          </Link>
          <p className="text-xs text-gray-400">正式规则与行为基线分别进入规则阈值与行为基线；制度原文、业务口径与案例进入监管资料与案例档案。</p>
        </CardContent>
      </Card>
    </div>
  )
}
