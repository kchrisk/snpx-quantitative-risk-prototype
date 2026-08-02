/** Page definitions mapped to route paths and approved page specs */
export const PAGE_DEFINITIONS = {
  '/dashboard': {
    id: 'P01',
    name: '风险监测驾驶舱',
    spec: 'P01 风险监测驾驶舱｜低保真产品设计稿 v0.1.md',
  },
  '/scenarios': {
    id: 'P02',
    name: '风险监测场景',
    spec: 'P02 风险监测场景｜低保真产品设计稿 v0.1.md',
  },
  '/scenarios/[scenarioId]': {
    id: 'D01',
    name: '风险监测场景详情',
    spec: 'D01 风险监测场景详情｜低保真产品设计稿 v0.1.md',
  },
  '/monitoring-results': {
    id: 'P03',
    name: '风险监测结果',
    spec: 'P03 风险监测结果｜低保真产品设计稿 v0.1.md',
  },
  '/monitoring-results/[resultId]': {
    id: 'D02',
    name: '风险监测结果详情',
    spec: 'D02 风险监测结果详情｜低保真产品设计稿 v0.1.md',
  },
  '/clues': {
    id: 'P04',
    name: '异常行为线索',
    spec: 'P04 异常行为线索｜低保真产品设计稿 v0.1.md',
  },
  '/clues/[clueId]': {
    id: 'D03',
    name: '异常行为线索详情',
    spec: 'D03 异常行为线索详情｜低保真产品设计稿 v0.1.md',
  },
  '/market-entities': {
    id: 'P05',
    name: '市场主体画像',
    spec: 'P05 市场主体画像｜低保真产品设计稿 v0.1.md',
  },
  '/market-entities/[entityId]': {
    id: 'D04',
    name: '市场主体详情',
    spec: 'D04 市场主体详情｜低保真产品设计稿 v0.1.md',
  },
  '/monitoring-data': {
    id: 'P06',
    name: '监测数据',
    spec: 'P06 监测数据｜低保真产品设计稿 v0.1.md',
  },
  '/data-operations': {
    id: 'P07',
    name: '数据运行监测',
    spec: 'P07 数据运行监测｜低保真产品设计稿 v0.1.md',
  },
  '/rules-knowledge': {
    id: 'P08',
    name: '规则与知识',
    spec: 'P08 规则与知识｜低保真产品设计稿 v0.1.md',
  },
} as const

export const APPROVED_PAGE_IDS = [
  'P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07', 'P08',
  'D01', 'D02', 'D03', 'D04',
] as const
