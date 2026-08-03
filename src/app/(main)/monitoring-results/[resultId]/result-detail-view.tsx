'use client'

import { useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ExternalLink, ShieldCheck, FileText } from 'lucide-react'
import { ContextBackLink } from '@/components/common/ContextBackLink'
import { parseListParams } from '@/lib/search-params'
import { getResultById, getScenarioById, getComparisonRefs } from '@/mocks/selectors'
import { getResultRuleChecks, getResultEvidence } from '@/lib/result-explanation'
import { ResultBehavior } from '@/components/results/ResultBehavior'

const judgementColors: Record<string, string> = {
  达到线索生成条件: 'bg-orange-100 text-orange-800',
  关注结果: 'bg-yellow-100 text-yellow-800',
  留存结果: 'bg-gray-100 text-gray-600',
  试算命中: 'bg-purple-100 text-purple-800',
}
const destinationColors: Record<string, string> = {
  已生成异常行为线索: 'bg-blue-100 text-blue-800',
  持续关注中: 'bg-yellow-100 text-yellow-800',
  待查看: 'bg-gray-100 text-gray-600',
  已查看并留存: 'bg-gray-50 text-gray-500',
  试算无正式去向: 'bg-purple-50 text-purple-600',
  数据修正后已更新: 'bg-cyan-100 text-cyan-800',
}

/** 从 ruleVersion 字符串（如 'RL-R2S10-001 v1.2.0'）提取规则ID与版本，供 P08 定位 */
function parseRuleVersionRef(ruleVersion?: string): { ruleId?: string; version?: string } {
  if (!ruleVersion) return {}
  const m = ruleVersion.match(/^(RL-[A-Z0-9-]+)\s*v?([0-9.]+)/)
  return m ? { ruleId: m[1], version: m[2] } : {}
}

export function ResultDetailView() {
  const { resultId } = useParams<{ resultId: string }>()
  const searchParams = useSearchParams()
  const listParams = useMemo(() => parseListParams(searchParams), [searchParams])
  const [followUpOpen, setFollowUpOpen] = useState(false)
  const [followUpDone, setFollowUpDone] = useState(false)

  const result = getResultById(resultId)
  const scenario = result ? getScenarioById(result.scenarioId) : undefined
  const ruleChecks = useMemo(() => (result ? getResultRuleChecks(result) : []), [result])
  const evidence = useMemo(() => (result ? getResultEvidence(result) : []), [result])
  const comparisonRefs = useMemo(() => (result ? getComparisonRefs(result.scenarioId) : []), [result])
  const isTrial = result?.resultNature === '试算结果'

  // 返回上下文：从不同来源进入时返回对应页面并保留筛选
  const backHref = listParams.from === 'dashboard' ? '/dashboard' : listParams.from === 'scenarios' ? '/scenarios' : '/monitoring-results'
  const backSource = listParams.from === 'dashboard' ? '风险监测驾驶舱' : listParams.from === 'scenarios' ? '风险场景目录' : '风险监测结果'

  if (!result || !scenario) {
    return (
      <div className="p-6">
        <ContextBackLink href={backHref} source={backSource} backParams={listParams} />
        <div className="mt-6 bg-white rounded-lg border p-8 text-center text-sm text-gray-500">
          未找到该风险监测结果（{resultId}）。
        </div>
      </div>
    )
  }

  // 状态横幅
  const banner = isTrial
    ? {
        text: '本结果依据待核准规则或参数形成，仅用于业务评审，不生成正式异常行为线索。',
        tone: 'bg-purple-50 border-purple-200 text-purple-800',
      }
    : result.judgement === '达到线索生成条件'
      ? {
          text: '已达到线索生成条件，异常行为线索已生成。',
          tone: 'bg-orange-50 border-orange-200 text-orange-800',
        }
      : result.judgement === '关注结果'
        ? {
            text: '当前未达到线索生成条件，但相关行为较历史或同场情况突出。',
            tone: 'bg-yellow-50 border-yellow-200 text-yellow-800',
          }
        : result.judgement === '留存结果'
          ? {
              text: '当前结果无需进入正式办理，保留作为后续监测和查询依据。',
              tone: 'bg-gray-50 border-gray-200 text-gray-600',
            }
          : result.destination === '数据修正后已更新'
            ? {
                text: '本结果已根据补充或修正后的数据重新计算，当前展示最新有效版本。',
                tone: 'bg-cyan-50 border-cyan-200 text-cyan-800',
              }
            : { text: '', tone: '' }

  const showPartialDataBanner =
    !isTrial && result.dataStatus === '部分数据受影响'
      ? '部分辅助数据不完整，不影响当前核心事实和规则判断。'
      : null

  return (
    <div className="space-y-5">
      <ContextBackLink
        href={backHref}
        source={backSource}
        backParams={listParams}
        label={listParams.from === 'dashboard' ? '返回风险监测驾驶舱' : listParams.from === 'scenarios' ? '返回风险场景目录' : isTrial ? '返回试算结果列表' : '返回正式结果列表'}
      />

      {/* 第一屏：结果概览 */}
      <div className="bg-white rounded-lg border p-5">
        <h1 className="text-lg font-bold text-gray-900">{result.factSummary}</h1>
        <p className="text-xs text-gray-500 mt-1">
          {result.id}｜
          <Link href={`/scenarios/${result.scenarioId}`} className="text-blue-600 hover:underline">
            {result.scenarioName}
          </Link>
          ｜形成时间 {result.formationTime.slice(0, 16).replace('T', ' ')}
        </p>
        <div className="flex items-center gap-3 mt-3 text-sm flex-wrap">
          <span>
            判断结果：
            <Badge className={`text-[10px] ${judgementColors[result.judgement]}`}>{result.judgement}</Badge>
          </span>
          <span>
            数据状态：
            <Badge className={`text-[10px] ${result.dataStatus === '数据完整' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
              {result.dataStatus}
            </Badge>
          </span>
          <span>
            当前去向：
            <Badge className={`text-[10px] ${destinationColors[result.destination] ?? 'text-gray-400'}`}>{result.destination}</Badge>
          </span>
          <span className="text-xs text-gray-400">当前结果版本 v{result.version}</span>
        </div>
        <div className="flex items-center gap-2 mt-4">
          <span className="text-xs text-gray-500">监测对象：</span>
          <Link
            href={result.entityId ? `/market-entities/${result.entityId}?tab=monitoring&highlightId=${result.id}` : '#'}
            className="text-sm font-medium text-blue-700 hover:underline"
          >
            {result.monitorObject}
          </Link>
          <span className="text-xs text-gray-400">（{result.monitorObjectType}）</span>
        </div>

        {/* 主要操作：按状态只突出一个 */}
        {banner.text && (
          <div className={`mt-3 border rounded px-3 py-2 text-sm ${banner.tone}`}>{banner.text}</div>
        )}
        {showPartialDataBanner && (
          <div className="mt-2 bg-yellow-50 border border-yellow-200 rounded px-3 py-2 text-sm text-yellow-800">
            {showPartialDataBanner}
          </div>
        )}
        <div className="mt-4">
          {isTrial ? (
            <div className="flex items-center gap-3">
              <Link
                href={`/rules-knowledge?scenarioId=${result.scenarioId}&tab=candidate-rules`}
                className="inline-flex items-center gap-1 bg-purple-600 text-white px-4 py-2 rounded text-sm hover:bg-purple-700"
              >
                查看试算规则 <ExternalLink className="h-3 w-3" />
              </Link>
              <span className="text-xs text-purple-700">试算结果不提供正式业务办理操作。</span>
            </div>
          ) : result.associatedClueId ? (
            <div className="flex items-center gap-3">
              <Link
                href={`/clues/${result.associatedClueId}`}
                className="inline-flex items-center gap-1 bg-orange-600 text-white px-4 py-2 rounded text-sm hover:bg-orange-700"
              >
                查看异常行为线索 <ExternalLink className="h-3 w-3" />
              </Link>
              <span className="text-xs text-gray-400">本结果已生成线索，不再提供“生成线索”操作。</span>
            </div>
          ) : result.judgement === '关注结果' ? (
            <button
              onClick={() => setFollowUpOpen(true)}
              disabled={followUpDone}
              className="bg-yellow-600 text-white px-4 py-2 rounded text-sm hover:bg-yellow-700 disabled:opacity-50"
            >
              {followUpDone ? '已纳入持续关注' : '纳入持续关注'}
            </button>
          ) : result.judgement === '留存结果' ? (
            <button
              onClick={() => setFollowUpDone(true)}
              disabled={followUpDone}
              className="bg-gray-600 text-white px-4 py-2 rounded text-sm hover:bg-gray-700 disabled:opacity-50"
            >
              {followUpDone ? '已确认查看并留存' : '确认查看并留存'}
            </button>
          ) : null}
        </div>
      </div>

      {/* 结果形成说明 */}
      <Card>
        <CardHeader><CardTitle className="text-base">结果形成说明</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600">
            {isTrial
              ? '本结果依据待核准参数试算形成，仅用于业务评审，不生成正式异常行为线索。'
              : `系统对${result.monitorObject}在${result.scenarioName}场景下${result.formationTime.slice(5, 10)}形成的业务事实进行了归集与判断。`}
            相关判断依据为 {result.ruleVersion}，场景版本为 {result.scenarioVersion}。
          </p>
        </CardContent>
      </Card>

      {/* 关键事实 */}
      <Card>
        <CardHeader><CardTitle className="text-base">关键事实</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
            {Object.entries(result.keyFacts).map(([label, value]) => (
              <div key={label} className="bg-gray-50 rounded p-3">
                <div className="text-xs text-gray-500">{label}</div>
                <div className="text-sm font-medium text-gray-900 mt-1">{value}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 行为过程（场景专属） */}
      <Card>
        <CardHeader><CardTitle className="text-base">行为过程</CardTitle></CardHeader>
        <CardContent>
          <ResultBehavior result={result} />
        </CardContent>
      </Card>

      {/* 规则条件逐项核对 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{isTrial ? '试算条件逐项核对' : '规则条件逐项核对'}</CardTitle>
        </CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-gray-500">
                <th className="pb-2">判断内容</th>
                <th className="pb-2">{isTrial ? '试算参数' : '规则要求'}</th>
                <th className="pb-2">本次实际情况</th>
                <th className="pb-2">核对结果</th>
              </tr>
            </thead>
            <tbody>
              {ruleChecks.map((c, i) => (
                <tr key={i} className="border-b">
                  <td className="py-2">{c.condition}</td>
                  <td className="py-2 text-gray-600">{c.requirement}</td>
                  <td className="py-2">{c.actual}</td>
                  <td className="py-2">
                    <Badge className={`text-[10px] ${c.result === '满足' ? 'bg-green-100 text-green-800' : c.result === '试算命中' ? 'bg-purple-100 text-purple-800' : 'bg-yellow-100 text-yellow-800'}`}>
                      {c.result}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-sm mt-3">
            {isTrial ? (
              <span className="text-purple-700">当前参数尚未正式生效，试算命中不作为正式线索生成依据。</span>
            ) : (
              <span className="text-gray-800">
                {result.judgement === '达到线索生成条件'
                  ? '结论：当前已达到当前生效规则规定的线索生成条件。'
                  : '结论：当前未达到已生效规则规定的线索生成条件，作为关注或留存结果展示。'}
              </span>
            )}
          </p>
        </CardContent>
      </Card>

      {/* 需要进一步核实的情况 */}
      <Card>
        <CardHeader><CardTitle className="text-base">需要进一步核实的情况</CardTitle></CardHeader>
        <CardContent>
          <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
            <li>是否存在合理的市场信息或业务原因解释本次行为</li>
            <li>是否受到系统或交易参数临时调整影响</li>
            <li>相关记录是否均属有效申报/访问且可追溯</li>
            {isTrial && <li className="text-purple-700">候选参数与正式阈值的差异仅用于业务评审</li>}
          </ul>
          <p className="text-xs text-gray-400 mt-2">以上事项将在异常行为线索的核实阶段由业务人员逐项确认。本页仅展示风险监测发现的事实，不作出认定结论。</p>
        </CardContent>
      </Card>

      {/* 比较参考 */}
      <Card>
        <CardHeader><CardTitle className="text-base">比较参考</CardTitle></CardHeader>
        <CardContent>
          {comparisonRefs.length > 0 ? (
            <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
              {comparisonRefs.map(r => (
                <li key={r.id}>{r.name}（{r.compareType}）— {r.description}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500">暂无适用的比较参考。</p>
          )}
          <p className="text-xs text-gray-400 mt-2">
            提示：比较参考只用于解释当前行为是否突出和确定查看优先级，不改变正式阈值和线索生成条件。
          </p>
        </CardContent>
      </Card>

      {/* 证据与原始记录 */}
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
              {evidence.map(e => (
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
          <div className="flex gap-3 mt-3">
            <Link href={`/monitoring-data?resultId=${result.id}`} className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">
              <FileText className="h-3 w-3" /> 查看原始记录
            </Link>
            <Link
              href={`/rules-knowledge?scenarioId=${result.scenarioId}&tab=formal-rules&ruleId=${parseRuleVersionRef(result.ruleVersion).ruleId ?? ''}&ruleVersion=${parseRuleVersionRef(result.ruleVersion).version ?? ''}`}
              className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1"
            >
              <ShieldCheck className="h-3 w-3" /> 查看规则依据（定位形成时使用的版本）
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* 当前去向 */}
      <Card>
        <CardHeader><CardTitle className="text-base">当前去向</CardTitle></CardHeader>
        <CardContent>
          {isTrial ? (
            <p className="text-sm text-purple-700">当前结果仅用于规则评审，无正式办理去向。</p>
          ) : result.associatedClueId ? (
            <div className="text-sm text-gray-600 space-y-1">
              <p>已生成异常行为线索，进入线索办理流程。</p>
              <Link href={`/clues/${result.associatedClueId}`} className="text-blue-600 hover:underline">
                查看线索 {result.associatedClueId}
              </Link>
            </div>
          ) : result.judgement === '关注结果' ? (
            <div className="text-sm text-gray-600 space-y-1">
              <p>当前作为关注结果持续观察，后续达到线索条件时再生成异常行为线索。</p>
              <p className="text-xs text-gray-400">关注原因与复查安排在线索办理页面登记。</p>
            </div>
          ) : result.destination === '已查看并留存' ? (
            <p className="text-sm text-gray-600">已查看并留存，保留作为后续监测和查询依据。</p>
          ) : result.destination === '数据修正后已更新' ? (
            <p className="text-sm text-gray-600">因数据问题重新计算形成了新版本，当前展示最新有效版本。</p>
          ) : (
            <p className="text-sm text-gray-600">当前去向：{result.destination}。</p>
          )}
        </CardContent>
      </Card>

      {/* 数据与版本说明 */}
      <Card>
        <CardHeader><CardTitle className="text-base">数据与版本说明</CardTitle></CardHeader>
        <CardContent>
          <div className="text-xs text-gray-500 space-y-1">
            <p>数据统计截止：{result.formationTime.slice(0, 16).replace('T', ' ')}</p>
            <p>场景版本：{result.scenarioVersion}｜规则版本：{result.ruleVersion}</p>
            <p>当前结果版本：v{result.version}{result.previousVersionId ? `（由 ${result.previousVersionId} 更新而来）` : ''}</p>
            {result.trialMeta && (
              <p className="text-purple-700">试算版本：{result.trialMeta.ruleId}（{result.trialMeta.trialVersion}）｜{result.trialMeta.parameterNote}</p>
            )}
          </div>
          {result.previousVersionId && (
            <Link href={`/monitoring-results/${result.previousVersionId}`} className="text-xs text-blue-600 hover:underline mt-2 inline-block">
              查看上一版本（仅追溯）
            </Link>
          )}
        </CardContent>
      </Card>

      {/* 纳入持续关注演示弹窗 */}
      {followUpOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-lg shadow-xl p-5 w-[420px]">
            <h3 className="text-base font-bold text-gray-900">纳入持续关注</h3>
            <p className="text-sm text-gray-500 mt-1">对结果 {result.id} 纳入持续观察。</p>
            <div className="mt-3 space-y-2 text-xs">
              <label className="block">
                <span className="text-gray-500">关注原因</span>
                <input className="border rounded px-2 py-1 w-full mt-1 text-sm" defaultValue="行为较历史或同场情况突出，持续观察" />
              </label>
              <label className="block">
                <span className="text-gray-500">计划复查时间</span>
                <input className="border rounded px-2 py-1 w-full mt-1 text-sm" defaultValue="2026-08-09" />
              </label>
              <label className="block">
                <span className="text-gray-500">负责人</span>
                <select className="border rounded px-2 py-1 w-full mt-1 text-sm">
                  <option>张建国</option>
                  <option>李思琪</option>
                  <option>王建伟</option>
                </select>
              </label>
            </div>
            <p className="text-xs text-orange-600 mt-3">
              本操作仅更新当前原型演示状态，不代表生产提交。
            </p>
            <div className="flex justify-end gap-2 mt-4">
              <button className="border rounded px-3 py-1.5 text-sm hover:bg-gray-50" onClick={() => setFollowUpOpen(false)}>
                取消
              </button>
              <button
                className="bg-yellow-600 text-white rounded px-3 py-1.5 text-sm hover:bg-yellow-700"
                onClick={() => {
                  setFollowUpDone(true)
                  setFollowUpOpen(false)
                }}
              >
                确认纳入持续关注
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
