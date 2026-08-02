import type { DataIssue } from '@/domains/types'

// ============================================================
// 8 Deterministic Data Issues
// Reference time: 2026-08-02T18:10:00+08:00
// Format: DQ-20260802-NNNN
// ============================================================

export const dataIssues: DataIssue[] = [
  // ---- DQ-20260802-0001: 市场均价延迟, R3-S01 affected ----
  {
    id: 'DQ-20260802-0001',
    discoveryTime: '2026-08-01T18:30:00+08:00',
    summary: '8月1日市场均价数据延迟到达，影响R3场景多个结果的计算。',
    type: '数据延迟',
    impactLevel: '暂不可监测',
    status: '处理中',
    affectedScenarioIds: ['R3-S01', 'R3-S02'],
    affectedResultIds: ['JR-20260802-0019', 'JR-20260802-0010'],
    affectedClueIds: [],
    assignee: '数据运维组-刘强',
    latestProgress: '已联系交易中心数据接口团队排查原因，疑似当日交易量较大导致数据处理队列积压。预计8月2日20:00前恢复。',
    startTime: '2026-08-01T18:30:00+08:00',
    affectedEntityCount: 15,
    affectedTradeActivity: '8月1日日前市场均价与节点LMP计算',
    impactDescription:
      'R3-S01场景（市场出清价格异常波动监测）因缺少当日完整均价数据，暂不可进行有效监测。R3-S02场景部分受影响，使用前日同期数据替代计算，监测结论的时效性和准确性受限。',
    noImpactDescription:
      'R2场景（交易申报类）和R4场景（系统安全类）的数据源不依赖于市场均价数据，不受本次延迟影响。',
    processingHistory: [
      {
        time: '2026-08-01T18:30:00+08:00',
        action: '自动检测发现',
        result: '数据同步延迟告警触发',
      },
      {
        time: '2026-08-01T18:35:00+08:00',
        action: '人工确认影响范围',
        result: '确认影响R3-S01、R3-S02两个场景',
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
    affectedScenarioIds: ['R4-S01', 'R5-S01', 'R5-S02'],
    affectedResultIds: ['JR-20260802-0020'],
    affectedClueIds: [],
    assignee: '注册管理组-王芳',
    latestProgress: '已识别3个未关联账号，等待企业确认账号归属。',
    startTime: '2026-08-02T08:00:00+08:00',
    affectedEntityCount: 3,
    impactDescription:
      '3个交易系统活跃账号无法关联到具体的市场主体，相关监测结果的monitorObject字段无法准确填充实体信息，影响R4-S01场景中对非授权访问的溯源能力和R5场景的关联分析。',
    noImpactDescription:
      '其他已完整关联的账号不受影响，R2、R3、R6场景正常。',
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
    summary: '部分发电企业在日前申报中十段报价不完整（仅申报6-8段），影响出清计算和监测。',
    type: '数据不完整',
    impactLevel: '部分受影响',
    status: '待确认影响',
    affectedScenarioIds: ['R2-S10', 'R3-S03', 'R3-S04'],
    affectedResultIds: [],
    affectedClueIds: [],
    assignee: '市场运营组-张明',
    latestProgress: '已确认涉及5家发电企业，申报截止后无法补报，需评估影响程度。',
    startTime: '2026-08-02T09:30:00+08:00',
    affectedEntityCount: 5,
    affectedTradeActivity: '8月2日日前市场申报',
    impactDescription:
      '5家发电企业仅申报了6-8段报价（要求10段），可能导致出清计算使用默认高价填充缺失段，影响监测的准确性和可比性。R2-S10和R3-S03的监测结论中需注明申报不完整。',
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

  // ---- DQ-20260802-0004: 历史成交数据修正 (6 results to recalc, 1 clue to review) ----
  {
    id: 'DQ-20260802-0004',
    discoveryTime: '2026-08-02T11:00:00+08:00',
    summary: '7月28-31日部分成交数据需修正，涉及6条监测结果需重算、1条线索需复核。',
    type: '数据修正',
    impactLevel: '部分受影响',
    status: '待业务复核',
    affectedScenarioIds: ['R3-S03', 'R3-S04'],
    affectedResultIds: [
      'JR-20260728-0008',
      'JR-20260729-0010',
      'JR-20260730-0012',
      'JR-20260731-0015',
      'JR-20260731-0016',
      'JR-20260731-0017',
    ],
    affectedClueIds: ['XS-20260802-0006'],
    assignee: '数据分析组-陈丽',
    latestProgress:
      '数据修正方案已确定：修正4天共128条成交记录的成交量数据。监测系统需在数据修正完成后触发重算流程。已有1条线索（XS-20260802-0006，已认定异常）基于修正前数据分析，需业务复核是否受影响。',
    startTime: '2026-08-02T11:00:00+08:00',
    affectedEntityCount: 8,
    affectedTradeActivity: '7月28日-31日日前市场出清结果',
    impactDescription:
      '涉及6条正式监测结果需要基于修正后数据重新计算，其中4条可能改变判定结论。1条已认定异常的线索（XS-20260802-0006）的调查分析依据了原始数据，需复核修正后结论是否一致。',
    noImpactDescription:
      '8月的数据不受影响，其他场景（R2、R4、R5、R6）的数据源不涉及本次修正。',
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
        time: '2026-08-02T14:00:00+08:00',
        action: '制定修正方案',
        result: '方案已确定，等待数据修正完成后触发重算',
      },
    ],
  },

  // ---- DQ-20260802-0005: 场景计算失败 ----
  {
    id: 'DQ-20260802-0005',
    discoveryTime: '2026-08-02T16:00:00+08:00',
    summary: 'R6-S02场景（辅助服务市场异常监测）的正式规则计算模块因参数配置错误导致部分计算失败。',
    type: '计算失败',
    impactLevel: '部分受影响',
    status: '处理中',
    affectedScenarioIds: ['R6-S02'],
    affectedResultIds: [],
    affectedClueIds: [],
    assignee: '技术运维组-杨光',
    latestProgress: '已定位到计算模块参数配置错误——辅助服务分类代码映射表未更新。技术团队正在修复并验证。',
    startTime: '2026-08-02T16:00:00+08:00',
    affectedEntityCount: 5,
    affectedTradeActivity: '辅助服务申报与出清计算',
    impactDescription:
      'R6-S02的正式规则计算因辅助服务分类代码映射表版本过期，导致部分服务类型的申报数据无法正确识别和计算。5家参与辅助服务市场的主体的监测计算受影响（调频和备用服务类型分类异常）。',
    noImpactDescription:
      '候选规则的试算（JR-TRIAL-*）使用独立计算通道不受影响。其他场景正常。',
    processingHistory: [
      {
        time: '2026-08-02T16:00:00+08:00',
        action: '计算任务执行',
        result: '部分计算任务失败，日志显示分类代码映射错误',
      },
      {
        time: '2026-08-02T16:15:00+08:00',
        action: '技术团队定位问题',
        result: '确认辅助服务分类代码映射表需更新',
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
    affectedScenarioIds: ['R2-S10', 'R3-S04'],
    affectedResultIds: ['JR-20260728-0004', 'JR-20260728-0005', 'JR-20260728-0006'],
    affectedClueIds: [],
    assignee: '数据分析组-陈丽',
    latestProgress: '数据冲突已于7月31日解决，3条受影响结果已于8月1日完成重算并替换原始版本。',
    startTime: '2026-07-30T10:00:00+08:00',
    endTime: '2026-08-01T14:00:00+08:00',
    affectedEntityCount: 3,
    affectedTradeActivity: '7月28日日前市场申报与出清数据',
    impactDescription:
      '原因为交易系统与出清系统的数据同步出现时间窗口重叠问题，导致部分申报数据的最终版本与出清使用的版本不一致。已通过数据同步机制优化解决。',
    noImpactDescription: '无其他影响。',
    processingHistory: [
      {
        time: '2026-07-30T10:00:00+08:00',
        action: '数据质量检查发现不一致',
        result: '3条结果标记为数据冲突',
      },
      {
        time: '2026-07-30T14:00:00+08:00',
        action: '排查数据源',
        result: '确认同步窗口重叠导致数据版本不一致',
      },
      {
        time: '2026-07-31T10:00:00+08:00',
        action: '修复同步机制并重新同步',
        result: '数据恢复一致',
      },
      {
        time: '2026-07-31T16:00:00+08:00',
        action: '触发重算',
        result: '3条结果进入重算队列',
      },
      {
        time: '2026-08-01T14:00:00+08:00',
        action: '重算完成并替换',
        result: '重算结果已替换原始版本，数据质量恢复',
      },
    ],
  },

  // ---- DQ-20260802-0007: 规则运行异常 ----
  {
    id: 'DQ-20260802-0007',
    discoveryTime: '2026-08-02T06:00:00+08:00',
    summary: 'R5-S03场景（新型经营主体参与行为监测）正式规则尚未发布，当前仅有候选规则运行，需加速规则审核流程。',
    type: '规则运行异常',
    impactLevel: '待确认影响',
    status: '待处理',
    affectedScenarioIds: ['R5-S03'],
    affectedResultIds: [],
    affectedClueIds: [],
    assignee: '规则管理组-赵琳',
    latestProgress: '候选规则试算结果已生成9条（JR-TRIAL-*），等待业务评审。正式规则预计8月中旬完成审核。',
    startTime: '2026-08-02T06:00:00+08:00',
    affectedEntityCount: 6,
    impactDescription:
      'R5-S03场景目前仅有候选规则进行试算，无法生成正式监测结果，对该场景的正式监测能力尚未建立。6家新型经营主体（储能、虚拟电厂、聚合商）暂时缺乏正式的异常行为监测覆盖。',
    noImpactDescription:
      '候选规则的试算结果可作为参考，对R2、R3、R4场景无影响。',
    processingHistory: [
      {
        time: '2026-08-02T06:00:00+08:00',
        action: '规则运行检查',
        result: 'R5-S03正式规则缺失，仅候选规则运行',
      },
    ],
  },

  // ---- DQ-20260802-0008: 数据缺失（省间数据）----
  {
    id: 'DQ-20260802-0008',
    discoveryTime: '2026-08-02T12:00:00+08:00',
    summary: '跨省跨区交易的部分省间数据进行同步中断，导致R5-S04场景部分核验功能受限。',
    type: '数据缺失',
    impactLevel: '部分受影响',
    status: '处理中',
    affectedScenarioIds: ['R5-S04'],
    affectedResultIds: ['JR-20260802-0031'],
    affectedClueIds: ['XS-20260802-0010'],
    assignee: '数据运维组-刘强',
    latestProgress: '省间数据同步通道于8月1日晚间中断，已联系国调中心协调恢复。临时使用缓存数据支撑基本核验。',
    startTime: '2026-08-01T22:00:00+08:00',
    affectedEntityCount: 12,
    affectedTradeActivity: '跨省跨区交易身份核验',
    impactDescription:
      '缺少甘肃、山西等省外市场主体的最新注册信息，无法完成R5-S04的两省数据交叉核验，6个跨省交易主体身份核验受限。已超期的线索XS-20260802-0010也因此延迟。',
    noImpactDescription:
      '省内监测场景不受影响，跨省交易可继续但缺少核验保障。',
    processingHistory: [
      {
        time: '2026-08-01T22:00:00+08:00',
        action: '自动检测发现',
        result: '省间数据同步中断告警',
      },
      {
        time: '2026-08-02T08:00:00+08:00',
        action: '联系国调中心',
        result: '确认通道中断，正在恢复中',
      },
    ],
  },
]
