'use client'

import { Suspense, useMemo, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { parseListParams, updateParam } from '@/lib/search-params'
import { getScenarioById, getResults } from '@/mocks/selectors'
import {
  queryFormalRules,
  getFormalRuleById,
  queryCandidateRules,
  getCandidateRuleById,
  queryComparisonRefs,
  getComparisonRefById,
  queryRegulatoryDocuments,
  getRegulatoryDocumentById,
  getDocumentClauses,
  queryBusinessTerms,
  getBusinessTermById,
  queryCaseExperiences,
  getCaseExperienceById,
  getKnowledgeStats,
} from '@/mocks'
import { RISK_DOMAINS, FORMAL_RULE_STATUSES, CANDIDATE_STAGES, COMPARISON_STATUSES, DOCUMENT_STATUSES } from '@/config/filter-options'

const TABS = [
  { slug: 'formal-rules', label: '正式规则' },
  { slug: 'candidate-rules', label: '待核准口径' },
  { slug: 'comparison-refs', label: '比较参考' },
  { slug: 'regulations', label: '监管制度' },
  { slug: 'business-terms', label: '业务口径' },
  { slug: 'case-experiences', label: '案例经验' },
] as const

type TabSlug = (typeof TABS)[number]['slug']

const tabLabel = (slug: string) => TABS.find(t => t.slug === slug)?.label ?? '正式规则'

const ruleStatusColors: Record<string, string> = {
  已生效: 'bg-green-100 text-green-800',
  即将生效: 'bg-blue-100 text-blue-800',
  即将失效: 'bg-yellow-100 text-yellow-800',
  已被替代: 'bg-gray-100 text-gray-600',
  已停止使用: 'bg-gray-100 text-gray-600',
}
const candidateStageColors: Record<string, string> = {
  业务设计: 'bg-gray-100 text-gray-600',
  数据核实: 'bg-blue-100 text-blue-800',
  历史试算: 'bg-purple-100 text-purple-800',
  业务评审: 'bg-yellow-100 text-yellow-800',
  审批中: 'bg-orange-100 text-orange-800',
  已批准待生效: 'bg-green-100 text-green-800',
}
const comparisonStatusColors: Record<string, string> = {
  可用: 'bg-green-100 text-green-800',
  部分数据受影响: 'bg-yellow-100 text-yellow-800',
  暂不可用: 'bg-red-100 text-red-800',
  正在更新: 'bg-blue-100 text-blue-800',
  已停止使用: 'bg-gray-100 text-gray-600',
}
const documentStatusColors: Record<string, string> = {
  现行有效: 'bg-green-100 text-green-800',
  已修订: 'bg-yellow-100 text-yellow-800',
  已废止: 'bg-gray-100 text-gray-600',
  尚未生效: 'bg-blue-100 text-blue-800',
  征求意见稿: 'bg-purple-100 text-purple-800',
}

function RulesKnowledgeView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useMemo(() => parseListParams(searchParams), [searchParams])

  const tabSlug: TabSlug = TABS.some(t => t.slug === params.tab)
    ? (params.tab as TabSlug)
    : 'formal-rules'

  const setParam = useCallback(
    (key: string, value?: string | null) => {
      router.replace(`/rules-knowledge${updateParam(searchParams, key, value)}`, { scroll: false })
    },
    [router, searchParams],
  )

  const filter = useMemo(
    () => ({ riskDomain: params.riskDomain, scenarioId: params.scenarioId, status: params.status, keyword: params.keyword }),
    [params.riskDomain, params.scenarioId, params.status, params.keyword],
  )
  const stats = useMemo(() => getKnowledgeStats(), [])

  const formalRules = useMemo(() => queryFormalRules(filter), [filter])
  const candidateRules = useMemo(() => queryCandidateRules(filter), [filter])
  const comparisonRefs = useMemo(() => queryComparisonRefs(filter), [filter])
  const documents = useMemo(() => queryRegulatoryDocuments(filter), [filter])
  const terms = useMemo(() => queryBusinessTerms(filter), [filter])
  const cases = useMemo(() => queryCaseExperiences(filter), [filter])

  // 详情定位
  const selectedRule = params.ruleId ? getFormalRuleById(params.ruleId) : undefined
  const selectedCandidate = params.ruleId ? getCandidateRuleById(params.ruleId) : undefined
  const selectedRef = params.refId ? getComparisonRefById(params.refId) : undefined
  const selectedDocument = params.documentId ? getRegulatoryDocumentById(params.documentId) : undefined
  const selectedTerm = params.termId ? getBusinessTermById(params.termId) : undefined
  const selectedCase = params.caseId ? getCaseExperienceById(params.caseId) : undefined

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">规则与知识</h1>
        <p className="text-sm text-gray-500 mt-0.5">查询正式规则、待核准口径、比较参考和监管依据</p>
      </div>

      {/* 长期固定提示：不能只使用颜色区分内容性质 */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 text-sm text-blue-800">
        正式规则可用于当前风险监测判断；待核准口径、比较参考和案例经验不能替代正式规则。
      </div>

      {/* 页签 */}
      <div className="flex gap-0 border-b text-sm flex-wrap">
        {TABS.map(t => (
          <button
            key={t.slug}
            onClick={() => setParam('tab', t.slug)}
            className={`px-4 py-2 border-b-2 ${tabSlug === t.slug ? 'border-blue-600 text-blue-600 font-medium' : 'border-transparent text-gray-500'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 顶部统计 */}
      <div className="grid grid-cols-4 gap-3">
        <StatBlock label="正式规则" value={`${stats.formalRuleCount}项`} />
        <StatBlock label="待核准口径" value={`${stats.candidateRuleCount}项`} />
        <StatBlock label="关联场景" value={`${stats.associatedScenarioCount}个`} />
        <StatBlock label="待更新规则" value={`${stats.pendingUpdateRuleCount + stats.versionChangedRuleCount}项`} />
      </div>

      {/* 统一查询 */}
      <Card>
        <CardContent className="pt-3">
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <span>风险域</span>
            <select className="border rounded px-1 py-0.5" value={params.riskDomain ?? ''} onChange={e => setParam('riskDomain', e.target.value || null)}>
              <option value="">全部</option>
              {RISK_DOMAINS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <span>场景</span>
            <select className="border rounded px-1 py-0.5" value={params.scenarioId ?? ''} onChange={e => setParam('scenarioId', e.target.value || null)}>
              <option value="">全部</option>
              {Array.from(
                new Set([
                  ...formalRules.map(r => r.scenarioId),
                  ...candidateRules.map(r => r.scenarioId),
                  ...documents.flatMap(d => d.scenarioIds),
                ].filter(Boolean)),
              ).map(sid => (
                <option key={sid} value={sid}>{sid} {getScenarioById(sid)?.name ?? ''}</option>
              ))}
            </select>
            <span>状态</span>
            <select className="border rounded px-1 py-0.5" value={params.status ?? ''} onChange={e => setParam('status', e.target.value || null)}>
              <option value="">全部</option>
              {tabStatusOptions(tabSlug).map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <span className="ml-auto">搜索</span>
            <input
              className="border rounded px-1 py-0.5 w-52"
              placeholder="规则、制度、指标、案例名称或条款"
              defaultValue={params.keyword ?? ''}
              onKeyDown={e => { if (e.key === 'Enter') setParam('keyword', (e.target as HTMLInputElement).value || null) }}
            />
          </div>
        </CardContent>
      </Card>

      {tabSlug === 'formal-rules' && (
        <FormalRulesTab
          rules={formalRules}
          selected={selectedRule}
          ruleVersion={params.ruleVersion}
          onSelect={id => setParam('ruleId', id)}
        />
      )}

      {tabSlug === 'candidate-rules' && (
        <CandidateRulesTab
          rules={candidateRules}
          selected={selectedCandidate}
          onSelect={id => setParam('ruleId', id)}
        />
      )}

      {tabSlug === 'comparison-refs' && (
        <ComparisonRefsTab
          refs={comparisonRefs}
          selected={selectedRef}
          onSelect={id => setParam('refId', id)}
        />
      )}

      {tabSlug === 'regulations' && (
        <RegulationsTab
          documents={documents}
          selected={selectedDocument}
          highlightClauseId={params.clauseId}
          onSelect={id => setParam('documentId', id)}
        />
      )}

      {tabSlug === 'business-terms' && (
        <BusinessTermsTab terms={terms} selected={selectedTerm} onSelect={id => setParam('termId', id)} />
      )}

      {tabSlug === 'case-experiences' && (
        <CasesTab cases={cases} selected={selectedCase} onSelect={id => setParam('caseId', id)} />
      )}

      <p className="text-[10px] text-gray-400">
        当前页签：{tabLabel(tabSlug)}。本页只用于查询和追溯，不提供规则编辑、审批或发布功能。
      </p>
    </div>
  )
}

function tabStatusOptions(slug: TabSlug): string[] {
  switch (slug) {
    case 'formal-rules':
      return [...FORMAL_RULE_STATUSES]
    case 'candidate-rules':
      return [...CANDIDATE_STAGES]
    case 'comparison-refs':
      return [...COMPARISON_STATUSES]
    case 'regulations':
      return [...DOCUMENT_STATUSES]
    default:
      return []
  }
}

function StatBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-lg border p-3 text-center">
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  )
}

function EmptyRow({ colSpan, text }: { colSpan: number; text: string }) {
  return (
    <TableRow>
      <TableCell colSpan={colSpan}>
        <div className="py-6 text-center text-sm text-gray-400">{text}</div>
      </TableCell>
    </TableRow>
  )
}

// ============================================================
// 正式规则
// ============================================================
function FormalRulesTab({
  rules,
  selected,
  ruleVersion,
  onSelect,
}: {
  rules: ReturnType<typeof queryFormalRules>
  selected?: ReturnType<typeof getFormalRuleById>
  ruleVersion?: string
  onSelect: (id: string) => void
}) {
  return (
    <Card>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>规则名称</TableHead>
              <TableHead>关联场景</TableHead>
              <TableHead>规则用途</TableHead>
              <TableHead>当前版本</TableHead>
              <TableHead>生效时间</TableHead>
              <TableHead>当前状态</TableHead>
              <TableHead>来源依据</TableHead>
              <TableHead>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rules.length === 0 && <EmptyRow colSpan={8} text="当前条件下未找到相关正式规则。" />}
            {rules.map(r => (
              <TableRow key={r.id} className={`cursor-pointer hover:bg-gray-50 ${selected?.id === r.id ? 'bg-blue-50' : ''}`} onClick={() => onSelect(r.id)}>
                <TableCell>
                  <span className="text-sm font-medium text-gray-900">{r.name}</span>
                  <div className="text-[10px] text-gray-400">{r.id}</div>
                </TableCell>
                <TableCell className="text-xs">
                  <Link href={`/scenarios/${r.scenarioId}`} onClick={e => e.stopPropagation()} className="text-blue-600 hover:underline">{r.scenarioId}</Link>
                </TableCell>
                <TableCell className="text-xs">{r.purpose}</TableCell>
                <TableCell className="text-xs">{r.version}</TableCell>
                <TableCell className="text-xs">{r.effectiveDate}</TableCell>
                <TableCell><Badge className={`text-[10px] ${ruleStatusColors[r.status] ?? 'bg-gray-100 text-gray-600'}`}>{r.status}</Badge></TableCell>
                <TableCell className="text-xs max-w-[160px]">
                  <span className="line-clamp-2">{r.sourceBasis}</span>
                </TableCell>
                <TableCell><button className="text-xs text-blue-600 hover:underline whitespace-nowrap">查看详情</button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {selected && <RuleDetail rule={selected} ruleVersion={ruleVersion} />}
      </CardContent>
    </Card>
  )
}

function RuleDetail({ rule, ruleVersion }: { rule: NonNullable<ReturnType<typeof getFormalRuleById>>; ruleVersion?: string }) {
  const scenario = getScenarioById(rule.scenarioId)
  const usedResults = getResults({ scenarioId: rule.scenarioId, resultNature: '正式结果' }).filter(r =>
    r.ruleVersion?.startsWith(rule.id),
  )
  const linkedResults = usedResults.slice(0, 5)
  const isVersionTrace = Boolean(ruleVersion)

  return (
    <div className="mt-5 border-t pt-4">
      {isVersionTrace && (
        <div className="bg-amber-50 border border-amber-200 rounded px-3 py-2 text-xs text-amber-800 mb-3">
          当前展示的是该风险监测结果形成时实际使用的版本 <span className="font-mono font-semibold">{ruleVersion}</span>，不是自动打开的当前最新版本。
        </div>
      )}
      <h3 className="text-sm font-bold text-gray-900">规则详情：{rule.name}</h3>
      <div className="text-xs text-gray-500 mt-1 mb-3">
        关联场景：{rule.scenarioId} {scenario?.name ?? ''}｜用途：{rule.purpose}｜当前版本：{rule.version}｜生效时间：{rule.effectiveDate}｜状态：<Badge className={`text-[10px] ${ruleStatusColors[rule.status] ?? 'bg-gray-100 text-gray-600'}`}>{rule.status}</Badge>
      </div>

      {/* 规则概览 */}
      <div className="space-y-3">
        <section>
          <h4 className="text-xs font-semibold text-gray-500 border-b pb-1 mb-1">规则概览</h4>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs text-gray-600">
            <span>规则编号：{rule.id}</span>
            <span>关联场景：{rule.scenarioId} {scenario?.name ?? ''}</span>
            <span>当前版本：{rule.version}</span>
            <span>生效时间：{rule.effectiveDate}</span>
            <span>当前状态：{rule.status}</span>
            <span>规则用途：{rule.purpose}</span>
          </div>
        </section>

        <section>
          <h4 className="text-xs font-semibold text-gray-500 border-b pb-1 mb-1">适用范围</h4>
          <p className="text-xs text-gray-600">{rule.applicability}</p>
        </section>

        <section>
          <h4 className="text-xs font-semibold text-gray-500 border-b pb-1 mb-1">判断条件（业务语言）</h4>
          <Table>
            <TableHeader>
              <TableRow><TableHead>判断内容</TableHead><TableHead>正式要求</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {rule.conditions.map((c, i) => (
                <TableRow key={i}><TableCell className="text-xs">{c.item}</TableCell><TableCell className="text-xs text-gray-600">{c.requirement}</TableCell></TableRow>
              ))}
            </TableBody>
          </Table>
          {rule.conditionsRelation && <p className="text-xs text-gray-500 mt-1">条件组合关系：{rule.conditionsRelation}</p>}
          {rule.formula && (
            <details className="mt-1 border rounded text-xs">
              <summary className="px-2 py-1 cursor-pointer text-gray-500 hover:bg-gray-50">完整公式 / 技术表达</summary>
              <div className="px-2 py-1.5 bg-gray-50 text-gray-700 font-mono">{rule.formula}</div>
            </details>
          )}
        </section>

        <section>
          <h4 className="text-xs font-semibold text-gray-500 border-b pb-1 mb-1">形成结果</h4>
          <p className="text-xs text-gray-600">{rule.resultDescription}</p>
        </section>

        <section>
          <h4 className="text-xs font-semibold text-gray-500 border-b pb-1 mb-1">排除情形</h4>
          <ul className="list-disc list-inside text-xs text-gray-600 space-y-0.5">
            {rule.exclusionScenarios.map((s, i) => <li key={i}>{s}</li>)}
            {rule.exclusionScenarios.length === 0 && <li className="text-gray-400">本规则未设置明确排除情形。</li>}
          </ul>
        </section>

        {/* 必须区分：规则明确排除 ≠ 办理中需进一步核实的合理情形 */}
        <section>
          <h4 className="text-xs font-semibold text-gray-500 border-b pb-1 mb-1">办理中需要进一步核实的合理情形</h4>
          <p className="text-[10px] text-gray-400 mb-1">以下情形不属于规则明确排除，仍需人工核实后才能处理：</p>
          <ul className="list-disc list-inside text-xs text-gray-600 space-y-0.5">
            {(rule.verificationReasonableScenarios ?? []).map((s, i) => <li key={i}>{s}</li>)}
            {(rule.verificationReasonableScenarios ?? []).length === 0 && <li className="text-gray-400">按场景通用核实要求处理。</li>}
          </ul>
        </section>

        <section>
          <h4 className="text-xs font-semibold text-gray-500 border-b pb-1 mb-1">来源依据（条款定位）</h4>
          <p className="text-xs text-gray-600 mb-1">{rule.sourceBasis}</p>
          {rule.clauseRefs && rule.clauseRefs.length > 0 && (
            <div className="flex flex-col gap-1">
              {rule.clauseRefs.map(cr => (
                <Link
                  key={`${cr.documentId}-${cr.clauseId}`}
                  href={`/rules-knowledge?tab=regulations&documentId=${cr.documentId}${cr.clauseId ? `&clauseId=${cr.clauseId}` : ''}`}
                  className="text-xs text-blue-600 hover:underline"
                >
                  {cr.clauseTitle} → 查看制度具体条款
                </Link>
              ))}
            </div>
          )}
        </section>

        <section>
          <h4 className="text-xs font-semibold text-gray-500 border-b pb-1 mb-1">关联场景与历史结果</h4>
          <div className="flex items-center gap-2 text-xs">
            <Link href={`/scenarios/${rule.scenarioId}`} className="text-blue-600 hover:underline">查看场景详情</Link>
            <span className="text-gray-300">|</span>
            <Link href={`/monitoring-results?scenarioId=${rule.scenarioId}&resultType=formal`} className="text-blue-600 hover:underline">
              查看关联正式结果（{usedResults.length}条）
            </Link>
          </div>
          {linkedResults.length > 0 && (
            <ul className="mt-1 space-y-0.5">
              {linkedResults.map(r => (
                <li key={r.id} className="text-xs">
                  <Link href={`/monitoring-results/${r.id}`} className="text-blue-600 hover:underline font-mono">{r.id}</Link>
                  <span className="text-gray-500 ml-2">{r.factSummary.slice(0, 60)}…</span>
                  <span className="text-gray-400 ml-1">（{r.ruleVersion}）</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h4 className="text-xs font-semibold text-gray-500 border-b pb-1 mb-1">版本记录</h4>
          <Table>
            <TableHeader>
              <TableRow><TableHead>版本</TableHead><TableHead>生效时间</TableHead><TableHead>状态</TableHead><TableHead>主要变化</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {(rule.versionHistory ?? [{ version: rule.version, effectiveDate: rule.effectiveDate, status: rule.status, majorChange: '初始版本' }]).map(h => {
                const isUsedVersion = ruleVersion && h.version === ruleVersion
                return (
                  <TableRow key={h.version} className={isUsedVersion ? 'bg-amber-50' : ''}>
                    <TableCell className="text-xs font-mono">
                      {h.version}
                      {isUsedVersion && <Badge className="ml-1 text-[10px] bg-amber-100 text-amber-800">本次使用</Badge>}
                    </TableCell>
                    <TableCell className="text-xs">{h.effectiveDate}</TableCell>
                    <TableCell><Badge className={`text-[10px] ${ruleStatusColors[h.status] ?? 'bg-gray-100 text-gray-600'}`}>{h.status}</Badge></TableCell>
                    <TableCell className="text-xs">{h.majorChange}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          <p className="text-[10px] text-gray-400 mt-1">
            历史规则发生变化不会自动重新计算历史结果，除非正式业务要求明确规定。
          </p>
        </section>
      </div>
    </div>
  )
}

// ============================================================
// 待核准口径
// ============================================================
function CandidateRulesTab({
  rules,
  selected,
  onSelect,
}: {
  rules: ReturnType<typeof queryCandidateRules>
  selected?: ReturnType<typeof getCandidateRuleById>
  onSelect: (id: string) => void
}) {
  return (
    <Card>
      <CardContent>
        <div className="bg-yellow-50 border border-yellow-200 rounded px-3 py-2 text-sm text-yellow-800 mb-3">
          以下内容尚未正式生效，只用于设计、试算和评审，不生成正式异常行为线索。
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>口径名称</TableHead>
              <TableHead>关联场景</TableHead>
              <TableHead>当前阶段</TableHead>
              <TableHead>试算版本</TableHead>
              <TableHead>待确认事项</TableHead>
              <TableHead>最近更新</TableHead>
              <TableHead>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rules.length === 0 && <EmptyRow colSpan={7} text="当前条件下未找到待核准口径。" />}
            {rules.map(r => (
              <TableRow key={r.id} className={`cursor-pointer hover:bg-gray-50 ${selected?.id === r.id ? 'bg-blue-50' : ''}`} onClick={() => onSelect(r.id)}>
                <TableCell>
                  <span className="text-sm">{r.name}</span>
                  <div className="text-[10px] text-gray-400">{r.id}</div>
                </TableCell>
                <TableCell className="text-xs">
                  <Link href={`/scenarios/${r.scenarioId}`} onClick={e => e.stopPropagation()} className="text-blue-600 hover:underline">{r.scenarioId}</Link>
                </TableCell>
                <TableCell><Badge className={`text-[10px] ${candidateStageColors[r.stage] ?? 'bg-gray-100 text-gray-600'}`}>{r.stage}</Badge></TableCell>
                <TableCell className="text-xs">{r.trialVersion}</TableCell>
                <TableCell className="text-xs text-gray-500 max-w-[220px]">{r.pendingIssues}</TableCell>
                <TableCell className="text-xs">{r.lastUpdated}</TableCell>
                <TableCell><button className="text-xs text-blue-600 hover:underline whitespace-nowrap">查看详情</button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {selected && (
          <div className="mt-5 border-t pt-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded px-3 py-2 text-xs text-yellow-800 mb-3">
              当前口径尚未正式生效，仅用于试算和评审，不生成正式异常行为线索、不显示正式线索编号和正式办理状态。
            </div>
            <h3 className="text-sm font-bold text-gray-900">候选口径详情：{selected.name}</h3>
            <div className="text-xs text-gray-500 mt-1 mb-3">
              关联场景：{selected.scenarioId} {getScenarioById(selected.scenarioId)?.name ?? ''}｜当前阶段：<Badge className={`text-[10px] ${candidateStageColors[selected.stage] ?? 'bg-gray-100 text-gray-600'}`}>{selected.stage}</Badge>｜试算版本：{selected.trialVersion}
            </div>
            <div className="space-y-3 text-xs text-gray-600">
              <section><h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">业务目的</h4><p>{selected.purpose}</p></section>
              <section><h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">候选指标与候选阈值</h4>
                <p className="text-orange-700 font-medium">{selected.candidateThreshold ?? '候选阈值待确认'}</p>
              </section>
              <section><h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">历史试算</h4>
                {selected.trialResults ? (
                  <p>试算时间范围：{selected.trialResults.period}｜候选结果数量：{selected.trialResults.resultCount}条｜涉及主体：{selected.trialResults.entityCount}家</p>
                ) : <p>尚未形成历史试算。</p>}
              </section>
              <section><h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">待确认事项</h4><p>{selected.pendingIssues}</p></section>
              <section>
                <h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">可能误报 / 可能漏报</h4>
                <p className="text-gray-500">可能误报：正常业务调整被计入候选口径；可能漏报：口径阈值偏严导致部分事实未进入试算。均需通过历史试算样本核实。</p>
              </section>
              <section>
                <h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">下一步安排</h4>
                <p className="text-gray-500">按“数据核实 → 历史试算 → 业务评审 → 审批”推进，只有进入“已批准待生效”并明确生效时间后才能进入正式规则。</p>
              </section>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================
// 比较参考
// ============================================================
function ComparisonRefsTab({
  refs,
  selected,
  onSelect,
}: {
  refs: ReturnType<typeof queryComparisonRefs>
  selected?: ReturnType<typeof getComparisonRefById>
  onSelect: (id: string) => void
}) {
  return (
    <Card>
      <CardContent>
        <p className="text-xs text-gray-500 mb-3">
          比较参考仅用于解释、排序和辅助判断，不能替代正式阈值、线索生成条件或异常行为认定。
        </p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>比较参考名称</TableHead>
              <TableHead>关联场景</TableHead>
              <TableHead>比较对象</TableHead>
              <TableHead>时间范围</TableHead>
              <TableHead>主要用途</TableHead>
              <TableHead>当前可用状态</TableHead>
              <TableHead>数据更新时间</TableHead>
              <TableHead>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {refs.length === 0 && <EmptyRow colSpan={8} text="当前条件下未找到比较参考。" />}
            {refs.map(r => (
              <TableRow key={r.id} className={`cursor-pointer hover:bg-gray-50 ${selected?.id === r.id ? 'bg-blue-50' : ''}`} onClick={() => onSelect(r.id)}>
                <TableCell>
                  <span className="text-sm">{r.name}</span>
                  <div className="text-[10px] text-gray-400">{r.id}</div>
                </TableCell>
                <TableCell className="text-xs">
                  <Link href={`/scenarios/${r.scenarioId}`} onClick={e => e.stopPropagation()} className="text-blue-600 hover:underline">{r.scenarioId}</Link>
                </TableCell>
                <TableCell className="text-xs">{r.compareType}</TableCell>
                <TableCell className="text-xs">{r.timeRange}</TableCell>
                <TableCell className="text-xs max-w-[160px]">{r.primaryUse}</TableCell>
                <TableCell><Badge className={`text-[10px] ${comparisonStatusColors[r.status] ?? 'bg-gray-100 text-gray-600'}`}>{r.status}</Badge></TableCell>
                <TableCell className="text-xs">{r.dataUpdateTime.slice(0, 16).replace('T', ' ')}</TableCell>
                <TableCell><button className="text-xs text-blue-600 hover:underline whitespace-nowrap">查看详情</button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {selected && (
          <div className="mt-5 border-t pt-4">
            <h3 className="text-sm font-bold text-gray-900">比较参考详情：{selected.name}</h3>
            <div className="text-xs text-gray-500 mt-1 mb-3">
              关联场景：{selected.scenarioId} {getScenarioById(selected.scenarioId)?.name ?? ''}｜比较对象：{selected.compareType}｜时间范围：{selected.timeRange}｜状态：<Badge className={`text-[10px] ${comparisonStatusColors[selected.status] ?? 'bg-gray-100 text-gray-600'}`}>{selected.status}</Badge>
            </div>
            <div className="space-y-3 text-xs text-gray-600">
              <section><h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">比较目的</h4><p>{selected.primaryUse}</p></section>
              <section><h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">业务解释与数据范围</h4><p>{selected.description}</p></section>
              <section>
                <h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">使用限制</h4>
                <p>{selected.useLimitation ?? '仅用于解释、排序和辅助判断。'}</p>
                {selected.affectsFormalJudgement && <p className="mt-1">正式规则判断：{selected.affectsFormalJudgement}</p>}
                {selected.affectsExplanationOnly && <p>结果解释：{selected.affectsExplanationOnly}</p>}
              </section>
              {selected.status !== '可用' && (
                <section className="border border-red-100 bg-red-50 rounded p-2">
                  <h4 className="font-semibold text-red-700 mb-1">数据问题影响</h4>
                  <p className="text-red-700">当前状态：{selected.status}。{selected.affectsExplanationOnly ?? '影响部分结果解释和排序。'}</p>
                  {selected.affectedDataIssueId && (
                    <Link href={`/data-operations?issueId=${selected.affectedDataIssueId}`} className="text-blue-600 hover:underline mt-1 inline-block">
                      查看数据运行监测中的相关数据问题 →
                    </Link>
                  )}
                  <p className="text-[10px] text-red-500 mt-1">比较参考不可用不改变正式规则状态，也不会导致整个场景不可运行。</p>
                </section>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================
// 监管制度
// ============================================================
function RegulationsTab({
  documents,
  selected,
  highlightClauseId,
  onSelect,
}: {
  documents: ReturnType<typeof queryRegulatoryDocuments>
  selected?: ReturnType<typeof getRegulatoryDocumentById>
  highlightClauseId?: string
  onSelect: (id: string) => void
}) {
  return (
    <Card>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>制度名称</TableHead>
              <TableHead>层级</TableHead>
              <TableHead>发布单位</TableHead>
              <TableHead>发布日期</TableHead>
              <TableHead>生效状态</TableHead>
              <TableHead>关联场景</TableHead>
              <TableHead>关联规则</TableHead>
              <TableHead>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {documents.length === 0 && <EmptyRow colSpan={8} text="当前条件下未找到相关监管制度。" />}
            {documents.map(d => (
              <TableRow key={d.id} className={`cursor-pointer hover:bg-gray-50 ${selected?.id === d.id ? 'bg-blue-50' : ''}`} onClick={() => onSelect(d.id)}>
                <TableCell>
                  <span className="text-sm font-medium">{d.name}</span>
                  <div className="text-[10px] text-gray-400">{d.id}</div>
                </TableCell>
                <TableCell className="text-xs">{d.level}</TableCell>
                <TableCell className="text-xs">{d.issuingBody}</TableCell>
                <TableCell className="text-xs">{d.issueDate}</TableCell>
                <TableCell><Badge className={`text-[10px] ${documentStatusColors[d.status] ?? 'bg-gray-100 text-gray-600'}`}>{d.status}</Badge></TableCell>
                <TableCell className="text-xs max-w-[140px]">{d.scenarioIds.join('、')}</TableCell>
                <TableCell className="text-xs max-w-[140px]">{d.associatedRuleIds.length > 0 ? d.associatedRuleIds.slice(0, 3).join('、') : '—'}</TableCell>
                <TableCell><button className="text-xs text-blue-600 hover:underline whitespace-nowrap">查看内容</button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {selected && <DocumentDetail document={selected} highlightClauseId={highlightClauseId} />}
      </CardContent>
    </Card>
  )
}

function DocumentDetail({
  document,
  highlightClauseId,
}: {
  document: NonNullable<ReturnType<typeof getRegulatoryDocumentById>>
  highlightClauseId?: string
}) {
  const clauses = getDocumentClauses(document.id)
  return (
    <div className="mt-5 border-t pt-4">
      <h3 className="text-sm font-bold text-gray-900">制度详情：{document.name}</h3>
      <div className="text-xs text-gray-500 mt-1 mb-3">
        {document.level}｜{document.issuingBody}｜{document.issueDate}发布｜状态：<Badge className={`text-[10px] ${documentStatusColors[document.status] ?? 'bg-gray-100 text-gray-600'}`}>{document.status}</Badge>
      </div>

      <div className="grid grid-cols-3 gap-3 text-xs">
        <div className="border rounded p-2">
          <h4 className="font-semibold text-gray-500 mb-1">制度原文</h4>
          <p className="text-gray-600 leading-relaxed">{document.content ?? '（原文待补充）'}</p>
        </div>
        <div className="border rounded p-2">
          <h4 className="font-semibold text-gray-500 mb-1">业务理解</h4>
          <p className="text-gray-600 leading-relaxed">{document.businessUnderstanding ?? '（业务理解待补充）'}</p>
        </div>
        <div className="border rounded p-2">
          <h4 className="font-semibold text-gray-500 mb-1">系统承接方式</h4>
          <p className="text-gray-600 leading-relaxed">{document.systemImplementation ?? '（系统承接方式待补充）'}</p>
        </div>
      </div>

      <div className="mt-3 text-xs">
        <h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">具体条款（制度 → 条款 → 关联规则 → 关联场景）</h4>
        {clauses.length === 0 && <p className="text-gray-400">当前制度未拆分具体条款。</p>}
        <div className="space-y-2 mt-2">
          {clauses.map(c => {
            const highlighted = highlightClauseId && c.id === highlightClauseId
            return (
              <div key={c.id} id={c.id} className={`border rounded p-2.5 ${highlighted ? 'border-amber-400 bg-amber-50' : 'border-gray-200'}`}>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-900">{c.title}</span>
                  {highlighted && <Badge className="text-[10px] bg-amber-100 text-amber-800">来源规则定位到此条款</Badge>}
                </div>
                <div className="mt-1 grid grid-cols-3 gap-2">
                  <p className="text-gray-600"><span className="text-gray-400">原文：</span>{c.originalText}</p>
                  <p className="text-gray-600"><span className="text-gray-400">业务理解：</span>{c.businessUnderstanding ?? '—'}</p>
                  <p className="text-gray-600"><span className="text-gray-400">系统承接：</span>{c.systemImplementation ?? '—'}</p>
                </div>
                {c.associatedRuleIds && c.associatedRuleIds.length > 0 && (
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-gray-400">关联规则：</span>
                    {c.associatedRuleIds.map(rid => (
                      <Link key={rid} href={`/rules-knowledge?tab=formal-rules&ruleId=${rid}`} className="text-blue-600 hover:underline">{rid}</Link>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ============================================================
// 业务口径
// ============================================================
function BusinessTermsTab({
  terms,
  selected,
  onSelect,
}: {
  terms: ReturnType<typeof queryBusinessTerms>
  selected?: ReturnType<typeof getBusinessTermById>
  onSelect: (id: string) => void
}) {
  return (
    <Card>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>口径名称</TableHead>
              <TableHead>简明定义</TableHead>
              <TableHead>使用页面</TableHead>
              <TableHead>来源</TableHead>
              <TableHead>当前版本</TableHead>
              <TableHead>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {terms.length === 0 && <EmptyRow colSpan={6} text="当前条件下未找到相关业务口径。" />}
            {terms.map(t => (
              <TableRow key={t.id} className={`cursor-pointer hover:bg-gray-50 ${selected?.id === t.id ? 'bg-blue-50' : ''}`} onClick={() => onSelect(t.id)}>
                <TableCell>
                  <span className="text-sm font-medium">{t.name}</span>
                  <div className="text-[10px] text-gray-400">{t.id}</div>
                </TableCell>
                <TableCell className="text-xs max-w-[280px]">{t.shortDefinition}</TableCell>
                <TableCell className="text-xs max-w-[160px]">{t.usedInPages}</TableCell>
                <TableCell className="text-xs max-w-[160px]">{t.source}</TableCell>
                <TableCell className="text-xs">{t.version}</TableCell>
                <TableCell><button className="text-xs text-blue-600 hover:underline whitespace-nowrap">查看详情</button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {selected && (
          <div className="mt-5 border-t pt-4">
            <h3 className="text-sm font-bold text-gray-900">业务口径：{selected.name}</h3>
            <div className="mt-2 space-y-3 text-xs text-gray-600">
              <section><h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">简明定义</h4><p className="font-medium text-gray-900">{selected.shortDefinition}</p></section>
              <section><h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">详细解释</h4><p className="leading-relaxed">{selected.detailedExplanation}</p></section>
              <section className="grid grid-cols-2 gap-3">
                <div><h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">使用页面</h4><p>{selected.usedInPages}</p></div>
                <div><h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">关联场景</h4><p>{selected.scenarioIds.length > 0 ? selected.scenarioIds.join('、') : '全局适用'}</p></div>
              </section>
              <section>
                <h4 className="font-semibold text-red-600 border-b pb-1 mb-1">不应理解为</h4>
                <p className="text-red-700">{selected.notToBeConfusedWith}</p>
              </section>
              <section className="grid grid-cols-2 gap-3">
                <div><h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">来源</h4><p>{selected.source}</p></div>
                <div><h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">当前版本</h4><p>{selected.version}</p></div>
              </section>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================
// 案例经验
// ============================================================
function CasesTab({
  cases,
  selected,
  onSelect,
}: {
  cases: ReturnType<typeof queryCaseExperiences>
  selected?: ReturnType<typeof getCaseExperienceById>
  onSelect: (id: string) => void
}) {
  return (
    <Card>
      <CardContent>
        <p className="text-xs text-gray-500 mb-3">
          历史案例仅用于帮助理解核实方法和证据要求。不同主体、市场条件和规则版本下，不能直接沿用历史认定和处置结论。
        </p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>案例名称</TableHead>
              <TableHead>关联场景</TableHead>
              <TableHead>主要事实</TableHead>
              <TableHead>认定结果</TableHead>
              <TableHead>处置结果</TableHead>
              <TableHead>办结时间</TableHead>
              <TableHead>可参考内容</TableHead>
              <TableHead>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {cases.length === 0 && <EmptyRow colSpan={8} text="当前条件下未找到相关案例。" />}
            {cases.map(c => (
              <TableRow key={c.id} className={`cursor-pointer hover:bg-gray-50 ${selected?.id === c.id ? 'bg-blue-50' : ''}`} onClick={() => onSelect(c.id)}>
                <TableCell>
                  <span className="text-sm font-medium">{c.name}</span>
                  <div className="text-[10px] text-gray-400">{c.id}</div>
                </TableCell>
                <TableCell className="text-xs">
                  <Link href={`/scenarios/${c.scenarioId}`} onClick={e => e.stopPropagation()} className="text-blue-600 hover:underline">{c.scenarioId}</Link>
                </TableCell>
                <TableCell className="text-xs max-w-[200px]"><span className="line-clamp-2">{c.factSummary}</span></TableCell>
                <TableCell>
                  <RecognitionBadge result={c.recognitionResult} />
                </TableCell>
                <TableCell className="text-xs max-w-[140px]">{c.disposalResult}</TableCell>
                <TableCell className="text-xs">{c.closeTime.slice(0, 10)}</TableCell>
                <TableCell className="text-xs max-w-[140px]">{c.referenceValue}</TableCell>
                <TableCell><button className="text-xs text-blue-600 hover:underline whitespace-nowrap">查看详情</button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {selected && (
          <div className="mt-5 border-t pt-4">
            <h3 className="text-sm font-bold text-gray-900">案例详情：{selected.name}</h3>
            <div className="text-xs text-gray-500 mt-1 mb-3">
              关联场景：{selected.scenarioId} {getScenarioById(selected.scenarioId)?.name ?? ''}｜办结时间：{selected.closeTime.slice(0, 10)}｜认定结果：<RecognitionBadge result={selected.recognitionResult} />
            </div>
            <div className="space-y-3 text-xs text-gray-600">
              <section><h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">案例背景</h4><p>{selected.background}</p></section>
              <section><h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">主要事实</h4><p className="leading-relaxed">{selected.factSummary}</p></section>
              <section><h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">关键证据</h4><p>{selected.keyEvidence}</p></section>
              <section><h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">可复用经验</h4><p className="text-green-700">{selected.applicableExperience}</p></section>
              <section>
                <h4 className="font-semibold text-red-600 border-b pb-1 mb-1">不可直接套用部分</h4>
                <p className="text-red-700">{selected.notDirectlyApplicable}</p>
              </section>
              <section><h4 className="font-semibold text-gray-500 border-b pb-1 mb-1">参考价值</h4><p>{selected.referenceValue}</p></section>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function RecognitionBadge({ result }: { result: string }) {
  if (result === '认定为异常行为') return <Badge className="text-[10px] bg-orange-100 text-orange-800">认定为异常行为</Badge>
  if (result === '不认定为异常行为') return <Badge className="text-[10px] bg-green-100 text-green-800">不认定为异常行为</Badge>
  if (result === '暂无法认定') return <Badge className="text-[10px] bg-gray-100 text-gray-600">暂无法认定</Badge>
  return <Badge className="text-[10px] bg-gray-100 text-gray-600">{result}</Badge>
}

export default function RulesKnowledgePage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-400">正在加载规则与知识…</div>}>
      <RulesKnowledgeView />
    </Suspense>
  )
}
