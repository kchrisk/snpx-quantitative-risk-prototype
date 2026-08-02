import { describe, it, expect } from 'vitest'
import {
  parseListParams,
  buildListQuery,
  updateParam,
  removeParams,
  toSearchParams,
} from '@/lib/search-params'

describe('parseListParams', () => {
  it('解析合法参数', () => {
    const p = parseListParams(
      new URLSearchParams('timeRange=近7天&scenarioId=R2-S10&resultType=formal&tab=active&keyword=撤回'),
    )
    expect(p.timeRange).toBe('近7天')
    expect(p.scenarioId).toBe('R2-S10')
    expect(p.resultType).toBe('formal')
    expect(p.tab).toBe('active')
    expect(p.keyword).toBe('撤回')
  })

  it('非法枚举回退到默认值（省略）', () => {
    const p = parseListParams(
      new URLSearchParams('ruleStatus=不存在状态&operationStatus=未定义&resultType=invalid&tab=other'),
    )
    expect(p.ruleStatus).toBeUndefined()
    expect(p.operationStatus).toBeUndefined()
    expect(p.resultType).toBeUndefined()
    expect(p.tab).toBeUndefined()
  })

  it('非法筛选值回退默认后不影响其他合法参数', () => {
    const p = parseListParams(new URLSearchParams('scenarioId=R2-S10&judgement=未发现异常&timeRange=近30天'))
    expect(p.scenarioId).toBe('R2-S10')
    expect(p.judgement).toBeUndefined()
    expect(p.timeRange).toBe('近30天')
  })

  it('空值与缺失参数被忽略', () => {
    const p = parseListParams(new URLSearchParams('scenarioId=&keyword='))
    expect(p.scenarioId).toBeUndefined()
    expect(p.keyword).toBeUndefined()
  })

  it('超长自由文本被拒绝', () => {
    const p = parseListParams(new URLSearchParams(`keyword=${'a'.repeat(100)}`))
    expect(p.keyword).toBeUndefined()
  })

  it('刷新后保留的筛选状态可被重新解析', () => {
    const original = new URLSearchParams('timeRange=近30天&riskDomain=交易申报与达成&clueStage=核实中')
    const parsed = parseListParams(original)
    const rebuilt = new URLSearchParams(buildListQuery(parsed).replace(/^\?/, ''))
    expect(parseListParams(rebuilt)).toEqual(parsed)
  })
})

describe('buildListQuery', () => {
  it('只输出非空参数', () => {
    expect(buildListQuery({ scenarioId: 'R2-S10', keyword: undefined })).toBe('?scenarioId=R2-S10')
    expect(buildListQuery({})).toBe('')
  })

  it('tab 与 resultType 正确序列化', () => {
    expect(buildListQuery({ tab: 'closed', resultType: 'trial' })).toBe('?resultType=trial&tab=closed')
  })
})

describe('updateParam / removeParams', () => {
  it('更新单个参数并保留其余参数', () => {
    const cur = new URLSearchParams('scenarioId=R2-S10&resultType=formal')
    const next = new URLSearchParams(updateParam(cur, 'resultType', 'trial').replace(/^\?/, ''))
    expect(next.get('resultType')).toBe('trial')
    expect(next.get('scenarioId')).toBe('R2-S10')
  })

  it('清除参数', () => {
    const cur = new URLSearchParams('scenarioId=R2-S10&keyword=x')
    expect(updateParam(cur, 'keyword', null)).toBe('?scenarioId=R2-S10')
    expect(updateParam(cur, 'keyword', '')).toBe('?scenarioId=R2-S10')
  })

  it('批量删除参数（页签切换时清除不适用参数）', () => {
    const cur = new URLSearchParams('resultType=trial&judgement=试算命中&scenarioId=R2-S03')
    const next = removeParams(cur, ['judgement', 'destination'])
    expect(next).toBe('?resultType=trial&scenarioId=R2-S03')
  })
})

describe('toSearchParams', () => {
  it('构造可复用的查询参数对象', () => {
    const search = toSearchParams({ scenarioId: 'R2-S10', resultType: 'formal', timeRange: '近7天' })
    expect(search.get('scenarioId')).toBe('R2-S10')
    expect(search.get('resultType')).toBe('formal')
    expect(search.get('timeRange')).toBe('近7天')
  })
})
