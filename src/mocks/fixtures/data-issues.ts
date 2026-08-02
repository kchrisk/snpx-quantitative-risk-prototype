import type { DataIssue } from '@/domains/types'

// ============================================================
// 8 Deterministic Data Issues
// Reference time: 2026-08-02T18:10:00+08:00
// Format: DQ-20260802-NNNN
// affectedScenarioIds 与 18 个批准场景一致。
// 关键数据不足时形成数据问题，不形成“未发现异常”结果。
// 同一根因影响多个场景时只建立一项主问题，通过 affectedScenarioIds 表示影响范围。
// status='已完成' 的才属于历史问题；其余为当前问题。
// 仅技术接口恢复不能进入历史已完成（必须同时完成 恢复→重算→业务复核）。
// ============================================================

export const dataIssues: DataIssue[] = [
  // ---- DQ-20260802-0001: 市场均价延迟, R3-S01 暂不可监测 ----
  {
    id: 'DQ-20260802-0001',
    discoveryTime: '2026-08-01T18:30:00+08:00',
    summary: '8月1日同场市场均价数据延迟到达，R3-S01 场景当前暂不可监测，价格偏离判断暂无法完成。',
    type: '数据延迟',
    impactLevel: '暂不可监测',
    status: '处理中',
    affectedScenarioIds: ['R3-S01'],
    affectedResultIds: [],
    affectedClueIds: [],
    assignee: '数据运维组-刘强',
    latestProgress: '已联系交易中心数据接口团队排查原因，疑似当日交易量较大导致数据处理队列积压。预计8月2日20:00前恢复。',
    startTime: '2026-08-01T18:30:00+08:00',
    expectedResolutionTime: '2026-08-02T20:00:00+08:00',
    affectedEntityCount: 15,
    affectedTradeActivity: '8月1日同场市场均价计算',
    impactDescription:
      'R3-S01 场景（主体成交价持续偏离同场市场均价）因缺少当日同场市场均价数据，当前无法完成偏离度判断，受影响时间范围内不形成新的正式结果。',
    noImpactDescription:
      'R2 场景（交易申报类）与 R6 场景（系统安全类）的数据源不依赖同场市场均价，不受本次延迟影响。R3-S01 数据延迟前已形成的结果仍可查看。',
    processingHistory: [
      {
        time: '2026-08-01T18:30:00+08:00',
        action: '自动检测发现',
        result: '数据同步延迟告警触发',
      },
      {
        time: '2026-08-01T18:35:00+08:00',
        action: '人工确认影响范围',
        result: '确认影响 R3-S01 场景',
      },
      {
        time: '2026-08-02T09:00:00+08:00',
        action: '联系数据源排查',
        result: '数据接口团队确认原因，正在加速处理队列',
      },
    ],
    dataCategory: '市场运行参考',
    pendingResultCount: 24,
    scenarioImpacts: [
      {
        scenarioId: 'R3-S01',
        affectedJudgement: '偏离幅度、连续偏离天数',
        stillAvailable: '主体成交价统计、成交电量与交易时间',
      },
    ],
    technicalInfo: {
      来源接口: '现货市场出清结果接口',
      数据表或任务名称: 'DWD_MKT_CLEAR_AVG / 出清均价日汇总任务',
      错误代码: 'API_TIMEOUT（数据源侧排队积压）',
      执行批次: 'BATCH-20260801-1810',
      技术处理记录: '已联系数据源团队，等待补传后重新汇总。',
    },
  },

  // ---- DQ-20260802-0002: 账号未关联主体 ----
  {
    id: 'DQ-20260802-0002',
    discoveryTime: '2026-08-02T08:00:00+08:00',
    summary: '部分交易系统账号与市场主体关联关系未确认，相关访问和申报行为无法按主体归集。',
    type: '关系未关联',
    impactLevel: '部分受影响',
    status: '待处理',
    affectedScenarioIds: ['R6-S04', 'R6-S05', 'R2-S02'],
    affectedResultIds: [],
    affectedClueIds: [],
    assignee: '注册管理组-王芳',
    latestProgress: '已识别3个未关联账号，等待企业确认账号归属。',
    startTime: '2026-08-02T08:00:00+08:00',
    affectedEntityCount: 3,
    impactDescription:
      '3个活跃账号无法关联到具体市场主体，影响 R6-S04 对非授权访问的溯源、R6-S05 对越权查询的对象识别以及 R2-S02 对相同网络设备申报的主体确认。',
    noImpactDescription:
      '其他已完整关联的账号不受影响，R2-S10、R2-S11 等申报类场景正常。按账号维度仍可查询具体访问与申报记录。',
    processingHistory: [
      {
        time: '2026-08-02T08:00:00+08:00',
        action: '数据质量检查发现',
        result: '3个账号缺少实体关联',
      },
    ],
    dataCategory: '主体与账号',
    scenarioImpacts: [
      {
        scenarioId: 'R6-S04',
        affectedJudgement: '非授权访问的溯源归属',
        stillAvailable: '访问日志按账号查看',
      },
      {
        scenarioId: 'R6-S05',
        affectedJudgement: '越权查询的对象识别',
        stillAvailable: '访问频率与时段统计',
      },
      {
        scenarioId: 'R2-S02',
        affectedJudgement: '相同或相近网络设备申报的主体确认',
        stillAvailable: '公网网络地址重合分析',
      },
    ],
    technicalInfo: {
      来源接口: '主体注册与账号备案接口',
      数据表或任务名称: 'DIM_ACCOUNT_ENTITY_REL',
      错误代码: '—',
      执行批次: 'BATCH-20260802-0800',
      技术处理记录: '需企业提供账号归属确认材料后完成关联。',
    },
  },

  // ---- DQ-20260802-0003: 十段报价不完整 ----
  {
    id: 'DQ-20260802-0003',
    discoveryTime: '2026-08-02T09:30:00+08:00',
    summary: '部分发电企业日前申报十段报价不完整（仅申报6-8段），影响趋同分析和相关场景结论完整性。',
    type: '数据不完整',
    impactLevel: '部分受影响',
    status: '待确认影响',
    affectedScenarioIds: ['R2-S03', 'R2-S10', 'R3-S03'],
    affectedResultIds: [],
    affectedClueIds: [],
    assignee: '市场运营组-张明',
    latestProgress: '已确认涉及5家发电企业，申报截止后无法补报，需评估影响程度。',
    startTime: '2026-08-02T09:30:00+08:00',
    affectedEntityCount: 5,
    affectedTradeActivity: '8月2日日前市场申报',
    impactDescription:
      '5家发电企业仅申报了6-8段报价（要求10段）。R2-S03 的多主体趋同试算可能因报价段不完整产生偏差，R2-S10 和 R3-S03 的监测结论中需注明申报不完整。',
    noImpactDescription:
      '其他按要求完成十段申报的企业不受影响。已申报的报价段仍可用于比较。',
    processingHistory: [
      {
        time: '2026-08-02T09:30:00+08:00',
        action: '申报截止后自动检查',
        result: '发现5家企业十段申报不完整',
      },
    ],
    dataCategory: '交易申报',
    scenarioImpacts: [
      {
        scenarioId: 'R2-S03',
        affectedJudgement: '多主体申报趋同试算完整性',
        stillAvailable: '已完成十段报价主体之间的比较',
      },
      {
        scenarioId: 'R2-S10',
        affectedJudgement: '涉及企业撤回与调价结论的完整性',
        stillAvailable: '其他完成申报企业的监测',
      },
      {
        scenarioId: 'R3-S03',
        affectedJudgement: '关联成交价差判断中报价背景的完整性',
        stillAvailable: '其他关联组合的成交判断',
      },
    ],
    technicalInfo: {
      来源接口: '日前申报接口',
      数据表或任务名称: 'ODS_SUBMIT_10SEG',
      错误代码: '—',
      执行批次: 'BATCH-20260802-0930',
      技术处理记录: '申报截止后无法补报，按现有报价段参与计算并在结论中标注。',
    },
  },

  // ---- DQ-20260802-0004: 历史成交数据修正 ----
  {
    id: 'DQ-20260802-0004',
    discoveryTime: '2026-08-02T11:00:00+08:00',
    summary: '来源系统修正7月28-31日成交记录，6条风险监测结果待重算，1条在办线索需复核成交电量。',
    type: '数据修正',
    impactLevel: '部分受影响',
    status: '已恢复待重算',
    affectedScenarioIds: ['R3-S03', 'R3-S08'],
    affectedResultIds: [
      'JR-20260802-0011',
      'JR-20260802-0012',
      'JR-20260802-0013',
      'JR-20260802-0034',
      'JR-20260802-0035',
      'JR-20260802-0014',
    ],
    affectedClueIds: ['XS-20260802-0014'],
    assignee: '数据分析组-陈丽',
    latestProgress:
      '修正数据已到位并完成影响范围确认，6条关联结果等待重新计算。在办线索 XS-20260802-0014（R3-S08）基于成交记录核实，需重新核对成交电量。',
    startTime: '2026-08-02T11:00:00+08:00',
    affectedEntityCount: 8,
    affectedTradeActivity: '7月28日-31日日前市场成交与出清结果',
    impactDescription:
      '来源系统修正7月28-31日共128条成交记录的成交电量，涉及 R3-S03（关联成交）与 R3-S08（高买低卖）共6条正式风险监测结果，基于修正前数据重新计算后可更新。其中 JR-20260802-0014 已生成异常行为线索 XS-20260802-0014，需复核成交电量和影响程度。',
    noImpactDescription:
      '8月数据不受影响，R2 与 R6 场景的数据源不涉及本次修正。修正仅涉及成交电量字段，不改变主体身份、账号归属或访问记录。',
    processingHistory: [
      {
        time: '2026-08-02T11:00:00+08:00',
        action: '交易中心通知数据修正',
        result: '确认需修正7月28-31日128条成交记录',
      },
      {
        time: '2026-08-02T11:30:00+08:00',
        action: '评估监测系统影响',
        result: '确认6条结果需重算、1条线索需复核',
      },
      {
        time: '2026-08-02T15:00:00+08:00',
        action: '修正数据到位，确认恢复范围',
        result: '数据已恢复，等待触发重新计算',
      },
    ],
    dataCategory: '成交与出清',
    scenarioImpacts: [
      {
        scenarioId: 'R3-S03',
        affectedJudgement: '关联成交笔数与成交价差判断',
        stillAvailable: '修正后数据到位后即可重算',
      },
      {
        scenarioId: 'R3-S08',
        affectedJudgement: '高买低卖账面差额判断',
        stillAvailable: '扣除合理成本后的可解释性分析',
      },
    ],
    resultImpacts: [
      {
        resultId: 'JR-20260802-0011',
        impactType: '关键数值变化，需要生成新版本',
        originalJudgement: '留存结果',
        currentImpact: '关联成交笔数与平均价差基于修正前成交电量计算，需按修正后数据重算并生成新版本。',
        hasRecalculated: false,
        needsBusinessReview: true,
      },
      {
        resultId: 'JR-20260802-0012',
        impactType: '关键数值变化，需要生成新版本',
        originalJudgement: '关注结果',
        currentImpact: '峰段6笔成交的价格一致性基于修正前数据，需复核修正后是否仍成立。',
        hasRecalculated: false,
        needsBusinessReview: true,
      },
      {
        resultId: 'JR-20260802-0013',
        impactType: '已形成但辅助说明变化',
        originalJudgement: '关注结果',
        currentImpact: '成交价差8%基于修正前成交电量，修正后辅助说明需更新。',
        hasRecalculated: false,
        needsBusinessReview: false,
      },
      {
        resultId: 'JR-20260802-0034',
        impactType: '已形成但辅助说明变化',
        originalJudgement: '留存结果',
        currentImpact: '成交笔数与价差统计需按修正后数据更新辅助说明。',
        hasRecalculated: false,
        needsBusinessReview: false,
      },
      {
        resultId: 'JR-20260802-0035',
        impactType: '已形成但辅助说明变化',
        originalJudgement: '留存结果',
        currentImpact: '月内关联成交统计需按修正后数据更新。',
        hasRecalculated: false,
        needsBusinessReview: false,
      },
      {
        resultId: 'JR-20260802-0014',
        impactType: '已生成线索，需要重新核实',
        originalJudgement: '关注结果',
        currentImpact: '该结果已生成异常行为线索 XS-20260802-0014，成交电量修正后需复核账面差额与影响程度。',
        hasRecalculated: false,
        needsBusinessReview: true,
      },
    ],
    clueImpacts: [
      {
        clueId: 'XS-20260802-0014',
        affectedFacts: '买卖价差（账面差额 55元/MWh）基于成交记录，需按修正后成交电量重新核对。',
        impactLevel: '部分受影响',
        needsPause: false,
        needsReverify: true,
        processingStatus: '待重新核实',
      },
    ],
    recovery: {
      dataRestored: true,
      recalcDone: false,
      businessReviewDone: false,
      restoreTime: '2026-08-02T15:00:00+08:00',
    },
    technicalInfo: {
      来源接口: '交易中心成交数据修正接口',
      数据表或任务名称: 'ODS_TRADE_RESULT',
      错误代码: '—',
      执行批次: 'CORRECT-20260802-001',
      技术处理记录: '128条成交记录成交电量字段已按修正方案覆盖，等待触发重算任务。',
    },
  },

  // ---- DQ-20260802-0005: 试算计算失败 ----
  {
    id: 'DQ-20260802-0005',
    discoveryTime: '2026-08-02T16:00:00+08:00',
    summary: 'R2-S03 场景的候选规则试算模块因参数配置错误导致部分计算失败，部分试算结果延迟。',
    type: '计算失败',
    impactLevel: '部分受影响',
    status: '处理中',
    affectedScenarioIds: ['R2-S03'],
    affectedResultIds: [],
    affectedClueIds: [],
    assignee: '技术运维组-杨光',
    latestProgress: '已定位到试算模块参数配置错误，技术团队正在修复并验证。',
    startTime: '2026-08-02T16:00:00+08:00',
    affectedEntityCount: 5,
    affectedTradeActivity: '多主体趋同试算',
    impactDescription:
      'R2-S03 的部分趋同试算任务失败，受影响主体组合的试算结果延迟，暂不影响已完成的试算结果。',
    noImpactDescription:
      'R2-S03 尚未启用正式规则，本次仅影响试算通道，不影响正式结果。',
    processingHistory: [
      {
        time: '2026-08-02T16:00:00+08:00',
        action: '试算任务执行',
        result: '部分试算任务失败',
      },
      {
        time: '2026-08-02T16:15:00+08:00',
        action: '技术团队定位问题',
        result: '确认候选参数配置需更新',
      },
    ],
    dataCategory: '计算任务',
    scenarioImpacts: [
      {
        scenarioId: 'R2-S03',
        affectedJudgement: '多主体趋同试算结果',
        stillAvailable: '已完成部分试算结果仍可查看',
      },
    ],
    technicalInfo: {
      来源接口: '试算引擎任务调度',
      数据表或任务名称: 'TRIAL_ENGINE_JOB',
      错误代码: 'JOB_PARAM_INVALID',
      执行批次: 'TRIAL-20260802-1600',
      技术处理记录: '候选规则 CR-R2S03-001 参数配置错误，修复后需重新提交失败任务。',
    },
  },

  // ---- DQ-20260802-0006: 已恢复并完成重算 (historical) ----
  {
    id: 'DQ-20260802-0006',
    discoveryTime: '2026-07-30T10:00:00+08:00',
    summary: '7月28日日前市场申报数据与出清数据不一致问题已解决，相关监测结果已完成重算并完成业务复核。',
    type: '数据冲突',
    impactLevel: '部分受影响',
    status: '已完成',
    affectedScenarioIds: ['R2-S10', 'R2-S11'],
    affectedResultIds: ['JR-20260802-0004'],
    affectedClueIds: [],
    assignee: '数据分析组-陈丽',
    latestProgress: '数据冲突已于7月31日解决，受影响结果已重算并替换原始版本，8月1日完成业务复核。',
    startTime: '2026-07-30T10:00:00+08:00',
    endTime: '2026-08-01T14:00:00+08:00',
    affectedEntityCount: 3,
    affectedTradeActivity: '7月28日日前市场申报与出清数据',
    impactDescription:
      '原因为交易系统与出清系统数据同步出现时间窗口重叠，导致部分申报数据版本不一致。已通过数据同步机制优化解决，重算后结果已替换原始版本。',
    noImpactDescription: '不影响其他时段数据，重算后判断结果未发生变化。',
    processingHistory: [
      {
        time: '2026-07-30T10:00:00+08:00',
        action: '数据质量检查发现不一致',
        result: '相关结果标记为数据冲突',
      },
      {
        time: '2026-07-31T10:00:00+08:00',
        action: '修复同步机制并重新同步',
        result: '数据恢复一致',
      },
      {
        time: '2026-08-01T14:00:00+08:00',
        action: '重算完成并替换',
        result: '重算结果已替换原始版本，数据质量恢复',
      },
      {
        time: '2026-08-01T16:00:00+08:00',
        action: '业务复核确认',
        result: '重算后判断结果未变化，业务影响处理完成',
      },
    ],
    dataCategory: '交易申报',
    resultImpacts: [
      {
        resultId: 'JR-20260802-0004',
        impactType: '判断结果变化',
        originalJudgement: '关注结果',
        currentImpact: '申报与出清数据不一致，重算后判断结果保持关注结果不变。',
        hasRecalculated: true,
        recalculatedJudgement: '关注结果',
        needsBusinessReview: true,
      },
    ],
    recovery: {
      dataRestored: true,
      recalcDone: true,
      businessReviewDone: true,
      restoreTime: '2026-07-31T10:00:00+08:00',
      recalcTime: '2026-08-01T14:00:00+08:00',
      reviewTime: '2026-08-01T16:00:00+08:00',
    },
    technicalInfo: {
      来源接口: '申报与出清同步任务',
      数据表或任务名称: 'ODS_SUBMIT / ODS_CLEAR',
      错误代码: '—',
      执行批次: 'BATCH-20260728',
      技术处理记录: '同步时间窗口重叠导致，已优化为串行同步。',
    },
  },

  // ---- DQ-20260802-0007: 规则运行异常（待核准场景正式规则未发布）----
  {
    id: 'DQ-20260802-0007',
    discoveryTime: '2026-08-02T06:00:00+08:00',
    summary: 'R2-S03 场景正式规则尚未发布，当前仅有候选规则试算，无法形成正式监测结果。',
    type: '规则运行异常',
    impactLevel: '待确认影响',
    status: '待处理',
    affectedScenarioIds: ['R2-S03'],
    affectedResultIds: [],
    affectedClueIds: [],
    assignee: '规则管理组-赵琳',
    latestProgress: '候选规则试算结果已生成，等待业务评审。正式规则预计8月中旬完成审核。',
    startTime: '2026-08-02T06:00:00+08:00',
    affectedEntityCount: 6,
    impactDescription:
      'R2-S03 场景目前仅有候选规则进行试算，无法生成正式监测结果，对多主体趋同行为的正式监测能力尚未建立。',
    noImpactDescription:
      '候选规则的试算结果可作为业务评审参考，不影响其他已生效场景。',
    processingHistory: [
      {
        time: '2026-08-02T06:00:00+08:00',
        action: '规则运行检查',
        result: 'R2-S03 正式规则缺失，仅候选规则运行',
      },
    ],
    dataCategory: '规则运行',
    scenarioImpacts: [
      {
        scenarioId: 'R2-S03',
        affectedJudgement: '多主体趋同的正式监测结果',
        stillAvailable: '候选规则试算结果（仅供评审）',
      },
    ],
    technicalInfo: {
      来源接口: '规则运行引擎',
      数据表或任务名称: 'RULE_REGISTRY',
      错误代码: 'RULE_NOT_EFFECTIVE',
      执行批次: '—',
      技术处理记录: '等待正式规则审核与发布，不属于数据恢复问题。',
    },
  },

  // ---- DQ-20260802-0008: 数据缺失（账号归属与跨主体关联）----
  {
    id: 'DQ-20260802-0008',
    discoveryTime: '2026-08-02T12:00:00+08:00',
    summary: '部分跨主体网络设备关联数据同步中断，导致 R2-S02 场景部分判断受限。',
    type: '数据缺失',
    impactLevel: '部分受影响',
    status: '处理中',
    affectedScenarioIds: ['R2-S02'],
    affectedResultIds: ['JR-20260802-0049'],
    affectedClueIds: [],
    assignee: '数据运维组-刘强',
    latestProgress: '网络设备关联数据同步通道异常，已联系运维协调恢复。',
    startTime: '2026-08-01T22:00:00+08:00',
    affectedEntityCount: 12,
    affectedTradeActivity: '相同或相近网络设备申报识别',
    impactDescription:
      '缺少部分设备-账号-主体关联数据，R2-S02 无法完成全部主体组合的设备重合确认，已确认的部分仍可形成结果。',
    noImpactDescription:
      '省内其他监测场景不受影响。账号登录时间、申报记录和公网网络地址查询仍可用。',
    processingHistory: [
      {
        time: '2026-08-01T22:00:00+08:00',
        action: '自动检测发现',
        result: '设备关联数据同步中断告警',
      },
      {
        time: '2026-08-02T08:00:00+08:00',
        action: '联系运维排查',
        result: '确认通道中断，正在恢复中',
      },
    ],
    dataCategory: '主体与账号',
    scenarioImpacts: [
      {
        scenarioId: 'R2-S02',
        affectedJudgement: '跨主体设备重合确认',
        stillAvailable: '已确认部分设备关系、公网地址重合分析',
      },
    ],
    resultImpacts: [
      {
        resultId: 'JR-20260802-0049',
        impactType: '已形成但辅助说明变化',
        originalJudgement: '关注结果',
        currentImpact: '相同出口IP申报结果基于部分设备关联数据，设备关联恢复后需补充确认辅助说明。',
        hasRecalculated: false,
        needsBusinessReview: false,
      },
    ],
    technicalInfo: {
      来源接口: '网络设备关联数据同步接口',
      数据表或任务名称: 'DIM_DEVICE_ENTITY_REL',
      错误代码: 'SYNC_CHANNEL_BROKEN',
      执行批次: 'BATCH-20260801-2200',
      技术处理记录: '同步通道中断，联系运维恢复中。',
    },
  },
]
