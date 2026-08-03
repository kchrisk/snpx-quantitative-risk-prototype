/* eslint-disable @typescript-eslint/no-require-imports */
// 最终验收内容提取脚本：从真实运行页面提取逐页渲染事实，
// 用于支撑视觉验收结论（页面正式名称、第一屏内容、关键状态、核心数字、唯一主操作）。
// 用法：node scripts/verify-round-final-content.cjs <BASE> [outJsonPath]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')

const BASE = process.argv[2] || 'http://127.0.0.1:3000'
const OUT_JSON = process.argv[3] || 'docs/implementation/evidence/round-4/rendered-content.json'

const PAGES = [
  { path: '/dashboard', name: '风险监测驾驶舱' },
  { path: '/task-board', name: '业务办理看板' },
  { path: '/market-entities', name: '重点主体监测' },
  { path: '/scenarios', name: '风险场景目录' },
  { path: '/monitoring-results', name: '风险监测结果' },
  { path: '/clues', name: '线索工作台' },
  { path: '/warning-disposition', name: '预警处置' },
  { path: '/monitoring-data?category=settlement', name: '监测数据（结算数据页签）' },
  { path: '/data-operations', name: '数据运行监测' },
  { path: '/rules-baselines', name: '规则阈值与行为基线' },
  { path: '/knowledge-archives?tab=scenario-archives', name: '监管资料与案例档案（场景设计档案页签）' },
  { path: '/scenarios/R2-S10', name: '风险监测场景详情' },
  { path: '/monitoring-results/JR-20260802-0017?ws=rules', name: '风险监测结果详情（规则与来源）' },
  { path: '/clues/XS-20260802-0006', name: '异常行为线索详情（已认定待处置）' },
  { path: '/market-entities/ENT-0001', name: '市场主体详情' },
  { path: '/rules-knowledge', name: '规则与知识（兼容页）' },
]

async function main() {
  const browser = await chromium.launch({
    executablePath: 'C:/Users/lkk20/AppData/Local/ms-playwright/chromium-1223/chrome-win64/chrome.exe',
  })
  const results = []
  for (const p of PAGES) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    await page.goto(`${BASE}${p.path}`, { waitUntil: 'networkidle', timeout: 30000 })
    await page.waitForTimeout(600)
    const data = await page.evaluate(() => {
      const main = document.querySelector('main') || document.body
      const text = main ? main.innerText : ''
      const h1 = document.querySelector('h1')?.textContent?.trim() ?? ''
      const trs = Array.from(document.querySelectorAll('main table tbody tr')).length
      const cards = Array.from(document.querySelectorAll('main [class*="card"], main [class*="Card"]')).length
      // 第一屏（视口内）文本，用于判断首屏密度
      const firstScreen = text.split('\n').filter(l => l.trim()).slice(0, 24).join(' | ')
      return { h1, textLen: text.length, rows: trs, cards, firstScreen }
    })
    results.push({ ...p, ...data })
    await page.close()
  }
  await browser.close()
  fs.mkdirSync(path.dirname(path.resolve(OUT_JSON)), { recursive: true })
  fs.writeFileSync(OUT_JSON, JSON.stringify(results, null, 2))
  for (const r of results) {
    console.log(`\n=== ${r.name} (${r.path}) ===`)
    console.log(`  H1: ${r.h1}`)
    console.log(`  textLen=${r.textLen} tableRows=${r.rows} cards=${r.cards}`)
    console.log(`  首屏前段: ${r.firstScreen.slice(0, 200)}`)
  }
  console.log(`\nSaved: ${OUT_JSON}`)
}

main().catch((e) => { console.error('SCRIPT ERROR:', e); process.exit(2) })
