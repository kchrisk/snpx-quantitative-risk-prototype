import { describe, it, expect } from 'vitest'
import {
  getEntitiesByFilter,
  getEntityListStats,
  getEntityDerivedStats,
  getEntityProfile,
  getEntityScenarioDistribution,
  getEntityBehaviorChanges,
  getEntityPersistenceFacts,
  getEntityRecordChains,
  getRecordChainByRecordId,
  getEntityRelations,
  getRelatedEntities,
  queryEntityAccounts,
  getDataRecords,
  getResults,
  getClues,
  sortEntitiesByPriority,
  getEntityAccountById,
  getEntityRelationById,
} from '@/mocks/selectors'
import { entities } from '@/mocks/fixtures/entities'
import { entityAccounts, entityRelations, entityMaterials, entityImportantRecords } from '@/mocks/fixtures/entity-relations'
import { dataRecords } from '@/mocks/fixtures/data-records'
import { parseListParams } from '@/lib/search-params'
import * as selectorsModule from '@/mocks/selectors'

const ENTITY_TAB_VALUES = ['overview', 'market-behavior', 'monitoring', 'clues', 'relationships', 'records']
const FORBIDDEN_LABELS = ['高风险主体', '违规概率', '风险评分', '重点监管对象', '异常主体', '风险分']

describe('P05 筛选与统计', () => {
  it('1. 筛选结果与顶部统计一致（口径相同）', () => {
    const filter = { type: '发电企业', timeRange: '近7天' as const }
    const list = getEntitiesByFilter(filter)
    const stats = getEntityListStats(filter)
    expect(stats.total).toBe(list.length)
    expect(stats.total).toBeGreaterThan(0)
  })

  it('2. 默认排序符合优先顺序：已超期线索 → 其他在办 → 多场景 → 新增结果 → 正常', () => {
    const list = getEntitiesByFilter({ timeRange: '近7天' })
    const sorted = sortEntitiesByPriority(list)
    const rank = (id: string) => sorted.findIndex(e => e.id === id)
    // ENT-0001 存在已超期在办线索（XS-20260802-0010）
    expect(getEntityDerivedStats('ENT-0001').activeOverdueClueCount).toBeGreaterThan(0)
    // ENT-0022 存在在办线索但无超期
    const e22 = getEntityDerivedStats('ENT-0022')
    expect(e22.activeOverdueClueCount).toBe(0)
    expect(e22.activeClueCount).toBeGreaterThan(0)
    // ENT-0018 正常无结果
    const e18 = getEntityDerivedStats('ENT-0018')
    expect(e18.recentResultCount).toBe(0)
    expect(e18.activeClueCount).toBe(0)

    expect(rank('ENT-0001')).toBeLessThan(rank('ENT-0022'))
    expect(rank('ENT-0022')).toBeLessThan(rank('ENT-0018'))
  })

  it('3. 主体列表不包含风险评分、违规概率和违规标签', () => {
    for (const e of entities) {
      expect(e).not.toHaveProperty('riskScore')
      expect(e).not.toHaveProperty('riskLevel')
      expect(e).not.toHaveProperty('violationProbability')
      expect(e).not.toHaveProperty('riskLabel')
      for (const label of FORBIDDEN_LABELS) {
        expect(e.name).not.toContain(label)
        expect(e.recentActivitySummary).not.toContain(label)
        expect(e.behaviorChangeSummary ?? '').not.toContain(label)
      }
    }
  })

  it('筛选真实作用于记录集合：关键词匹配主体名称或账号', () => {
    const byName = getEntitiesByFilter({ keyword: '陕西示范能源一公司' })
    expect(byName.map(e => e.id)).toContain('ENT-0001')
    const byAccount = getEntitiesByFilter({ keyword: 'ENT-0001-OP01' })
    expect(byAccount.map(e => e.id)).toContain('ENT-0001')
  })

  it('hasResults 筛选：只返回形成正式结果的主体', () => {
    const withResults = getEntitiesByFilter({ hasResults: '1', timeRange: '近7天' })
    expect(withResults.length).toBeGreaterThan(0)
    for (const e of withResults) expect(e.recentResultCount).toBeGreaterThan(0)
  })

  it('hasActiveClues 筛选：只返回存在在办线索的主体', () => {
    const withClues = getEntitiesByFilter({ hasActiveClues: '1' })
    expect(withClues.length).toBeGreaterThan(0)
    for (const e of withClues) expect(e.activeClueCount).toBeGreaterThan(0)
  })

  it('无相关结果主体摘要口径：不显示“无风险”', () => {
    // ENT-0018 无正式结果无线索，其派生统计应体现正常参与
    const e18 = getEntityDerivedStats('ENT-0018')
    expect(e18.recentResultCount).toBe(0)
    expect(e18.activeClueCount).toBe(0)
    // 不允许出现“该主体无风险”文案来源
    for (const e of entities) {
      expect(e.recentActivitySummary).not.toContain('无风险')
    }
  })
})

describe('D04 页签与主体画像', () => {
  it('4. 六个页签配置完整且不重复（URL 可解析）', () => {
    const seen = new Set<string>()
    for (const tab of ENTITY_TAB_VALUES) {
      expect(seen.has(tab)).toBe(false)
      seen.add(tab)
      const parsed = parseListParams(new URLSearchParams(`tab=${tab}`))
      expect(parsed.tab).toBe(tab)
    }
  })

  it('5. 正式结果和试算结果在主体详情中隔离', () => {
    const formal = getResults({ entityId: 'ENT-0001', resultNature: '正式结果' })
    const trial = getResults({ entityId: 'ENT-0001', resultNature: '试算结果' })
    expect(formal.length).toBeGreaterThan(0)
    expect(trial.length).toBeGreaterThan(0)
    // 试算结果不进正式数量
    const derived = getEntityDerivedStats('ENT-0001', '近30天')
    const formal30Current = getResults({ entityId: 'ENT-0001', resultNature: '正式结果', dateFrom: '2026-07-04T00:00:00+08:00', dateTo: '2026-08-02T23:59:59+08:00' })
    expect(derived.recentResultCount).toBe(formal30Current.length)
    expect(derived.recentResultCount).not.toBe(formal30Current.length + trial.length)
  })

  it('6. 历史线索正确区分认定成立与不成立', () => {
    const closed = getClues({ tab: 'closed' })
    const recognized = closed.filter(c => c.recognitionResult === '认定为异常行为')
    const notRecognized = closed.filter(c => c.recognitionResult === '不认定为异常行为')
    expect(recognized.length).toBeGreaterThan(0)
    expect(notRecognized.length).toBeGreaterThan(0)
    // 不得用“历史异常”概括全部
    for (const c of closed) {
      expect(['认定为异常行为', '不认定为异常行为', '暂无法认定']).toContain(c.recognitionResult)
    }
  })

  it('7. 多主体场景不创建虚拟主体', () => {
    for (const e of entities) {
      expect(e.name).not.toContain('组合')
      expect(e.name).not.toContain('组合档案')
    }
    // R2-S03 涉及两个独立主体
    const a = getEntityByIdSafe('ENT-0001')
    const b = getEntityByIdSafe('ENT-0002')
    expect(a).toBeDefined()
    expect(b).toBeDefined()
    expect(a!.id).not.toBe(b!.id)
    // 试算组合结果仍归属到真实主体
    const trial = getResults({ resultNature: '试算结果', scenarioId: 'R2-S03' })
    for (const r of trial) expect(r.entityId).toBeDefined()
  })

  it('8. 主体名称变化仍保持稳定主体ID', () => {
    const e1 = getEntityByIdSafe('ENT-0001')
    expect(e1?.nameHistory?.length).toBeGreaterThan(0)
    expect(e1?.nameHistory?.[0].name).toBe('陕西示范热电一公司')
    // 历史结果与线索均引用 ENT-0001，不因更名分裂
    for (const r of getResults({ entityId: 'ENT-0001' })) expect(r.entityId).toBe('ENT-0001')
    for (const c of getClues({ entityId: 'ENT-0001' })) expect(c.entityId).toBe('ENT-0001')
  })

  it('主体画像：当前最重要事项不产生风险评级', () => {
    const profile = getEntityProfile('ENT-0001')
    expect(profile.topAttention).toBeDefined()
    expect(profile.topAttention?.type).not.toBe('风险评级')
    expect(profile.topAttention?.text).not.toMatch(/高风险|违规概率|风险评分/)
  })

  it('行为变化描述来自结构化计算，不使用“异常认定”语言', () => {
    const changes = getEntityBehaviorChanges('ENT-0001')
    for (const c of changes) {
      expect(c).not.toMatch(/认定为异常|不认定为异常|违规/)
    }
  })

  it('持续性/重复性/跨场景事实来自已有结果聚合', () => {
    const facts = getEntityPersistenceFacts('ENT-0001', '近30天')
    // ENT-0001 在多场景形成多条结果，应产生聚合摘要
    expect(facts.length).toBeGreaterThan(0)
    for (const f of facts) expect(f).not.toMatch(/形成.*线索|认定/)
  })

  it('无相关结果主体正确展示正常参与状态', () => {
    const profile = getEntityProfile('ENT-0018', '近7天')
    expect(profile.formalResult7d).toBe(0)
    expect(profile.topAttention?.type).toBe('暂无')
  })
})

describe('关联关系', () => {
  it('关系状态统一五种，不只用 related:true', () => {
    for (const r of entityRelations) {
      expect(['已确认', '已备案', '待核实', '已失效', '存在争议']).toContain(r.status)
    }
    for (const a of entityAccounts) {
      expect(['已确认', '已备案', '待核实', '已失效', '存在争议']).toContain(a.relationStatus)
    }
  })

  it('账号与关系可通过稳定 ID 查询', () => {
    expect(getEntityAccountById('ACC-0001')?.entityId).toBe('ENT-0001')
    expect(getEntityRelationById('REL-ENT0001-ENT0002')?.kind).toBe('主体—其他主体')
  })

  it('主体间关系展示两个独立主体与共同交易活动事实', () => {
    const rel = getEntityRelations('ENT-0001').find(r => r.kind === '主体—其他主体' && r.targetId === 'ENT-0002')
    expect(rel).toBeDefined()
    expect(rel?.status).toBe('待核实')
    expect(rel?.relationshipConfirmed).toBe(false)
    // 共同交易活动：两主体在 R2-S03 试算中同时被引用
    expect(getResults({ resultNature: '试算结果', scenarioId: 'R2-S03' }).length).toBeGreaterThan(0)
  })

  it('关联主体查询返回真实主体对象', () => {
    const related = getRelatedEntities('ENT-0001')
    expect(related.map(r => r.id)).toContain('ENT-0002')
  })
})

describe('P06 记录与证据追溯', () => {
  it('9. 记录业务状态与数据质量状态独立', () => {
    for (const r of dataRecords) {
      expect(typeof r.businessStatus).toBe('string')
      expect(typeof r.dataQuality).toBe('string')
    }
    // 存在同一记录两类状态明显不同的样本（如 业务已撤回 + 数据完整）
    const sample = dataRecords.find(r => r.businessStatus === '已撤回' && r.dataQuality === '完整')
    expect(sample).toBeDefined()
  })

  it('10. 申报操作链顺序正确：初始→修改→撤回→重新申报→最终', () => {
    const chains = getEntityRecordChains('ENT-0001', '交易申报')
    const mainChain = chains.find(c => c.length >= 5)!
    expect(mainChain).toBeDefined()
    const types = mainChain.map(r => r.operationType)
    const joined = types.join('→')
    expect(joined).toContain('初始')
    expect(joined).toContain('修改')
    expect(joined).toMatch(/撤/)
    expect(joined).toContain('重新申报')
    expect(types[types.length - 1]).toContain('最终')
    // 时间严格递增
    for (let i = 1; i < mainChain.length; i++) {
      expect(mainChain[i].operationTime > mainChain[i - 1].operationTime).toBe(true)
    }
  })

  it('操作链可从任意节点定位到完整链', () => {
    const chain = getRecordChainByRecordId('ORD-20260802-0003')
    expect(chain.length).toBeGreaterThanOrEqual(5)
    expect(chain.some(r => r.id === 'ORD-20260802-0001')).toBe(true)
    expect(chain.some(r => r.id === 'ORD-20260802-0005')).toBe(true)
  })

  it('11. 记录能够追溯结果和线索（关联ID有效）', () => {
    const resultIds = new Set(getResults().map(r => r.id))
    const clueIds = new Set(getClues().map(c => c.id))
    for (const r of dataRecords) {
      for (const rid of r.associatedResultIds) expect(resultIds.has(rid)).toBe(true)
      for (const cid of r.associatedClueIds) expect(clueIds.has(cid)).toBe(true)
    }
  })

  it('12. 结果和线索能够反向追溯原始记录', () => {
    const byResult = getDataRecords({ associatedResultId: 'JR-20260802-0017' })
    expect(byResult.length).toBeGreaterThan(0)
    const byClue = getDataRecords({ associatedClueId: 'XS-20260802-0003' })
    expect(byClue.length).toBeGreaterThan(0)
  })

  it('13. 数据修正保留旧版本且只有一个当前版本', () => {
    const corrected = dataRecords.filter(r => r.versions && r.versions.length > 0)
    expect(corrected.length).toBeGreaterThan(0)
    for (const r of corrected) {
      const current = r.versions!.filter(v => v.isCurrent)
      expect(current.length).toBe(1)
      // 保留旧版本
      expect(r.versions!.filter(v => !v.isCurrent).length).toBeGreaterThan(0)
    }
  })

  it('14. 所有跨对象ID引用有效（关系/账号/资料/重要记录/关联主体）', () => {
    const entityIds = new Set(entities.map(e => e.id))
    for (const a of entityAccounts) expect(entityIds.has(a.entityId)).toBe(true)
    for (const r of entityRelations) expect(entityIds.has(r.entityId)).toBe(true)
    for (const m of entityMaterials) expect(entityIds.has(m.entityId)).toBe(true)
    for (const ir of entityImportantRecords) expect(entityIds.has(ir.entityId)).toBe(true)
    for (const e of entities) {
      for (const rid of e.relatedEntityIds ?? []) expect(entityIds.has(rid)).toBe(true)
    }
  })

  it('每个 result.entityId / clue.entityId 存在', () => {
    const entityIds = new Set(entities.map(e => e.id))
    for (const r of getResults()) if (r.entityId) expect(entityIds.has(r.entityId)).toBe(true)
    for (const c of getClues()) expect(entityIds.has(c.entityId)).toBe(true)
  })

  it('15. URL 页签和筛选刷新后保持', () => {
    const qs = 'category=submission&tab=monitoring&entityType=发电企业&hasActiveClues=1&scenarioCount=2&recordId=ORD-20260802-0003'
    const parsed = parseListParams(new URLSearchParams(qs))
    expect(parsed.category).toBe('submission')
    expect(parsed.tab).toBe('monitoring')
    expect(parsed.entityType).toBe('发电企业')
    expect(parsed.hasActiveClues).toBe('1')
    expect(parsed.scenarioCount).toBe('2')
    expect(parsed.recordId).toBe('ORD-20260802-0003')
  })

  it('16. 返回链接保留来源上下文（D04 页签与筛选）', () => {
    const qs = 'resultId=JR-20260802-0017&entityId=ENT-0001&timeRange=近7天&backTab=market-behavior'
    const parsed = parseListParams(new URLSearchParams(qs))
    expect(parsed.resultId).toBe('JR-20260802-0017')
    expect(parsed.entityId).toBe('ENT-0001')
    expect(parsed.backTab).toBe('market-behavior')
    expect(parsed.timeRange).toBe('近7天')
  })

  it('17. 原型演示操作不修改 fixture', () => {
    const snapshot = JSON.stringify(dataRecords)
    const snapshotEntities = JSON.stringify(entities)
    // 模拟演示中的只读查询
    const list = getDataRecords({ category: '交易申报', entityId: 'ENT-0001' })
    expect(list.length).toBeGreaterThan(0)
    const chains = getEntityRecordChains('ENT-0001')
    expect(chains.length).toBeGreaterThan(0)
    // 只读查询不改写数据
    expect(JSON.stringify(dataRecords)).toBe(snapshot)
    expect(JSON.stringify(entities)).toBe(snapshotEntities)
  })

  it('18. P06 不提供修改或删除原始记录的操作', () => {
    // 选择器模块不导出任何写入型函数
    const exportedNames = Object.keys(selectorsModule)
    for (const name of exportedNames) {
      expect(name).not.toMatch(/^(update|delete|create|save|insert|remove|edit).*Record/i)
      expect(name).not.toMatch(/^(update|delete|create|save).*Entity/i)
    }
    // 数据记录集合保持确定性与只读
    expect(Array.isArray(dataRecords)).toBe(true)
    expect(getDataRecords().length).toBe(dataRecords.length)
  })
})

describe('P06 分类查询', () => {
  it('主体与账号分类可按账号/关系状态查询', () => {
    const accounts = queryEntityAccounts({ relationStatus: '待核实' })
    expect(accounts.length).toBeGreaterThan(0)
    const op = queryEntityAccounts({ accountCode: 'ENT-0001' })
    expect(op.length).toBeGreaterThan(0)
  })

  it('账户筛选联动记录查询（主体与账号分类）', () => {
    const matching = queryEntityAccounts({ entityId: 'ENT-0001' })
    expect(matching.length).toBeGreaterThan(0)
    const records = getDataRecords({ category: '主体与账号', entityId: 'ENT-0001' })
    expect(records.length).toBeGreaterThan(0)
  })

  it('成交与出清记录可追溯交易对手与场景结果', () => {
    const records = getDataRecords({ category: '成交与出清', entityId: 'ENT-0001' })
    expect(records.length).toBeGreaterThan(0)
    const withResult = records.filter(r => r.associatedResultIds.length > 0)
    expect(withResult.length).toBeGreaterThan(0)
  })
})

describe('场景分布与画像一致', () => {
  it('D04 风险监测页签场景分布与结果列表一致', () => {
    const distribution = getEntityScenarioDistribution('ENT-0001', '近7天')
    const formal = getResults({ entityId: 'ENT-0001', resultNature: '正式结果', dateFrom: '2026-07-27T00:00:00+08:00', dateTo: '2026-08-02T23:59:59+08:00' })
    expect(distribution.reduce((a, b) => a + b.resultCount, 0)).toBe(formal.length)
  })

  it('场景分布数量不与风险级别换算', () => {
    const distribution = getEntityScenarioDistribution('ENT-0001')
    for (const d of distribution) {
      expect(String(d.resultCount)).not.toMatch(/风险等级|高风险/)
    }
  })
})

function getEntityByIdSafe(id: string) {
  return entities.find(e => e.id === id)
}
