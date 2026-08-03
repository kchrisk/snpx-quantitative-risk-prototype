'use client'

import { Suspense, useMemo, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { parseListParams, updateParam } from '@/lib/search-params'
import { getScenarioById } from '@/mocks/selectors'
import {
  queryFormalRules,
  getFormalRuleById,
  queryCandidateRules,
  getCandidateRuleById,
  queryComparisonRefs,
  getComparisonRefById,
  queryRegulatoryDocuments,
  getRegulatoryDocumentById,
  queryBusinessTerms,
  getBusinessTermById,
  queryCaseExperiences,
  getCaseExperienceById,
  getKnowledgeStats,
} from '@/mocks'
import { RISK_DOMAINS } from '@/config/filter-options'
import {
  FormalRulesTab,
  CandidateRulesTab,
  ComparisonRefsTab,
  RegulationsTab,
  BusinessTermsTab,
  CasesTab,
  StatBlock,
  tabStatusOptions,
} from '@/components/knowledge/knowledge-tabs'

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

      {/* 过渡提示：规则知识已拆分 */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3">
        <p className="text-sm text-blue-900 font-medium">
          规则与知识页面已拆分为：
        </p>
        <div className="mt-2 flex flex-col gap-1.5 text-sm">
          <Link href="/rules-baselines" className="text-blue-700 hover:underline">
            「规则阈值与行为基线」— 查看正式规则、待核准口径和行为基线
          </Link>
          <Link href="/knowledge-archives" className="text-blue-700 hover:underline">
            「监管资料与案例档案」— 查看监管制度、业务口径、场景设计档案和案例
          </Link>
        </div>
        <p className="mt-2 text-xs text-blue-700">
          本页保留原有六项内容以便旧书签和深链接继续使用；新内容请从上方两个入口进入。
        </p>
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

export default function RulesKnowledgePage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-400">正在加载规则与知识…</div>}>
      <RulesKnowledgeView />
    </Suspense>
  )
}
