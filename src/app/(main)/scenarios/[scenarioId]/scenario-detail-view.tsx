'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowRight, ExternalLink, ChevronRight } from 'lucide-react'
import { ContextBackLink } from '@/components/common/ContextBackLink'
import { parseListParams, updateParam, buildListQuery } from '@/lib/search-params'
import { TIME_RANGES, getTimeRangeBounds } from '@/config/filter-options'
import { getScenarioById, getFormalRules, getCandidateRules, getResults, getClues, getDataIssues, getComparisonRefs } from '@/mocks/selectors'
import { getScenarioDetail } from '@/mocks/fixtures/scenario-details'

const runStatusColors: Record<string, string> = {
  正常: 'bg-green-100 text-green-800',
  部分受影响: 'bg-yellow-100 text-yellow-800',
  暂不可监测: 'bg-red-100 text-red-800',
}
const ruleStatusColors: Record<string, string> = {
  已生效: 'bg-green-100 text-green-800',
  待核准: 'bg-yellow-100 text-yellow-800',
  未启用: 'bg-gray-100 text-gray-600',
}

const SECTIONS = [
  { id: 'scenario-intro', label: '场景说明' },
  { id: 'monitoring-logic', label: '监测逻辑' },
  { id: 'rules', label: '规则与依据' },
  { id: 'data', label: '数据要求' },
  { id: 'recent-run', label: '近期运行' },
]

export function ScenarioDetailView() {
  const params = useParams<{ scenarioId: string }>()
  const searchParams = useSearchParams()
  const router = useRouter()
  const listParams = useMemo(() => parseListParams(searchParams), [searchParams])

  const scenarioId = params.scenarioId
  const scenario = getScenarioById(scenarioId)
  const detail = scenario ? getScenarioDetail(scenario) : null

  const timeRange = listParams.timeRange ?? '近7天'
  const bounds = getTimeRangeBounds(timeRange)
  const setTimeRange = (v: string) => {
    router.replace(`/scenarios/${scenarioId}${updateParam(searchParams, 'timeRange', v)}`, { scroll: false })
  }

  const [activeSection, setActiveSection] = useState('scenario-intro')
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({})

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        const visible = entries.filter(e => e.isIntersecting)
        if (visible.length > 0) {
          const top = visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
          setActiveSection(top.target.id)
        }
      },
      { rootMargin: '-80px 0px -70% 0px', threshold: 0 },
    )
    for (const s of SECTIONS) {
      const el = sectionRefs.current[s.id]
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [])

  const scrollTo = (id: string) => {
    sectionRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const formalResults = useMemo(
    () => getResults({ scenarioId, resultNature: '正式结果', dateFrom: bounds.from, dateTo: bounds.to }),
    [scenarioId, bounds.from, bounds.to],
  )
  const trialResults = useMemo(
    () => getResults({ scenarioId, resultNature: '试算结果', dateFrom: bounds.from, dateTo: bounds.to }),
    [scenarioId, bounds.from, bounds.to],
  )
  const recentClues = useMemo(() => getClues({ scenarioId, tab: 'active' }), [scenarioId])
  const issues = useMemo(() => getDataIssues({ affectedScenarioId: scenarioId }), [scenarioId])
  const activeIssues = issues.filter(d => d.status !== '已完成')
  const formalRules = useMemo(() => getFormalRules(scenarioId), [scenarioId])
  const candidateRules = useMemo(() => getCandidateRules(scenarioId), [scenarioId])
  const comparisonRefs = useMemo(() => getComparisonRefs(scenarioId), [scenarioId])

  const backHref = listParams.from === 'dashboard' ? '/dashboard' : '/scenarios'
  const backSource = listParams.from === 'dashboard' ? '风险监测驾驶舱' : '风险场景目录'

  if (!scenario || !detail) {
    return (
      <div className="p-6">
        <ContextBackLink href={backHref} source={backSource} backParams={listParams} />
        <div className="mt-6 bg-white rounded-lg border p-8 text-center text-sm text-gray-500">
          未找到该风险监测场景（{scenarioId}）。
        </div>
      </div>
    )
  }

  const isFormal = scenario.ruleStatus === '已生效'
  const mainActionHref = isFormal
    ? `/monitoring-results${buildListQuery({ resultType: 'formal', scenarioId })}`
    : `/monitoring-results${buildListQuery({ resultType: 'trial', scenarioId })}`
  const mainActionLabel = isFormal ? '查看监测结果' : '查看试算结果'

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <ContextBackLink href={backHref} source={backSource} backParams={listParams} />
      </div>

      {/* 顶部状态区（长页面滚动时保持可用） */}
      <div className="bg-white rounded-lg border p-5 sticky top-0 z-10 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-gray-900">{scenario.name}</h1>
            <p className="text-xs text-gray-500 mt-1">{scenario.id}｜{scenario.riskDomain}</p>
            <p className="text-sm text-gray-600 mt-2">{scenario.description}</p>
          </div>
          <div className="shrink-0 flex items-center gap-3">
            <select
              className="border rounded px-2 py-1 text-xs"
              value={timeRange}
              onChange={e => setTimeRange(e.target.value)}
            >
              {TIME_RANGES.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            {scenario.runStatus === '暂不可监测' ? (
              <Link
                href={`/data-operations?scenarioId=${scenario.id}`}
                className="bg-red-600 text-white px-4 py-2 rounded text-sm hover:bg-red-700"
              >
                查看数据问题
              </Link>
            ) : (
              <Link href={mainActionHref} className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700">
                {mainActionLabel}
              </Link>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 mt-3 text-xs text-gray-500 flex-wrap">
          <span>监测对象：{scenario.monitorTarget}</span>
          <span>|</span>
          <span>适用范围：{scenario.applicableScope}</span>
          <span>|</span>
          <span>规则状态：<Badge className={`text-[10px] ${ruleStatusColors[scenario.ruleStatus]}`}>{scenario.ruleStatus}</Badge></span>
          <span>|</span>
          <span>运行情况：<Badge className={`text-[10px] ${runStatusColors[scenario.runStatus]}`}>{scenario.runStatus}</Badge></span>
          <span>|</span>
          <span>数据更新至：{scenario.dataUpdateTime.slice(0, 16).replace('T', ' ')}</span>
        </div>

        {/* 状态适配提示 */}
        {scenario.ruleStatus === '已生效' && scenario.runStatus === '正常' && (
          <div className="mt-3 bg-green-50 border border-green-200 rounded px-3 py-2 text-sm text-green-800">
            当前场景按已生效规则正常运行。
          </div>
        )}
        {scenario.ruleStatus === '待核准' && (
          <div className="mt-3 space-y-1">
            <div className="bg-yellow-50 border border-yellow-200 rounded px-3 py-2 text-sm text-yellow-800">
              正式运行：尚未启用。以下结果依据待核准参数试算，仅用于业务评审，不生成正式异常行为线索。
            </div>
            {detail.pendingIssues && (
              <div className="bg-yellow-50/50 border border-yellow-100 rounded px-3 py-2 text-xs text-yellow-700">
                待确认问题：{detail.pendingIssues}
              </div>
            )}
          </div>
        )}
        {scenario.runStatus === '部分受影响' && (
          <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded px-3 py-2 text-sm text-yellow-800">
            当前场景已生效但部分受影响。{issues[0]?.impactDescription}
          </div>
        )}
        {scenario.runStatus === '暂不可监测' && (
          <div className="mt-3 bg-red-50 border border-red-200 rounded px-3 py-2 text-sm text-red-800">
            当前场景暂不可监测。{issues[0]?.impactDescription}（{issues[0]?.startTime.slice(0, 10)} 起）
            <Link href={`/data-operations?scenarioId=${scenario.id}`} className="underline ml-2">
              查看数据问题
            </Link>
          </div>
        )}
        {scenario.ruleStatus === '未启用' && (
          <div className="mt-3 bg-gray-50 border border-gray-200 rounded px-3 py-2 text-sm text-gray-600">
            当前场景规则尚未启用，暂不参与正式监测。
          </div>
        )}
      </div>

      {/* 页内导航 */}
      <nav className="flex gap-1 text-xs border-b pb-2 sticky top-[104px] z-10 bg-gray-50">
        {SECTIONS.map(s => (
          <button
            key={s.id}
            onClick={() => scrollTo(s.id)}
            className={`px-3 py-1 rounded transition-colors ${
              activeSection === s.id ? 'bg-blue-600 text-white' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {s.label}
          </button>
        ))}
      </nav>

      {/* 场景说明 */}
      <section id="scenario-intro" ref={el => { sectionRefs.current['scenario-intro'] = el }} className="scroll-mt-28 space-y-4">
        <Card>
          <CardHeader><CardTitle className="text-base">场景说明</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">{scenario.description}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">关键判断与线索生成条件</CardTitle></CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-gray-500">
                  <th className="pb-2">判断内容</th><th className="pb-2">当前口径</th><th className="pb-2">状态</th>
                </tr>
              </thead>
              <tbody>
                {detail.clueConditions.map(c => (
                  <tr key={c.item} className="border-b">
                    <td className="py-2">{c.item}</td>
                    <td className="py-2 text-gray-600">{c.requirement}</td>
                    <td className="py-2"><Badge className={`text-[10px] ${c.status === '待核准' ? 'bg-yellow-100 text-yellow-800' : c.status === '数据延迟' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>{c.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!isFormal && (
              <p className="text-xs text-yellow-700 mt-3">
                提示：当前展示内容为业务评审或历史试算口径，不用于自动生成正式异常行为线索。
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">需要核实的合理情形</CardTitle></CardHeader>
          <CardContent>
            <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
              {detail.reasonableScenarios.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </CardContent>
        </Card>
      </section>

      {/* 监测逻辑 */}
      <section id="monitoring-logic" ref={el => { sectionRefs.current['monitoring-logic'] = el }} className="scroll-mt-28">
        <Card>
          <CardHeader><CardTitle className="text-base">监测逻辑</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 flex-wrap">
              {detail.logicSteps.map((step, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="bg-blue-50 border border-blue-200 rounded px-3 py-2 text-xs text-blue-800">{step}</div>
                  {i < detail.logicSteps.length - 1 && <ArrowRight className="h-3 w-3 text-gray-300" />}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* 规则与依据 */}
      <section id="rules" ref={el => { sectionRefs.current['rules'] = el }} className="scroll-mt-28 space-y-4">
        {formalRules.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-base">正式生效规则</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {formalRules.map(r => (
                <div key={r.id} className="border rounded p-3">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <span>{r.name}</span>
                    <Badge className="text-[10px] bg-green-100 text-green-800">已生效</Badge>
                    <span className="text-xs text-gray-400 ml-auto">{r.id}｜{r.version}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{r.sourceBasis}</p>
                  <Link href={`/rules-knowledge?scenarioId=${scenario.id}`} className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1 mt-1">
                    查看规则依据 <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
        {candidateRules.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-base">待核准口径 / 候选规则</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {candidateRules.map(r => (
                <div key={r.id} className="border border-yellow-200 rounded p-3 bg-yellow-50/40">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <span>{r.name}</span>
                    <Badge className="text-[10px] bg-yellow-100 text-yellow-800">待核准</Badge>
                    <span className="text-xs text-gray-400 ml-auto">{r.id}｜试算版本 {r.trialVersion}</span>
                  </div>
                  <p className="text-xs text-yellow-700 mt-1">{r.pendingIssues}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
        {comparisonRefs.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-base">比较参考</CardTitle></CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2 text-sm text-gray-600">
                {comparisonRefs.map(r => (
                  <span key={r.id} className="bg-gray-50 border rounded px-2 py-1 text-xs">
                    {r.name}
                    <Badge className={`ml-1 text-[10px] ${r.status === '可用' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-700'}`}>{r.status}</Badge>
                  </span>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-2">提示：比较参考仅用于理解当前行为是否突出和确定查看优先级，不改变正式阈值和线索生成条件。</p>
            </CardContent>
          </Card>
        )}
      </section>

      {/* 数据要求 */}
      <section id="data" ref={el => { sectionRefs.current['data'] = el }} className="scroll-mt-28 space-y-4">
        <Card>
          <CardHeader><CardTitle className="text-base">数据要求</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2 text-sm">
              {detail.dataRequirements.map((d, i) => (
                <span key={i} className="bg-gray-50 border rounded px-2 py-1 text-xs">{d}</span>
              ))}
            </div>
            <div className="mt-4 text-sm text-gray-600 space-y-1">
              <p><span className="text-gray-500">关键数据：</span>{detail.dataStatus.keyData}</p>
              <p><span className="text-gray-500">辅助数据：</span>{detail.dataStatus.auxData}</p>
              <p><span className="text-gray-500">当前影响：</span>{detail.dataStatus.impact}</p>
            </div>
            {activeIssues.length > 0 && (
              <Link href={`/data-operations?scenarioId=${scenario.id}`} className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1 mt-2">
                查看数据问题 <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </CardContent>
        </Card>
      </section>

      {/* 近期运行 */}
      <section id="recent-run" ref={el => { sectionRefs.current['recent-run'] = el }} className="scroll-mt-28">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{isFormal ? '近期正式运行情况' : '近期试算情况'}</CardTitle>
          </CardHeader>
          <CardContent>
            {scenario.runStatus === '暂不可监测' ? (
              <div className="text-sm text-gray-600">
                受关键数据延迟影响，当前暂不可监测。近期正式结果：
                <span className="font-medium">{formalResults.length} 条（为数据延迟前形成）</span>。
                受影响时间范围内不形成新的正式结果，也不显示“未发现异常”。
              </div>
            ) : isFormal ? (
              <>
                <div className="flex gap-6 text-sm mb-3">
                  <div>正式结果 <span className="font-bold">{formalResults.length}条</span></div>
                  <div>试算结果 <span className="font-bold">{trialResults.length}条</span></div>
                  <div>在办线索 <span className="font-bold">{recentClues.length}条</span></div>
                  <div>最近运行 <span className="font-bold">{scenario.dataUpdateTime.slice(11, 16)}</span></div>
                </div>
                <div className="h-20 flex items-end gap-4">
                  {formalResults.length > 0
                    ? formalResults.map(r => (
                        <div
                          key={r.id}
                          className="flex-1 min-w-[24px] bg-blue-100 rounded-t"
                          style={{ height: `${Math.max(8, (r.factSummary.length % 5 + 1) * 12)}px` }}
                          title={r.factSummary}
                        />
                      ))
                    : <span className="text-sm text-gray-400">近{timeRange}未形成需展示的监测结果。</span>}
                </div>
                <div className="flex gap-3 mt-3">
                  <Link href={mainActionHref} className="text-xs text-blue-600 hover:underline">查看监测结果</Link>
                  <Link href={`/monitoring-results${buildListQuery({ resultType: 'trial', scenarioId })}`} className="text-xs text-purple-600 hover:underline">查看试算结果</Link>
                  <Link href={`/clues${buildListQuery({ scenarioId, tab: 'active' })}`} className="text-xs text-orange-600 hover:underline">查看在办线索</Link>
                </div>
              </>
            ) : (
              <>
                <div className="flex gap-6 text-sm mb-3">
                  <div>试算结果 <span className="font-bold">{trialResults.length}条</span></div>
                  <div>正式线索 <span className="font-bold text-gray-400">0条</span></div>
                </div>
                <p className="text-sm text-yellow-700 mb-3">
                  以下结果依据待核准参数试算，仅用于业务评审，不生成正式异常行为线索。
                </p>
                <div className="flex gap-3">
                  <Link href={mainActionHref} className="text-xs text-blue-600 hover:underline">查看试算结果</Link>
                  <Link href={`/rules-knowledge?scenarioId=${scenario.id}`} className="text-xs text-blue-600 hover:underline">查看规则依据</Link>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </section>

      <p className="text-xs text-gray-400 flex items-center gap-1">
        场景运行情况与规则状态是两个独立字段，待核准/未启用场景不展示正式线索数量。
        <ChevronRight className="h-3 w-3" />
      </p>
    </div>
  )
}
