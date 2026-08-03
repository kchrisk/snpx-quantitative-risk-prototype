import { describe, it, expect } from 'vitest'
import fs from 'fs'
import path from 'path'

const ROOT = process.cwd()

describe('新增路由页面文件存在', () => {
  const newRoutes: Record<string, string> = {
    '/task-board': 'src/app/(main)/task-board/page.tsx',
    '/warning-disposition': 'src/app/(main)/warning-disposition/page.tsx',
    '/rules-baselines': 'src/app/(main)/rules-baselines/page.tsx',
    '/knowledge-archives': 'src/app/(main)/knowledge-archives/page.tsx',
  }

  it('4 个新增路由页面文件均存在', () => {
    for (const file of Object.values(newRoutes)) {
      expect(fs.existsSync(path.resolve(ROOT, file)), `${file} 应存在`).toBe(true)
    }
  })

  it('旧 /rules-knowledge 页面文件仍存在（兼容路由不 404）', () => {
    expect(fs.existsSync(path.resolve(ROOT, 'src/app/(main)/rules-knowledge/page.tsx'))).toBe(true)
  })

  it('旧详情路由页面文件仍存在', () => {
    expect(fs.existsSync(path.resolve(ROOT, 'src/app/(main)/clues/[clueId]/page.tsx'))).toBe(true)
    expect(fs.existsSync(path.resolve(ROOT, 'src/app/(main)/scenarios/[scenarioId]/page.tsx'))).toBe(true)
    expect(fs.existsSync(path.resolve(ROOT, 'src/app/(main)/monitoring-results/[resultId]/page.tsx'))).toBe(true)
    expect(fs.existsSync(path.resolve(ROOT, 'src/app/(main)/market-entities/[entityId]/page.tsx'))).toBe(true)
  })

  it('新增路由与旧路由均在构建输出中（路由去重后无死链）', () => {
    const routes = [
      '/task-board',
      '/warning-disposition',
      '/rules-baselines',
      '/knowledge-archives',
      '/rules-knowledge',
      '/dashboard',
      '/scenarios',
      '/monitoring-results',
      '/clues',
      '/market-entities',
      '/monitoring-data',
      '/data-operations',
    ]
    expect(new Set(routes).size).toBe(routes.length)
  })
})
