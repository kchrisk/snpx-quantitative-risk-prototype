'use client'

import { Suspense, useMemo, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { parseListParams, updateParam } from '@/lib/search-params'
import {
  queryRegulatoryDocuments,
  getRegulatoryDocumentById,
  queryBusinessTerms,
  getBusinessTermById,
  queryCaseExperiences,
  getCaseExperienceById,
  getScenarioArchiveView,
} from '@/mocks'
import { regulatoryDocuments, businessTerms, caseExperiences, scenarios } from '@/mocks'
import {
  RegulationsTab,
  BusinessTermsTab,
  CasesTab,
} from '@/components/knowledge/knowledge-tabs'
import { PageBreadcrumb } from '@/components/common/PageBreadcrumb'

const TABS = [
  { slug: 'regulations', label: '监管制度' },
  { slug: 'business-terms', label: '业务口径' },
  { slug: 'scenario-archives', label: '场景设计档案' },
  { slug: 'case-experiences', label: '案例档案' },
] as const

type TabSlug = (typeof TABS)[number]['slug']

const ruleStatusColors: Record<string, string> = {
  已生效: 'bg-green-100 text-green-800',
  待核准: 'bg-yellow-100 text-yellow-800',
  未启用: 'bg-gray-100 text-gray-600',
}
const runStatusColors: Record<string, string> = {
  正常: 'bg-green-100 text-green-800',
  部分受影响: 'bg-yellow-100 text-yellow-800',
  暂不可监测: 'bg-red-100 text-red-800',
}

function KnowledgeArchivesView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useMemo(() => parseListParams(searchParams), [searchParams])

  const tabSlug: TabSlug = TABS.some(t => t.slug === params.tab)
    ? (params.tab as TabSlug)
    : 'regulations'

  const setParam = useCallback(
    (key: string, value?: string | null) => {
      router.replace(`/knowledge-archives${updateParam(searchParams, key, value)}`, { scroll: false })
    },
    [router, searchParams],
  )

  const filter = useMemo(
    () => ({ riskDomain: params.riskDomain, scenarioId: params.scenarioId, status: params.status, keyword: params.keyword }),
    [params.riskDomain, params.scenarioId, params.status, params.keyword],
  )

  const documents = useMemo(() => queryRegulatoryDocuments(filter), [filter])
  const terms = useMemo(() => queryBusinessTerms(filter), [filter])
  const cases = useMemo(() => queryCaseExperiences(filter), [filter])
  const archives = useMemo(() => getScenarioArchiveView(), [])

  const selectedDocument = params.documentId ? getRegulatoryDocumentById(params.documentId) : undefined
  const selectedTerm = params.termId ? getBusinessTermById(params.termId) : undefined
  const selectedCase = params.caseId ? getCaseExperienceById(params.caseId) : undefined

  return (
    <div className="space-y-5">
      <PageBreadcrumb />

      <div>
        <h1 className="text-xl font-bold text-gray-900">监管资料与案例档案</h1>
        <p className="text-sm text-gray-500 mt-0.5">查询监管依据、业务口径、场景设计和历史案例</p>
      </div>

      {/* 全局资料检索 */}
      <div className="flex items-center gap-2">
        <div className="flex-1 relative">
          <input
            className="border rounded px-3 py-2 text-sm w-full"
            placeholder="搜索制度名称、条款内容、业务术语、场景名称或案例事实"
            defaultValue={params.keyword ?? ''}
            onKeyDown={e => { if (e.key === 'Enter') setParam('keyword', (e.target as HTMLInputElement).value || null) }}
          />
        </div>
        <select className="border rounded px-2 py-1 text-xs" value={params.tab ?? 'all'} onChange={e => {
          if (e.target.value === 'all') setParam('tab', null)
          else setParam('tab', e.target.value)
        }}>
          <option value="all">全部资料</option>
          <option value="regulations">监管制度</option>
          <option value="business-terms">业务口径</option>
          <option value="scenario-archives">场景设计</option>
          <option value="case-experiences">案例档案</option>
        </select>
        <button className="px-3 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700" onClick={() => setParam('keyword', params.keyword || null)}>搜索</button>
      </div>

      {/* 固定概念说明 */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 text-sm text-blue-800">
        <p>监管制度原文是正式依据；业务口径用于统一系统理解；场景设计档案记录项目设计和版本；案例档案只用于参考历史核实方法和处置经验。</p>
        <p className="text-xs mt-1">业务理解不能替代制度原文；场景设计不能扩大监管要求；历史案例不能直接套用认定结论；相似案例不能替代当前事实和证据。</p>
      </div>

      {/* 顶部概况：一行统计 */}
      <div className="flex items-center gap-4 text-sm text-gray-600 flex-wrap">
        <span>现行有效制度：<strong className="text-gray-900">{regulatoryDocuments.filter(d => d.status === '现行有效').length}份</strong></span>
        <span className="text-gray-300">｜</span>
        <span>业务口径：<strong className="text-gray-900">{businessTerms.length}项</strong></span>
        <span className="text-gray-300">｜</span>
        <span>场景设计档案：<strong className="text-gray-900">{scenarios.length}项</strong></span>
        <span className="text-gray-300">｜</span>
        <span>案例档案：<strong className="text-gray-900">{caseExperiences.length}项</strong></span>
        <span className="text-gray-300">｜</span>
        <span>近期更新：<strong className="text-gray-900">{regulatoryDocuments.filter(d => d.issueDate >= '2026-01-01').length}项</strong></span>
      </div>

      {/* 更新提示 */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 text-sm text-blue-800 flex items-center justify-between">
        <span>《陕西电力市场经营主体异常行为监测及处理办法（试行）》已发布新版本，关联规则来源说明待复核。</span>
        <button className="text-xs text-blue-600 hover:underline shrink-0">查看制度变化</button>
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

      <p className="text-[10px] text-gray-400">
        资料数量不代表监管要求或风险事项数量。
      </p>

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

      {tabSlug === 'scenario-archives' && <ScenarioArchivesTab rows={archives} />}

      {tabSlug === 'case-experiences' && (
        <CasesTab cases={cases} selected={selectedCase} onSelect={id => setParam('caseId', id)} />
      )}

      <p className="text-[10px] text-gray-400">
        当前页签：{TABS.find(t => t.slug === tabSlug)?.label}。本页只用于查询和追溯，不提供编辑或审批功能。
      </p>
    </div>
  )
}

/** 场景设计档案：聚合现有场景、规则、基线与资料关系的最小视图，不创建第二套场景 */
function ScenarioArchivesTab({ rows }: { rows: ReturnType<typeof getScenarioArchiveView> }) {
  return (
    <Card>
      <CardContent>
        <p className="text-xs text-gray-500 mb-3">
          场景设计档案汇总每个风险监测场景当前已具备的正式规则、候选口径、行为基线、关联监管制度和案例资料，用于追溯场景设计依据。正式运行情况请以风险监测场景详情为准。
        </p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>风险场景</TableHead>
              <TableHead>监测内容</TableHead>
              <TableHead>规则状态</TableHead>
              <TableHead>运行情况</TableHead>
              <TableHead>正式规则</TableHead>
              <TableHead>候选口径</TableHead>
              <TableHead>行为基线</TableHead>
              <TableHead>关联制度</TableHead>
              <TableHead>案例档案</TableHead>
              <TableHead>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(r => (
              <TableRow key={r.scenarioId} className="hover:bg-gray-50">
                <TableCell>
                  <span className="text-sm font-medium text-gray-900">{r.scenarioName}</span>
                  <div className="text-[10px] text-gray-400">{r.scenarioId}｜{r.riskDomain}</div>
                </TableCell>
                <TableCell className="text-xs max-w-[220px]"><span className="line-clamp-2">{r.description}</span></TableCell>
                <TableCell><Badge className={`text-[10px] ${ruleStatusColors[r.ruleStatus] ?? 'bg-gray-100 text-gray-600'}`}>{r.ruleStatus}</Badge></TableCell>
                <TableCell><Badge className={`text-[10px] ${runStatusColors[r.runStatus] ?? 'bg-gray-100 text-gray-600'}`}>{r.runStatus}</Badge></TableCell>
                <TableCell className="text-xs">{r.formalRuleCount > 0 ? `${r.formalRuleCount}项` : '—'}</TableCell>
                <TableCell className="text-xs">{r.candidateRuleCount > 0 ? `${r.candidateRuleCount}项` : '—'}</TableCell>
                <TableCell className="text-xs">{r.comparisonRefCount > 0 ? `${r.comparisonRefCount}项` : '—'}</TableCell>
                <TableCell className="text-xs">{r.documentCount > 0 ? `${r.documentCount}份` : '—'}</TableCell>
                <TableCell className="text-xs">{r.caseCount > 0 ? `${r.caseCount}例` : '—'}</TableCell>
                <TableCell>
                  <Link href={`/scenarios/${r.scenarioId}`} className="text-xs text-blue-600 hover:underline whitespace-nowrap">查看场景详情</Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

export default function KnowledgeArchivesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-400">正在加载监管资料与案例档案…</div>}>
      <KnowledgeArchivesView />
    </Suspense>
  )
}
