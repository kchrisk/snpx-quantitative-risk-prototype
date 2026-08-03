'use client'

import { useMemo, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowRight, ShieldCheck, FileText, AlertTriangle } from 'lucide-react'
import { ContextBackLink } from '@/components/common/ContextBackLink'
import { DetailStatusSummary, type DetailStatusItem } from '@/components/common/detail/DetailStatusSummary'
import { KeyFactGrid } from '@/components/common/detail/KeyFactGrid'
import { PrimaryNextAction } from '@/components/common/detail/PrimaryNextAction'
import { DetailTabs, type DetailTabItem } from '@/components/common/detail/DetailTabs'
import { parseListParams, updateParam } from '@/lib/search-params'
import { getResultDetailView } from '@/mocks'
import { ResultBehavior } from '@/components/results/ResultBehavior'

const WORKSPACES: DetailTabItem[] = [
  { key: 'explain', label: '结果说明' },
  { key: 'metrics', label: '指标与判断' },
  { key: 'evidence', label: '证据与明细' },
  { key: 'rules', label: '规则与来源' },
  { key: 'clue', label: '关联线索' },
  { key: 'versions', label: '数据更新' },
]

type WorkspaceKey = (typeof WORKSPACES)[number]['key']

const judgementTone: Record<string, DetailStatusItem['tone']> = {
  达到线索生成条件: 'orange',
  关注结果: 'yellow',
  留存结果: 'gray',
  试算命中: 'purple',
  试算未命中: 'purple',
  暂无法形成可靠判断: 'red',
}
const destinationTone: Record<string, DetailStatusItem['tone']> = {
  已生成异常行为线索: 'blue',
  持续关注中: 'yellow',
  待查看: 'gray',
  已查看并留存: 'gray',
  试算无正式去向: 'purple',
  数据修正后已更新: 'blue',
}

export function ResultDetailView() {
  const { resultId } = useParams<{ resultId: string }>()
  const searchParams = useSearchParams()
  const router = useRouter()
  const listParams = useMemo(() => parseListParams(searchParams), [searchParams])

  const view = getResultDetailView(resultId)
  const [workspace, setWorkspace] = useState<WorkspaceKey>(
    WORKSPACES.some(w => w.key === listParams.ws) ? (listParams.ws as WorkspaceKey) : 'explain',
  )
  const [followUpDone, setFollowUpDone] = useState(false)

  // 返回上下文：从不同来源进入时返回对应页面并保留来源筛选
  // 从市场主体详情进入时返回具体主体详情页（主体追溯路径：主体详情→结果详情→返回主体详情）
  const entityBackId = listParams.from === 'market-entities' ? view?.result?.entityId : undefined
  const backHref =
    listParams.from === 'dashboard' ? '/dashboard'
    : listParams.from === 'scenarios' ? '/scenarios'
    : listParams.from === 'market-entities' ? (entityBackId ? `/market-entities/${entityBackId}` : '/market-entities')
    : listParams.from === 'data-operations' ? '/data-operations'
    : '/monitoring-results'
  const backSource =
    listParams.from === 'dashboard' ? '风险监测驾驶舱'
    : listParams.from === 'scenarios' ? '风险场景目录'
    : listParams.from === 'market-entities' ? '重点主体监测'
    : listParams.from === 'data-operations' ? '数据运行监测'
    : '风险监测结果'

  if (!view) {
    return (
      <div className="space-y-5">
        <ContextBackLink href={backHref} source={backSource} backParams={listParams} />
        <div className="mt-6 bg-white rounded-lg border p-8 text-center text-sm text-gray-500">
          未找到该风险监测结果（{resultId}）。
        </div>
      </div>
    )
  }

  const r = view.result
  const switchWorkspace = (key: string) => {
    setWorkspace(key as WorkspaceKey)
    router.replace(`/monitoring-results/${resultId}${updateParam(searchParams, 'ws', key)}`, { scroll: false })
  }

  const statusItems: DetailStatusItem[] = [
    { label: '结果性质', value: view.isTrial ? '试算结果' : '正式结果', tone: view.isTrial ? 'purple' : 'blue' },
    { label: '判断结果', value: view.judgement, tone: judgementTone[view.judgement] ?? 'gray' },
    { label: '当前去向', value: view.destination, tone: destinationTone[view.destination] ?? 'gray' },
    { label: '形成时间', value: r.formationTime.slice(0, 16).replace('T', ' ') },
    { label: '数据状态', value: r.dataStatus, tone: r.dataStatus === '数据完整' ? 'green' : r.dataStatus === '部分数据受影响' ? 'yellow' : 'red' },
    { label: '规则版本', value: view.isTrial ? r.trialMeta?.trialVersion ?? '—' : r.ruleVersion },
  ]

  const primaryTone = view.isTrial ? 'purple' : view.primaryAction.trigger === 'verification' ? (r.judgement === '关注结果' ? 'yellow' : 'gray') : 'orange'

  const backLabel =
    listParams.from === 'dashboard' ? '返回风险监测驾驶舱'
    : listParams.from === 'scenarios' ? '返回风险场景目录'
    : listParams.from === 'market-entities' ? (entityBackId ? '返回市场主体详情' : '返回重点主体监测')
    : listParams.from === 'data-operations' ? '返回数据运行监测'
    : view.isTrial ? '返回试算结果列表' : '返回正式结果列表'

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <ContextBackLink href={backHref} source={backSource} backParams={listParams} label={backLabel} />
        <span className="text-xs text-gray-400">
          来源：{backSource}
          {listParams.resultType ? `／${listParams.resultType === 'trial' ? '试算结果' : '正式结果'}` : ''}
          {listParams.view ? `／${viewLabel(listParams.view)}` : ''}
        </span>
      </div>

      {/* 第一屏：结果身份 + 当前判断 + 当前结论 + 唯一主要操作 */}
      <div className="bg-white rounded-lg border p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-gray-900">{r.factSummary}</h1>
            <p className="text-xs text-gray-500 mt-1">
              {r.id}｜
              <Link href={`/scenarios/${r.scenarioId}`} className="text-blue-600 hover:underline">{r.scenarioName}</Link>
              ｜{r.monitorObject}（{r.monitorObjectType}）
            </p>
          </div>
          <div className="shrink-0">
            {view.primaryAction.href ? (
              <PrimaryNextAction label={view.primaryAction.label} href={view.primaryAction.href} tone={primaryTone} />
            ) : (
              <PrimaryNextAction
                label={followUpDone ? (r.judgement === '关注结果' ? '已纳入持续关注' : '已确认查看并留存') : view.primaryAction.label}
                onClick={() => setFollowUpDone(true)}
                tone={followUpDone ? 'gray' : primaryTone}
              />
            )}
          </div>
        </div>

        <DetailStatusSummary items={statusItems} className="mt-4 grid-cols-2 md:grid-cols-6" />

        <div className="mt-4 bg-gray-50 border rounded p-3">
          <p className="text-xs font-medium text-gray-500">当前结论</p>
          <p className="text-sm text-gray-800 mt-1">{view.conclusion}</p>
          {view.hint && (
            <p className="text-xs mt-1 inline-flex items-center gap-1 font-medium text-purple-700">
              {view.isTrial && <AlertTriangle className="h-3 w-3" />}
              {view.hint}
            </p>
          )}
        </div>

        {!view.isTrial && r.judgement === '达到线索生成条件' && (
          <p className="text-xs text-gray-400 mt-3">
            达到线索生成条件只表示需要进入事实核实，不等于已经认定异常行为。认定只能在线索办理过程中形成。
          </p>
        )}
      </div>

      {/* 核心事实 */}
      <Card>
        <CardHeader><CardTitle className="text-base">关键事实</CardTitle></CardHeader>
        <CardContent>
          <KeyFactGrid facts={view.keyFacts.map(kf => ({ label: kf.label, value: kf.value }))} />
        </CardContent>
      </Card>

      {/* 工作区页签 */}
      <DetailTabs tabs={WORKSPACES} active={workspace} onChange={switchWorkspace} />

      {workspace === 'explain' && <ExplainWorkspace view={view} />}
      {workspace === 'metrics' && <MetricsWorkspace view={view} />}
      {workspace === 'evidence' && <EvidenceWorkspace view={view} />}
      {workspace === 'rules' && <RulesWorkspace view={view} />}
      {workspace === 'clue' && <ClueWorkspace view={view} />}
      {workspace === 'versions' && <VersionsWorkspace view={view} />}
    </div>
  )
}

function viewLabel(viewKey: string): string {
  const map: Record<string, string> = {
    'clue-condition': '达到线索条件',
    'follow-up': '关注结果',
    unread: '待查看',
    continuing: '持续关注',
    'data-update': '数据更新',
    'trial-hit': '试算命中',
  }
  return map[viewKey] ?? viewKey
}

// ============================================================
// 结果说明
// ============================================================
function ExplainWorkspace({ view }: { view: NonNullable<ReturnType<typeof getResultDetailView>> }) {
  const r = view.result
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">结果说明</CardTitle></CardHeader>
        <CardContent className="text-sm text-gray-700 space-y-2">
          <p>
            <span className="text-gray-500">发生了什么：</span>
            {r.factSummary}
          </p>
          <p>
            <span className="text-gray-500">在什么范围：</span>
            {r.scenarioName}场景｜监测对象 {r.monitorObject}｜形成时间 {r.formationTime.slice(0, 16).replace('T', ' ')}
          </p>
          <p>
            <span className="text-gray-500">与什么比较：</span>
            {view.isTrial ? '待核准候选口径' : '当前正式规则与阈值'}
          </p>
          <p>
            <span className="text-gray-500">形成什么结果：</span>
            {view.judgement}（当前去向：{view.destination}）
          </p>
          <p>
            <span className="text-gray-500">当前不能说明什么：</span>
            本页仅展示风险监测发现的事实，不作出异常行为认定结论，也不直接建议正式处置措施。
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">行为过程</CardTitle></CardHeader>
        <CardContent>
          <ResultBehavior result={r} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">后续核实事项</CardTitle></CardHeader>
        <CardContent>
          <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
            {view.verifyItems.map((v, i) => <li key={i}>{v}</li>)}
          </ul>
          <p className="text-xs text-gray-400 mt-2">
            以下事项将在异常行为线索的事实核实阶段由业务人员逐项确认，本页仅说明需要核实的内容，不在结果详情中完成认定。
          </p>
          {view.clue ? (
            <Link href={`/clues/${view.clue.id}`} className="text-xs text-blue-600 hover:underline mt-2 inline-block">在线索详情中查看核实进展 →</Link>
          ) : (
            <p className="text-xs text-gray-400 mt-2">当前未生成异常行为线索；后续如达到线索条件，将在事实核实阶段办理。</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// 指标与判断
// ============================================================
function MetricsWorkspace({ view }: { view: NonNullable<ReturnType<typeof getResultDetailView>> }) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{view.isTrial ? '候选口径试算核对' : '规则条件核对'}</CardTitle>
        </CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-gray-500">
                <th className="pb-2">判断内容</th>
                <th className="pb-2">{view.isTrial ? '候选口径' : '正式规则要求'}</th>
                <th className="pb-2">本次实际情况</th>
                <th className="pb-2">核对结果</th>
              </tr>
            </thead>
            <tbody>
              {view.ruleChecks.map((c, i) => (
                <tr key={i} className="border-b">
                  <td className="py-2">{c.condition}</td>
                  <td className="py-2 text-gray-600">{c.requirement}</td>
                  <td className="py-2">{c.actual}</td>
                  <td className="py-2">
                    <Badge className={`text-[10px] ${c.result === '满足' || c.result === '试算命中' ? c.result === '试算命中' ? 'bg-purple-100 text-purple-800' : 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>{c.result}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-sm mt-3 text-gray-800">{view.ruleCheckSummary}</p>
          <p className="text-xs text-gray-400 mt-1">
            {view.isTrial ? '以下核对依据为待核准候选口径，尚未正式生效，仅用于试算分析。' : '正式规则与行为基线不得混为一列；行为基线只用于解释和排序，不决定正式规则是否命中。'}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// 证据与明细
// ============================================================
function EvidenceWorkspace({ view }: { view: NonNullable<ReturnType<typeof getResultDetailView>> }) {
  const r = view.result
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">证据与原始记录</CardTitle></CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-gray-500">
                <th className="pb-2">证据类别</th><th className="pb-2">数量</th><th className="pb-2">状态</th>
              </tr>
            </thead>
            <tbody>
              {view.evidence.map(e => (
                <tr key={e.name} className="border-b">
                  <td className="py-2">{e.name}</td>
                  <td className="py-2 text-gray-600">{e.count}</td>
                  <td className="py-2">
                    <Badge className={`text-[10px] ${e.status === '完整' || e.status === '已生效' || e.status === '已核对' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>{e.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex gap-3 mt-3 flex-wrap">
            <Link
              href={`/monitoring-data?resultId=${r.id}&entityId=${r.entityId ?? ''}&scenarioId=${r.scenarioId}`}
              className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1"
            >
              <FileText className="h-3 w-3" /> 查看监测数据（原始记录）
            </Link>
            <Link href={view.ruleLinks.baselines.href} className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" /> 查看规则依据
            </Link>
          </div>
          <p className="text-xs text-gray-400 mt-2">不在结果详情直接铺开全部原始数据字段，详细记录进入监测数据查看。</p>
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// 规则与来源
// ============================================================
function RulesWorkspace({ view }: { view: NonNullable<ReturnType<typeof getResultDetailView>> }) {
  const r = view.result
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">本次使用规则</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {view.isTrial ? (
            <>
              {view.ruleLinks.candidate ? (
                <Link href={view.ruleLinks.candidate.href} className="flex items-center gap-3 border border-purple-100 rounded p-3 bg-purple-50/30 hover:bg-purple-50 transition-colors">
                  <ShieldCheck className="h-5 w-5 text-purple-600 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-gray-800">{view.ruleLinks.candidate.label}</p>
                    <p className="text-xs text-gray-500 mt-0.5">候选口径版本 {r.trialMeta?.trialVersion}｜{r.trialMeta?.parameterNote}</p>
                  </div>
                  <ArrowRight className="h-3 w-3 text-gray-400 ml-auto" />
                </Link>
              ) : (
                <p className="text-sm text-gray-500">本试算结果对应的候选口径信息不完整。</p>
              )}
              <p className="text-xs text-purple-700">当前口径尚未正式生效，本结果仅用于数据核实与业务评审。</p>
            </>
          ) : (
            <>
              {view.ruleLinks.formal ? (
                <Link href={view.ruleLinks.formal.href} className="flex items-center gap-3 border rounded p-3 hover:bg-gray-50 transition-colors">
                  <ShieldCheck className="h-5 w-5 text-blue-600 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-gray-800">{view.ruleLinks.formal.label}</p>
                    <p className="text-xs text-gray-500 mt-0.5">定位到形成本结果时实际使用的规则版本</p>
                  </div>
                  <ArrowRight className="h-3 w-3 text-gray-400 ml-auto" />
                </Link>
              ) : (
                <p className="text-sm text-gray-500">无法解析形成本结果的规则版本。</p>
              )}
              <p className="text-xs text-gray-500">本结果使用 {r.ruleVersion} 形成。即使规则后来更新，历史结果仍按形成时的版本解释。</p>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">来源制度与业务口径</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Link href={view.ruleLinks.archives.href} className="flex items-center gap-3 border rounded p-3 hover:bg-gray-50 transition-colors">
            <FileText className="h-5 w-5 text-gray-600 shrink-0" />
            <div>
              <p className="text-sm font-medium text-gray-800">监管资料与案例档案</p>
              <p className="text-xs text-gray-500 mt-0.5">查看来源制度、业务口径、场景设计档案与相关案例</p>
            </div>
            <ArrowRight className="h-3 w-3 text-gray-400 ml-auto" />
          </Link>
          <p className="text-xs text-gray-400">规则、阈值与行为基线进入“规则阈值与行为基线”；制度原文、业务口径与案例进入“监管资料与案例档案”。</p>
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// 关联线索
// ============================================================
function ClueWorkspace({ view }: { view: NonNullable<ReturnType<typeof getResultDetailView>> }) {
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">关联异常行为线索</CardTitle></CardHeader>
      <CardContent>
        {view.clue ? (
          <div className="space-y-2">
            <div className="border rounded p-3">
              <div className="flex items-center gap-2 text-sm flex-wrap">
                <span className="font-medium text-gray-900">{view.clue.id}</span>
                <Badge className="text-[10px] bg-blue-100 text-blue-800">已生成异常行为线索</Badge>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-1 mt-2 text-sm text-gray-600">
                <span>当前办理阶段：<span className="font-medium">{view.clue.stage}</span></span>
                <span>认定状态：<span className="font-medium">{view.clue.recognitionResult}</span></span>
                <span>监测等级：<span className="font-medium">{view.clue.monitoringLevel}</span></span>
              </div>
              <p className="text-xs text-gray-400 mt-2">
                本结果已作为主监测结果生成异常行为线索，后续事实核实、异常行为认定和分类处置在线索详情中办理。
              </p>
              <Link href={`/clues/${view.clue.id}`} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-orange-700 hover:underline">
                查看异常行为线索 <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        ) : view.isTrial ? (
          <p className="text-sm text-purple-700">试算结果不生成正式异常行为线索，当前无正式业务去向。</p>
        ) : view.result.judgement === '达到线索生成条件' ? (
          <p className="text-sm text-gray-600">已达到线索生成条件，但尚未生成异常行为线索，当前等待确认后续去向。结果详情不提供“立即生成线索”操作。</p>
        ) : (
          <p className="text-sm text-gray-600">
            当前结果{view.result.judgement === '关注结果' ? '作为关注结果持续观察，后续达到线索条件时再生成异常行为线索。' : '无需进入线索办理，保留作为历史追溯资料。'}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================
// 数据更新（版本）
// ============================================================
function VersionsWorkspace({ view }: { view: NonNullable<ReturnType<typeof getResultDetailView>> }) {
  const r = view.result
  return (
    <div className="space-y-4">
      <Card id="data-version">
        <CardHeader><CardTitle className="text-base">数据与结果版本</CardTitle></CardHeader>
        <CardContent className="text-xs text-gray-600 space-y-1.5">
          <p>数据统计截止：{r.formationTime.slice(0, 16).replace('T', ' ')}</p>
          <p>场景版本：{r.scenarioVersion}｜规则版本：{r.ruleVersion}</p>
          <p>当前结果版本：v{r.version}{r.previousVersionId ? `（由 ${r.previousVersionId} 更新而来）` : ''}</p>
          {r.trialMeta && (
            <p className="text-purple-700">试算版本：{r.trialMeta.ruleId}（{r.trialMeta.trialVersion}）｜{r.trialMeta.parameterNote}</p>
          )}
        </CardContent>
      </Card>

      {r.previousVersionId && (
        <Card>
          <CardHeader><CardTitle className="text-base">数据更新前后</CardTitle></CardHeader>
          <CardContent className="text-sm text-gray-600 space-y-2">
            <div className="bg-gray-50 border rounded p-3">
              <p className="text-xs font-medium text-gray-500">原结果（保留用于追溯）</p>
              <p className="text-xs mt-1"><span className="text-gray-400">编号：</span>{r.previousVersionId}</p>
              <Link href={`/monitoring-results/${r.previousVersionId}`} className="text-xs text-blue-600 hover:underline mt-1 inline-block">查看原结果 →</Link>
            </div>
            <div className="bg-cyan-50 border border-cyan-100 rounded p-3">
              <p className="text-xs font-medium text-cyan-800">新结果（当前展示）</p>
              <p className="text-xs mt-1"><span className="text-gray-400">编号：</span>{r.id}</p>
              <p className="text-xs mt-0.5"><span className="text-gray-400">判断结果：</span>{r.judgement}</p>
            </div>
            <p className="text-xs text-gray-400">数据修正不会覆盖原结果；原版本保留用于追溯。是否影响关联线索需在数据复核后确认。</p>
          </CardContent>
        </Card>
      )}

      {view.clue && view.result.destination === '数据修正后已更新' && (
        <Card>
          <CardHeader><CardTitle className="text-base">对关联线索的影响</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-yellow-800">
              本结果数据更新可能影响关联线索（{view.clue.id}）的核实依据。原线索记录保持不变，已生成业务复核提示，待复核后决定是否更正。
            </p>
            <Link href={`/clues/${view.clue.id}`} className="text-xs text-blue-600 hover:underline mt-2 inline-block">查看线索与复核提示 →</Link>
          </CardContent>
        </Card>
      )}

      {!r.previousVersionId && r.dataStatus === '数据完整' && (
        <p className="text-xs text-gray-400">当前数据完整，未发生数据修正，无更新前后版本。</p>
      )}
    </div>
  )
}
