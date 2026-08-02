import type { DataIssue } from '@/domains/types'

// ============================================================
// 8 Deterministic Data Issues
// Reference time: 2026-08-02T18:10:00+08:00
// Format: DQ-20260802-NNNN
// affectedScenarioIds 与 18 个批准场景一致。
// 关键数据不足时形成数据问题，不形成“未发现异常”结果。
// ============================================================

export const dataIssues: DataIssue[] = [
  // ---- DQ-20260802-0001: 市场均价延迟, R3-S01 暂不可监测 ----
  {
    id: 'DQ-20260802-0001',
    discoveryTime: '2026-08-01T18:30:00+08:00',
    summary: '8月1日同场市场均价数据延迟到达，R3-S01 场景当前暂不可监测。',
    type: '数据延迟',
    impactLevel: '暂不可监测',
    status: '处理中',
    affectedScenarioIds: ['R3-S01'],
    affectedResultIds: [],
    affectedClueIds: [],
    assignee: '数据运维组-刘强',
    latestProgress: '已联系交易中心数据接口团队排查原因，疑似当日交易量较大导致数据处理队列积压。预计8月2日20:00前恢复。',
    startTime: '2026-08-01T18:30:00+08:00',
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
  },

  // ---- DQ-20260802-0002: 账号未关联主体 ----
  {
    id: 'DQ-20260802-0002',
    discoveryTime: '2026-08-02T08:00:00+08:00',
    summary: '部分交易系统账号与市场主体关联关系未确认，影响监测对象追溯。',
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
      '其他已完整关联的账号不受影响，R2-S10、R2-S11 等申报类场景正常。',
    processingHistory: [
      {
        time: '2026-08-02T08:00:00+08:00',
        action: '数据质量检查发现',
        result: '3个账号缺少实体关联',
      },
    ],
  },

  // ---- DQ-20260802-0003: 十段报价不完整 ----
  {
    id: 'DQ-20260802-0003',
    discoveryTime: '2026-08-02T09:30:00+08:00',
    summary: '部分发电企业在日前申报中十段报价不完整（仅申报6-8段），影响趋同分析和出清计算。',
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
      '其他按要求完成十段申报的企业不受影响。',
    processingHistory: [
      {
        time: '2026-08-02T09:30:00+08:00',
        action: '申报截止后自动检查',
        result: '发现5家企业十段申报不完整',
      },
    ],
  },

  // ---- DQ-20260802-0004: 历史成交数据修正 ----
  {
    id: 'DQ-20260802-0004',
    discoveryTime: '2026-08-02T11:00:00+08:00',
    summary: '7月28-31日部分成交数据需修正，涉及多条监测结果需重算、1条线索需复核。',
    type: '数据修正',
    impactLevel: '部分受影响',
    status: '待业务复核',
    affectedScenarioIds: ['R3-S03', 'R3-S08'],
    affectedResultIds: ['JR-20260802-0019', 'JR-20260802-0020'],
    affectedClueIds: ['XS-20260802-0006'],
    assignee: '数据分析组-陈丽',
    latestProgress:
      '数据修正方案已确定：修正4天共128条成交记录的成交量数据。已有1条线索（XS-20260802-0006，已认定异常）基于修正前数据，需业务复核是否受影响。',
    startTime: '2026-08-02T11:00:00+08:00',
    affectedEntityCount: 8,
    affectedTradeActivity: '7月28日-31日日前市场成交与出清结果',
    impactDescription:
      '涉及多条正式监测结果需要基于修正后数据重新计算。已认定异常的线索 XS-20260802-0006 的调查依据了原始数据，需复核修正后结论是否一致。',
    noImpactDescription:
      '8月的数据不受影响，R2 与 R6 场景的数据源不涉及本次修正。',
    processingHistory: [
      {
        time: '2026-08-02T11:00:00+08:00',
        action: '交易中心通知数据修正',
        result: '确认需修正7月28-31日128条成交记录',
      },
      {
        time: '2026-08-02T11:30:00+08:00',
        action: '评估监测系统影响',
        result: '确认多条结果需重算、1条线索需复核',
      },
      {
        time: '2026-08-02T14:00:00+08:00',
        action: '制定修正方案',
        result: '方案已确定，等待数据修正完成后触发重算',
      },
    ],
  },

  // ---- DQ-20260802-0005: 试算计算失败 ----
  {
    id: 'DQ-20260802-0005',
    discoveryTime: '2026-08-02T16:00:00+08:00',
    summary: 'R2-S03 场景的候选规则试算模块因参数配置错误导致部分计算失败。',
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
  },

  // ---- DQ-20260802-0006: 已恢复并完成重算 (historical) ----
  {
    id: 'DQ-20260802-0006',
    discoveryTime: '2026-07-30T10:00:00+08:00',
    summary: '7月28日日前市场申报数据与出清数据不一致问题已解决，相关监测结果已完成重算。',
    type: '数据冲突',
    impactLevel: '部分受影响',
    status: '已完成',
    affectedScenarioIds: ['R2-S10', 'R2-S11'],
    affectedResultIds: ['JR-20260802-0004'],
    affectedClueIds: [],
    assignee: '数据分析组-陈丽',
    latestProgress: '数据冲突已于7月31日解决，受影响结果已重算并替换原始版本。',
    startTime: '2026-07-30T10:00:00+08:00',
    endTime: '2026-08-01T14:00:00+08:00',
    affectedEntityCount: 3,
    affectedTradeActivity: '7月28日日前市场申报与出清数据',
    impactDescription:
      '原因为交易系统与出清系统数据同步出现时间窗口重叠，导致部分申报数据版本不一致。已通过数据同步机制优化解决。',
    noImpactDescription: '无其他影响。',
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
    ],
  },

  // ---- DQ-20260802-0007: 规则运行异常（待核准场景正式规则未发布）----
  {
    id: 'DQ-20260802-0007',
    discoveryTime: '2026-08-02T06:00:00+08:00',
    summary: 'R2-S03 场景正式规则尚未发布，当前仅有候选规则试算，需加速规则审核流程。',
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
      '省内其他监测场景不受影响。',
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
  },
]
