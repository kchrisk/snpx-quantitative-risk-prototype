'use client'

import { Suspense, useMemo, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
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
  getKnowledgeStats,
} from '@/mocks'
import { RISK_DOMAINS } from '@/config/filter-options'
import {
  FormalRulesTab,
  CandidateRulesTab,
  ComparisonRefsTab,
  StatBlock,
  tabStatusOptions,
} from '@/components/knowledge/knowledge-tabs'
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb'

const TABS = [
  { slug: 'formal-rules', label: '正式规则与阈值' },
  { slug: 'candidate-rules', label: '待核准口径' },
  { slug: 'comparison-refs', label: '行为基线（比较参考）' },
] as const

type TabSlug = (typeof TABS)[number]['slug']

function RulesBaselinesView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useMemo(() => parseListParams(searchParams), [searchParams])

  const tabSlug: TabSlug = TABS.some(t => t.slug === params.tab)
    ? (params.tab as TabSlug)
    : 'formal-rules'

  const setParam = useCallback(
    (key: string, value?: string | null) => {
      router.replace(`/rules-baselines${updateParam(searchParams, key, value)}`, { scroll: false })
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

  const selectedRule = params.ruleId ? getFormalRuleById(params.ruleId) : undefined
  const selectedCandidate = params.ruleId ? getCandidateRuleById(params.ruleId) : undefined
  const selectedRef = params.refId ? getComparisonRefById(params.refId) : undefined

  return (
    <div className="space-y-5">
      <PageBreadcrumb />

      <div>
        <h1 className="text-xl font-bold text-gray-900">规则阈值与行为基线</h1>
        <p className="text-sm text-gray-500 mt-0.5">查看正式判断规则、阈值来源、待核准口径和行为比较参考</p>
      </div>

      {/* 固定概念说明 */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 text-sm text-blue-800">
        正式规则可以形成正式判断；监管阈值是正式规则中的动作边界；待核准口径只能用于试算；行为基线用于比较和解释，不能替代正式规则。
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
        <StatBlock label="行为基线" value={`${comparisonRefs.length}项`} />
        <StatBlock label="近期有版本变化" value={`${stats.pendingUpdateRuleCount + stats.versionChangedRuleCount}项`} />
      </div>
      <p className="text-[10px] text-gray-400">
        正式规则、待核准口径和行为基线为三类不同对象，不能合并统计或互相替代。
      </p>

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
                  ...comparisonRefs.map(r => r.scenarioId),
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
              placeholder="规则、口径、基线名称或条款"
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

      <p className="text-[10px] text-gray-400">
        当前页签：{TABS.find(t => t.slug === tabSlug)?.label}。本页只用于查询和追溯，不提供规则编辑、审批或发布功能。
      </p>
    </div>
  )
}

export default function RulesBaselinesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-400">正在加载规则阈值与行为基线…</div>}>
      <RulesBaselinesView />
    </Suspense>
  )
}
