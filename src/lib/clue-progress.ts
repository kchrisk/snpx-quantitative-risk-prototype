import type { AbnormalBehaviorClue, CluePhaseStatus } from '@/domains/types'

export interface CluePhaseRow {
  phase: string
  status: CluePhaseStatus
  note?: string
}

/**
 * 依据线索当前办理阶段与认定结果，推导五个固定办理阶段的进度状态。
 * 不认定异常的线索允许走“不认定为异常行为 → 办结归档”，不强制进入分类处置。
 */
export function getCluePhaseStatuses(clue: Pick<AbnormalBehaviorClue, 'stage' | 'recognitionResult'>): CluePhaseRow[] {
  const rows: CluePhaseRow[] = []
  rows.push({ phase: '线索形成', status: '已完成' })

  // 事实核实
  if (clue.stage === '待核实') {
    rows.push({ phase: '事实核实', status: '未开始' })
  } else if (clue.stage === '核实中') {
    rows.push({ phase: '事实核实', status: '进行中' })
  } else {
    rows.push({ phase: '事实核实', status: '已完成' })
  }

  const recognized = clue.recognitionResult === '认定为异常行为'
  const notRecognized = clue.recognitionResult === '不认定为异常行为'
  const undecided = clue.recognitionResult === '暂无法认定'

  // 异常行为认定
  if (clue.stage === '待认定') {
    rows.push({ phase: '异常行为认定', status: '进行中', note: '等待形成认定意见' })
  } else if (recognized) {
    rows.push({ phase: '异常行为认定', status: '已完成', note: '认定为异常行为' })
  } else if (notRecognized) {
    rows.push({ phase: '异常行为认定', status: '已完成', note: '不认定为异常行为' })
  } else if (undecided) {
    rows.push({ phase: '异常行为认定', status: '进行中', note: '暂无法认定，待补充核实' })
  } else {
    rows.push({ phase: '异常行为认定', status: '未开始' })
  }

  // 分类处置
  if (notRecognized) {
    rows.push({ phase: '分类处置', status: '不适用', note: '不认定异常，不进入分类处置' })
  } else if (undecided) {
    rows.push({ phase: '分类处置', status: '不适用', note: '暂无法认定，返回补充核实或持续观察' })
  } else if (recognized && ['已认定待处置', '处置中', '已办结'].includes(clue.stage)) {
    rows.push({ phase: '分类处置', status: clue.stage === '已办结' ? '已完成' : '进行中' })
  } else {
    rows.push({ phase: '分类处置', status: '未开始' })
  }

  // 办结归档
  rows.push({ phase: '办结归档', status: clue.stage === '已办结' ? '已完成' : '未开始' })
  return rows
}

/** 认定前检查：关键核实问题是否达到可认定状态 */
export function canEnterRecognition(clue: Pick<AbnormalBehaviorClue, 'stage' | 'verificationTasks'>): boolean {
  const tasks = clue.verificationTasks ?? []
  if (['待认定', '已认定待处置', '处置中', '已办结'].includes(clue.stage)) return true
  if (tasks.length === 0) return false
  // 所有核实问题均已完成（或处于待认定阶段）时可提交认定
  return tasks.every(t => t.status === '已完成')
}

/** 认定前检查摘要 */
export function getRecognitionReadiness(clue: Pick<AbnormalBehaviorClue, 'verificationTasks'>): {
  confirmed: number
  pending: number
  disputed: number
  statementReceived: boolean
} {
  const tasks = clue.verificationTasks ?? []
  const confirmed = tasks.filter(t => t.status === '已完成').length
  const pending = tasks.filter(t => t.status !== '已完成').length
  return {
    confirmed,
    pending,
    disputed: 0,
    statementReceived: Boolean(clue['entityStatement' as keyof typeof clue]),
  }
}
