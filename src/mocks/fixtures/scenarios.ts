import type { MonitoringScenario } from '@/domains/types'

// ============================================================
// 18 Deterministic Monitoring Scenarios
// Reference time: 2026-08-02T18:10:00+08:00
// ID and 中文名称 与 《04_mock_data_contract》 §4 批准的 18 个场景保持一致。
// recentResultCount / activeClueCount 为统计口径，与 results.ts / clues.ts 一致。
// ============================================================

export const scenarios: MonitoringScenario[] = [
  // ---- 申报节奏与撤回调价识别 ----
  {
    id: 'R2-S10',
    name: '关门前频繁撤回并大幅调价',
    riskDomain: '交易申报与达成',
    monitorTarget: '经营主体',
    ruleStatus: '已生效',
    runStatus: '正常',
    description:
      '识别经营主体是否在交易关门前较短时间内多次撤回申报，并在重新申报时进行较大幅度调价。系统记录有关操作事实，判断是否达到正式线索生成条件，并为后续核实提供时间线、价格变化和申报记录。',
    applicableScope: '指定交易活动、申报方向和关门前监测窗口',
    dataUpdateTime: '2026-08-02T18:05:00+08:00',
    recentResultCount: 5,
    activeClueCount: 2,
  },
  {
    id: 'R2-S14',
    name: '标准能量块同周期同时段累计挂单达到专项上限',
    riskDomain: '交易申报与达成',
    monitorTarget: '经营主体',
    ruleStatus: '已生效',
    runStatus: '正常',
    description:
      '监测经营主体在同一交易周期、同一时段对标准能量块的累计挂单是否达到专项数量上限，识别规避专项约束或集中挂单影响市场形成的申报行为。',
    applicableScope: '参与标准能量块交易的所有经营主体',
    dataUpdateTime: '2026-08-02T17:50:00+08:00',
    recentResultCount: 1,
    activeClueCount: 0,
  },
  {
    id: 'R2-S13',
    name: '高频或程序化申报',
    riskDomain: '交易申报与达成',
    monitorTarget: '经营主体/账号',
    ruleStatus: '已生效',
    runStatus: '正常',
    description:
      '识别经营主体或交易账号在短时间内进行高频申报、程序化批量申报等行为，区分人工申报与机器申报特征，判断是否存在试探性报价或干扰价格发现的行为。',
    applicableScope: '参与现货及中长期申报的所有账号',
    dataUpdateTime: '2026-08-02T18:00:00+08:00',
    recentResultCount: 2,
    activeClueCount: 1,
  },
  {
    id: 'R2-S04',
    name: '报价习惯或方式突然改变',
    riskDomain: '交易申报与达成',
    monitorTarget: '经营主体',
    ruleStatus: '已生效',
    runStatus: '正常',
    description:
      '对比经营主体近期报价习惯（时段偏好、价格区间、申报电量）与历史行为模式，识别无合理业务解释的突然改变，为后续核实提供行为变化证据。',
    applicableScope: '参与电能量市场的全部经营主体',
    dataUpdateTime: '2026-08-02T17:40:00+08:00',
    recentResultCount: 2,
    activeClueCount: 0,
  },
  {
    id: 'R2-S05',
    name: '持续以价格上下限申报或中标',
    riskDomain: '交易申报与达成',
    monitorTarget: '经营主体',
    ruleStatus: '已生效',
    runStatus: '正常',
    description:
      '监测经营主体持续以价格上限或下限申报并在较长时间内中标的情况，识别可能的价格夹逼、持留或其他影响出清的申报策略。',
    applicableScope: '参与现货市场的全部经营主体',
    dataUpdateTime: '2026-08-02T17:55:00+08:00',
    recentResultCount: 2,
    activeClueCount: 0,
  },
  // ---- 主体身份与网络关联识别 ----
  {
    id: 'R2-S01',
    name: '违规登录或使用他人账户申报',
    riskDomain: '主体身份与网络关联',
    monitorTarget: '账号/主体',
    ruleStatus: '已生效',
    runStatus: '正常',
    description:
      '识别交易账号被非本人或非授权人员使用进行申报的情况，包括使用他人账户、共享账号、非备案设备登录等，为核实账号归属和申报主体一致性提供依据。',
    applicableScope: '全部交易系统账号及其归属主体',
    dataUpdateTime: '2026-08-02T17:30:00+08:00',
    recentResultCount: 1,
    activeClueCount: 1,
  },
  {
    id: 'R2-S02',
    name: '不同主体通过相同或相近网络设备申报',
    riskDomain: '主体身份与网络关联',
    monitorTarget: '主体组合',
    ruleStatus: '已生效',
    runStatus: '部分受影响',
    description:
      '识别不同市场主体通过相同或相近网络设备、IP地址进行申报的情况。部分账号与主体归属关系尚未确认，当前可识别设备重合事实，但主体溯源能力受限。',
    applicableScope: '全部申报账号及登录设备',
    dataUpdateTime: '2026-08-02T17:20:00+08:00',
    recentResultCount: 1,
    activeClueCount: 0,
  },
  // ---- 多主体趋同与特定对手交易识别 ----
  {
    id: 'R2-S03',
    name: '多主体申报时间、价格和电量高度趋同',
    riskDomain: '交易申报与达成',
    monitorTarget: '主体组合',
    ruleStatus: '待核准',
    runStatus: '正常',
    description:
      '识别多个市场主体在申报时间、十段报价价格和电量曲线上高度趋同的情况。当前规则与阈值仍处于业务评审阶段，仅形成试算结果供业务评审，不生成正式异常行为线索。',
    applicableScope: '全部申报主体的组合关系',
    dataUpdateTime: '2026-08-02T16:00:00+08:00',
    recentResultCount: 4,
    activeClueCount: 0,
  },
  {
    id: 'R2-S12',
    name: '对特定对手异常高价或低价双边申报',
    riskDomain: '交易申报与达成',
    monitorTarget: '经营主体',
    ruleStatus: '已生效',
    runStatus: '正常',
    description:
      '识别经营主体针对特定对手方在双边交易中申报异常高价或低价的行为，结合关联关系和成交结果判断是否存在利益输送或特定对手协同。',
    applicableScope: '参与双边协商交易的全部主体',
    dataUpdateTime: '2026-08-02T18:02:00+08:00',
    recentResultCount: 2,
    activeClueCount: 1,
  },
  {
    id: 'R3-S03',
    name: '关联主体之间高频或异常价格成交',
    riskDomain: '成交与出清',
    monitorTarget: '主体组合',
    ruleStatus: '已生效',
    runStatus: '正常',
    description:
      '识别存在关联关系的市场主体之间高频或异常价格的成交行为，结合股权、人事等关联关系判断是否构成关联交易下的异常成交模式。',
    applicableScope: '存在备案关联关系的市场主体组合',
    dataUpdateTime: '2026-08-02T18:08:00+08:00',
    recentResultCount: 5,
    activeClueCount: 1,
  },
  {
    id: 'R2-S11',
    name: '申报价格持续偏离成交均价',
    riskDomain: '交易申报与达成',
    monitorTarget: '经营主体',
    ruleStatus: '已生效',
    runStatus: '正常',
    description:
      '识别经营主体申报价格持续偏离当期成交均价的情况，区分高报不中、低报抢量等策略特征，判断是否存在影响价格发现或出清结果的申报行为。',
    applicableScope: '参与现货市场申报的全部经营主体',
    dataUpdateTime: '2026-08-02T18:03:00+08:00',
    recentResultCount: 4,
    activeClueCount: 0,
  },
  // ---- 价格偏离与异常成交识别 ----
  {
    id: 'R3-S01',
    name: '主体成交价持续偏离同场市场均价',
    riskDomain: '成交与出清',
    monitorTarget: '经营主体',
    ruleStatus: '已生效',
    runStatus: '暂不可监测',
    description:
      '识别经营主体成交价格持续偏离同场市场均价的情况。由于关键市场参考数据（同场市场均价）延迟，当前暂不可形成可靠监测结果，相关事实进入数据运行监测处理。',
    applicableScope: '参与现货市场的全部成交主体',
    dataUpdateTime: '2026-08-01T18:00:00+08:00',
    recentResultCount: 2,
    activeClueCount: 0,
  },
  {
    id: 'R3-S02',
    name: '拆分标的后高卖低买',
    riskDomain: '成交与出清',
    monitorTarget: '经营主体',
    ruleStatus: '已生效',
    runStatus: '正常',
    description:
      '识别经营主体将同一批电量拆分标的后在不同时段或市场高卖低买的行为，判断是否存在规避约束或利用时段价差套利的行为模式。',
    applicableScope: '参与多时段或多市场交易的全部主体',
    dataUpdateTime: '2026-08-02T16:30:00+08:00',
    recentResultCount: 3,
    activeClueCount: 1,
  },
  {
    id: 'R3-S08',
    name: '高买低卖或大额异常交易',
    riskDomain: '成交与出清',
    monitorTarget: '经营主体',
    ruleStatus: '已生效',
    runStatus: '正常',
    description:
      '识别经营主体在同一交易日或相邻时段高价买入、低价卖出，或单笔大额成交明显偏离市场水平的行为。当前正式规则已生效用于正式监测；对口径细化仍保留候选试算供业务评审。',
    applicableScope: '参与现货及双边交易的全部主体',
    dataUpdateTime: '2026-08-02T16:10:00+08:00',
    recentResultCount: 2,
    activeClueCount: 1,
  },
  // ---- 撤单及出清影响识别 ----
  {
    id: 'R3-S07',
    name: '大比例撤单并可能影响出清结果',
    riskDomain: '成交与出清',
    monitorTarget: '经营主体',
    ruleStatus: '已生效',
    runStatus: '部分受影响',
    description:
      '识别经营主体大比例撤回申报并可能影响出清结果的行为。当前部分出清结果数据缺失，撤单影响的专业核查受限，但仍可形成撤单事实类结果。',
    applicableScope: '参与现货市场申报的全部经营主体',
    dataUpdateTime: '2026-08-02T15:40:00+08:00',
    recentResultCount: 1,
    activeClueCount: 0,
  },
  // ---- 技术访问与系统安全识别 ----
  {
    id: 'R6-S04',
    name: '非授权访问、数据篡改与网络攻击',
    riskDomain: '技术访问与系统安全',
    monitorTarget: '账号/接口',
    ruleStatus: '已生效',
    runStatus: '正常',
    description:
      '识别交易系统的非授权登录、越权访问、数据篡改迹象及网络攻击行为，覆盖异常IP、异常时段登录和批量数据操作等模式。',
    applicableScope: '全部交易系统账号、接口及数据通道',
    dataUpdateTime: '2026-08-02T17:45:00+08:00',
    recentResultCount: 4,
    activeClueCount: 2,
  },
  {
    id: 'R6-S05',
    name: '高频查询、越权查询与自动化访问',
    riskDomain: '技术访问与系统安全',
    monitorTarget: '账号/接口',
    ruleStatus: '已生效',
    runStatus: '正常',
    description:
      '识别接口凭证或账号在短时间内的超高频查询、权限范围外请求以及未匹配授权任务的自动化访问行为，区分已备案自动任务与可疑自动化访问。',
    applicableScope: '全部交易接口、凭证及自动化任务',
    dataUpdateTime: '2026-08-02T18:04:00+08:00',
    recentResultCount: 5,
    activeClueCount: 3,
  },
  {
    id: 'R6-S06',
    name: '其他影响交易系统安全的异常事件',
    riskDomain: '技术访问与系统安全',
    monitorTarget: '系统/账号',
    ruleStatus: '未启用',
    runStatus: '正常',
    description:
      '兜底监测其他可能影响交易系统安全的异常事件。当前场景规则尚未正式启用，暂不参与正式监测，仅作预留。',
    applicableScope: '其他暂未归入专项场景的系统安全事件',
    dataUpdateTime: '2026-08-02T10:00:00+08:00',
    recentResultCount: 0,
    activeClueCount: 0,
  },
]
