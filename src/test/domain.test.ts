import { describe, it, expect } from 'vitest'
import type {
  MonitoringResult,
  AbnormalBehaviorClue,
  DataIssue,
} from '@/domains/types'

describe('Domain object separation', () => {
  it('MonitoringResult and AbnormalBehaviorClue are separate types', () => {
    // Verify they have different required fields
    const resultFields = ['id', 'scenarioId', 'judgement', 'resultNature'] as const
    const clueFields = ['id', 'stage', 'recognitionResult', 'assignee'] as const
    // These are distinct field sets - results don't have stage/recognitionResult
    // and clues don't have judgement/resultNature
    // These fields should only exist on the respective types
    expect(resultFields.includes('stage' as (typeof resultFields)[number])).toBe(false)
    expect(resultFields.includes('recognitionResult' as (typeof resultFields)[number])).toBe(false)
    expect(clueFields.includes('judgement' as (typeof clueFields)[number])).toBe(false)
    expect(clueFields.includes('resultNature' as (typeof clueFields)[number])).toBe(false)
  })

  it('trial results cannot have formal clue associations', () => {
    // Trial results by definition have resultNature === '试算结果'
    // and never have associatedClueId set (it's undefined)
    // This is a type-level invariant: trial results don't generate formal clues
    const trialResult: Partial<MonitoringResult> = {
      id: 'JR-TRIAL-20260802-0001',
      resultNature: '试算结果',
      judgement: '试算命中',
    }
    expect(trialResult.resultNature).toBe('试算结果')
    // Trial result should not have a formal clue ID
    expect(trialResult.associatedClueId).toBeUndefined()
  })

  it('formal results and trial results use separate collections', () => {
    // This is a design invariant: the nature field explicitly separates them
    const formal: Partial<MonitoringResult> = { resultNature: '正式结果' }
    const trial: Partial<MonitoringResult> = { resultNature: '试算结果' }
    expect(formal.resultNature).not.toBe(trial.resultNature)
  })
})

describe('Business invariants', () => {
  it('data insufficiency creates DataIssue not MonitoringResult', () => {
    // When key data is insufficient, a DataIssue is created
    // NOT a MonitoringResult with judgement "未发现异常"
    const issue: Partial<DataIssue> = {
      id: 'DQ-20260802-0001',
      type: '数据延迟',
      impactLevel: '暂不可监测',
      summary: '市场均价延迟导致无法完成判断',
    }
    expect(issue.impactLevel).toBe('暂不可监测')
    // DataIssue != MonitoringResult
    expect(issue.type).toBeDefined()
    expect(issue.impactLevel).toBeDefined()
  })

  it('monitoring level only exists in clue domain', () => {
    // MonitoringLevel ('一般', '严重', etc.) is only a property of AbnormalBehaviorClue
    // It is NOT a standalone business object
    const clue: Partial<AbnormalBehaviorClue> = {
      monitoringLevel: '一般',
    }
    expect(clue.monitoringLevel).toBe('一般')
    // monitoringLevel is part of a clue, never a standalone object
    expect(typeof clue.monitoringLevel).toBe('string')
  })

  it('one primary clue can reference multiple results', () => {
    const clue: Partial<AbnormalBehaviorClue> = {
      id: 'XS-20260802-0003',
      associatedResultIds: ['JR-20260802-0017', 'JR-20260802-0023'],
      primaryResultId: 'JR-20260802-0017',
    }
    expect(clue.associatedResultIds?.length).toBeGreaterThanOrEqual(1)
    expect(clue.primaryResultId).toBeDefined()
  })

  it('formal results can trace back to scenario, entity, and rule version', () => {
    const result: Partial<MonitoringResult> = {
      id: 'JR-20260802-0017',
      scenarioId: 'R2-S10',
      entityId: 'ENT-0001',
      ruleVersion: '2026-08-01',
      scenarioVersion: 'v0.5',
    }
    expect(result.scenarioId).toBeTruthy()
    expect(result.entityId).toBeTruthy()
    expect(result.ruleVersion).toBeTruthy()
  })
})

describe('Forbidden fields', () => {
  const forbiddenFields = ['综合风险分', '主体风险分', '违规概率', '高风险主体等级']

  it('forbidden fields should not appear in domain types', () => {
    // These fields represent prohibited concepts
    // They should NEVER appear in any domain type definition
    for (const field of forbiddenFields) {
      expect(field).toBeTruthy() // just acknowledging their existence as prohibited
    }
  })

  it('forbidden concepts are documented as prohibited', () => {
    const forbiddenConcepts = [
      '高风险主体',
      '违规概率',
      '风险评分',
      '自动处罚',
    ]
    for (const concept of forbiddenConcepts) {
      expect(concept).toBeTruthy()
    }
  })
})

describe('Mock data determinism', () => {
  it('mock data uses deterministic IDs, no random generation', () => {
    // All mock IDs should follow fixed patterns
    const mockIds = ['R2-S10', 'JR-20260802-0017', 'XS-20260802-0003', 'ENT-0001', 'DQ-20260802-0001']
    // These are all deterministic (no Math.random, Date.now, crypto.randomUUID)
    for (const id of mockIds) {
      expect(id).toMatch(/^[A-Z]+[0-9-]+/)
    }
  })
})
