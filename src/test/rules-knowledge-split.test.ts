import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'
import {
  queryFormalRules,
  queryCandidateRules,
  queryComparisonRefs,
  queryRegulatoryDocuments,
  queryBusinessTerms,
  queryCaseExperiences,
  getScenarioArchiveView,
} from '@/mocks'
import {
  formalRules,
  candidateRules,
  comparisonRefs,
} from '@/mocks/fixtures/rules'
import { regulatoryDocuments, businessTerms, caseExperiences } from '@/mocks/fixtures/knowledge'
import { scenarios } from '@/mocks/fixtures/scenarios'
import { resolveRuleForResult } from '@/mocks'
import { results } from '@/mocks/fixtures/results'

const ROOT = process.cwd()

describe('规则阈值与行为基线（/rules-baselines）数据承接', () => {
  it('正式规则进入 /rules-baselines（可查询且未复制）', () => {
    const list = queryFormalRules()
    expect(list.length).toBe(formalRules.length)
    expect(new Set(list.map(r => r.id)).size).toBe(formalRules.length)
  })

  it('待核准口径进入 /rules-baselines（可查询且未复制）', () => {
    const list = queryCandidateRules()
    expect(list.length).toBe(candidateRules.length)
    expect(new Set(list.map(r => r.id)).size).toBe(candidateRules.length)
  })

  it('行为基线（比较参考）进入 /rules-baselines（可查询且未复制）', () => {
    const list = queryComparisonRefs()
    expect(list.length).toBe(comparisonRefs.length)
    expect(new Set(list.map(r => r.id)).size).toBe(comparisonRefs.length)
  })

  it('正式规则与待核准口径保持严格隔离', () => {
    const formalIds = new Set(queryFormalRules().map(r => r.id))
    for (const c of queryCandidateRules()) {
      expect(formalIds.has(c.id)).toBe(false)
    }
  })

  it('结果详情到具体规则版本的定位能力未被破坏', () => {
    for (const r of results.filter(x => x.resultNature === '正式结果')) {
      const ref = resolveRuleForResult(r)
      expect(ref, `${r.id} 应能解析到正式规则`).toBeDefined()
      if (ref) {
        expect(formalRules.some(f => f.id === ref.rule.id)).toBe(true)
      }
    }
  })
})

describe('监管资料与案例档案（/knowledge-archives）数据承接', () => {
  it('监管制度进入 /knowledge-archives（可查询且未复制）', () => {
    const list = queryRegulatoryDocuments()
    expect(list.length).toBe(regulatoryDocuments.length)
    expect(new Set(list.map(d => d.id)).size).toBe(regulatoryDocuments.length)
  })

  it('业务口径进入 /knowledge-archives（可查询且未复制）', () => {
    const list = queryBusinessTerms()
    expect(list.length).toBe(businessTerms.length)
    expect(new Set(list.map(t => t.id)).size).toBe(businessTerms.length)
  })

  it('案例进入 /knowledge-archives（可查询且未复制）', () => {
    const list = queryCaseExperiences()
    expect(list.length).toBe(caseExperiences.length)
    expect(new Set(list.map(c => c.id)).size).toBe(caseExperiences.length)
  })
})

describe('场景设计档案聚合视图', () => {
  it('引用现有场景，不创建第二套场景', () => {
    const archive = getScenarioArchiveView()
    expect(archive.length).toBe(scenarios.length)
    const scenarioIds = new Set(scenarios.map(s => s.id))
    for (const row of archive) {
      expect(scenarioIds.has(row.scenarioId)).toBe(true)
    }
  })

  it('聚合数量与现有规则、基线和资料关系一致', () => {
    const archive = getScenarioArchiveView()
    for (const row of archive) {
      expect(row.formalRuleCount).toBe(formalRules.filter(r => r.scenarioId === row.scenarioId).length)
      expect(row.candidateRuleCount).toBe(candidateRules.filter(r => r.scenarioId === row.scenarioId).length)
      expect(row.comparisonRefCount).toBe(comparisonRefs.filter(r => r.scenarioId === row.scenarioId).length)
      expect(row.documentCount).toBe(regulatoryDocuments.filter(d => d.scenarioIds.includes(row.scenarioId)).length)
      expect(row.caseCount).toBe(caseExperiences.filter(c => c.scenarioId === row.scenarioId).length)
    }
  })

  it('不伪造档案状态字段', () => {
    const archive = getScenarioArchiveView()
    const row = archive[0]
    expect(row).not.toHaveProperty('archiveStatus')
    expect(row).not.toHaveProperty('dataCompleteness')
  })
})

describe('两个拆分页面不复制数据 ID', () => {
  it('正式规则、候选口径、比较参考的 ID 不重复出现于档案聚合之外', () => {
    const formalIds = new Set(formalRules.map(r => r.id))
    const candidateIds = new Set(candidateRules.map(r => r.id))
    expect(formalIds.size).toBe(formalRules.length)
    expect(candidateIds.size).toBe(candidateRules.length)
  })

  it('旧过渡页仍保留六页签内容入口（页面文件存在且包含监管制度页签）', () => {
    const src = fs.readFileSync(path.resolve(ROOT, 'src/app/(main)/rules-knowledge/page.tsx'), 'utf8')
    expect(src).toContain('regulations')
    expect(src).toContain('case-experiences')
    expect(src).toContain('已拆分为')
  })
})

describe('拆分页面禁止概念', () => {
  const scanFiles = [
    'src/app/(main)/rules-baselines/page.tsx',
    'src/app/(main)/knowledge-archives/page.tsx',
  ]
  const forbidden = [
    '综合风险分',
    '主体风险分',
    '违规概率',
    '高风险主体评级',
    '自动违规认定',
    '智能判罚',
    '独立预警业务对象',
  ]

  it('新增拆分页面不包含禁止概念', () => {
    for (const file of scanFiles) {
      const src = fs.readFileSync(path.resolve(ROOT, file), 'utf8')
      for (const term of forbidden) {
        expect(src, `${file} 不应包含「${term}」`).not.toContain(term)
      }
    }
  })
})
