/* eslint-disable @typescript-eslint/no-require-imports */
// ============================================================
// 最终验收浏览器脚本：核验 15 个主要页面 + 1 个兼容页面
// - 记录 HTTP 状态（404 检测）
// - 记录 console error / pageerror / React warning / Hydration
// - 记录资源加载失败
// - 核验页面标题
// - 核验横向溢出
// - 以 1440x900 全页截图保存证据（docs/implementation/evidence/round-4/）
// - 以 1920x1080 对 11 个二级入口页做溢出复检
// 用法：node scripts/verify-round-final-browser.cjs <BASE> <outDir> [viewport]
//   BASE   : 例如 http://127.0.0.1:3010
//   outDir : 例如 docs/implementation/evidence/round-4
// ============================================================
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')

const BASE = process.argv[2] || 'http://127.0.0.1:3010'
const OUT_DIR = process.argv[3] || 'docs/implementation/evidence/round-4'
const LABEL = process.argv[4] || 'default'

const PAGES = [
  { path: '/dashboard', title: '风险监测驾驶舱', shot: 'dashboard-final.png' },
  { path: '/task-board', title: '业务办理看板', shot: 'task-board-final.png' },
  { path: '/market-entities', title: '重点主体监测', shot: 'market-entities-final.png' },
  { path: '/scenarios', title: '风险场景目录', shot: 'scenarios-final.png' },
  { path: '/monitoring-results', title: '风险监测结果', shot: 'monitoring-results-final.png' },
  { path: '/clues', title: '线索工作台', shot: 'clues-final.png' },
  { path: '/warning-disposition', title: '预警处置', shot: 'warning-disposition-final.png' },
  { path: '/monitoring-data?category=settlement', title: '监测数据', shot: 'monitoring-data-final.png' },
  { path: '/data-operations', title: '数据运行监测', shot: 'data-operations-final.png' },
  { path: '/rules-baselines', title: '规则阈值与行为基线', shot: 'rules-baselines-final.png' },
  { path: '/knowledge-archives?tab=scenario-archives', title: '监管资料与案例档案', shot: 'knowledge-archives-final.png' },
  { path: '/scenarios/R2-S10', title: 'R2-S10', shot: 'scenario-detail-final.png' },
  { path: '/monitoring-results/JR-20260802-0017?ws=rules', title: 'JR-20260802-0017', shot: 'result-detail-final.png' },
  { path: '/clues/XS-20260802-0006', title: 'XS-20260802-0006', shot: 'clue-detail-final.png' },
  { path: '/market-entities/ENT-0001', title: 'ENT-0001', shot: 'entity-detail-final.png' },
  { path: '/rules-knowledge', title: '规则与知识', shot: 'rules-knowledge-compatibility-final.png' },
]

// 11 个二级入口页在 1920x1080 复检溢出
const WIDE_CHECK = [
  '/dashboard', '/task-board', '/market-entities', '/scenarios', '/monitoring-results',
  '/clues', '/warning-disposition', '/monitoring-data', '/data-operations',
  '/rules-baselines', '/knowledge-archives',
]

// 无头浏览器对 next dev 的 HMR WebSocket 握手失败属于自动化环境特有现象，不作为代码缺陷。
// 归类逻辑：webpack-hmr / WebSocket 握手失败 → hmr-ws（自动化伪信号）。
function classifyTxt(t) {
  if (/hydrat/i.test(t)) return 'hydration'
  if (/_next\/webpack-hmr|WebSocket.*handshake|ERR_INVALID_HTTP_RESPONSE/.test(t)) return 'hmr-ws'
  return 'console'
}

async function collectPageErrors(page) {
  const errors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') errors.push({ type: msg.type(), text: msg.text() })
  })
  page.on('pageerror', (err) => errors.push({ type: 'pageerror', text: `${err.message}` }))
  page.on('requestfailed', (req) => {
    const f = req.failure()
    const url = req.url()
    // Next.js App Router 预取 RSC 载荷被浏览器取消（ERR_ABORTED）是正常行为，不是资源失败。
    if (/_rsc=/.test(url) || (f && /ERR_ABORTED/.test(f.errorText))) {
      errors.push({ type: 'prefetch', text: `${url} -> ${f ? f.errorText : 'aborted'}` })
    } else {
      errors.push({ type: 'requestfailed', text: `${url} -> ${f ? f.errorText : 'failed'}` })
    }
  })
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push({ type: 'http', text: `${res.status()} ${res.url()}` })
  })
  return errors
}

async function main() {
  fs.mkdirSync(path.resolve(OUT_DIR), { recursive: true })
  const browser = await chromium.launch({
    executablePath: 'C:/Users/lkk20/AppData/Local/ms-playwright/chromium-1223/chrome-win64/chrome.exe',
  })
  const summary = []
  let failures = 0

  // ---- 1440x900：16 页逐页验收 + 全页截图 ----
  for (const p of PAGES) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors = await collectPageErrors(page)
    const resp = await page.goto(`${BASE}${p.path}`, { waitUntil: 'networkidle', timeout: 30000 })
    await page.waitForTimeout(700)
    const status = resp ? resp.status() : 0
    const bodyText = await page.evaluate(() => document.body.innerText)
    const hasTitle = bodyText.includes(p.title)
    const layout = await page.evaluate(() => ({
      clientW: document.documentElement.clientWidth,
      scrollW: document.documentElement.scrollWidth,
      scrollH: document.documentElement.scrollHeight,
    }))
    const hOverflow = layout.scrollW > layout.clientW + 2
    const hydration = errors.filter(e => classifyTxt(e.text) === 'hydration' || /hydrat/i.test(e.text))
    const hmrWs = errors.filter(e => classifyTxt(e.text) === 'hmr-ws').length
    const consoleErrors = errors.filter(e =>
      e.type === 'pageerror' || (e.type === 'error' && classifyTxt(e.text) === 'console'))
    const reactWarnings = errors.filter(e =>
      e.type === 'warning' && classifyTxt(e.text) === 'console')
    const prefetchAborts = errors.filter(e => e.type === 'prefetch').length
    const resourceFail = errors.filter(e => e.type === 'requestfailed' || e.type === 'http')
    const ok = status === 200 && hasTitle && consoleErrors.length === 0 && !hOverflow && hydration.length === 0
    if (!ok) failures += 1
    await page.screenshot({ path: path.join(OUT_DIR, p.shot), fullPage: true })
    const row = {
      path: p.path, shot: p.shot, status, title: hasTitle ? 'ok' : 'MISSING',
      overflow: hOverflow, hydration: hydration.length, consoleErrors: consoleErrors.length,
      reactWarnings: reactWarnings.length, resourceFail: resourceFail.length, hmrWs, prefetchAborts,
    }
    summary.push(row)
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${p.path}  status=${status} title=${hasTitle ? 'ok' : 'MISSING'} overflow=${hOverflow} hydration=${hydration.length} consoleErr=${consoleErrors.length} warn=${reactWarnings.length} resFail=${resourceFail.length} hmrWs=${hmrWs} prefetch=${prefetchAborts}`)
    if (!ok) {
      if (consoleErrors.length) console.log(`      console: ${consoleErrors.slice(0, 4).map(e => e.text.slice(0, 160)).join(' | ')}`)
      if (resourceFail.length) console.log(`      resource: ${resourceFail.slice(0, 4).map(e => e.text.slice(0, 160)).join(' | ')}`)
      if (hOverflow) console.log(`      overflow: scrollW=${layout.scrollW} clientW=${layout.clientW}`)
    }
    if (reactWarnings.length) console.log(`      warn: ${reactWarnings.slice(0, 3).map(e => e.text.slice(0, 160)).join(' | ')}`)
    await page.close()
  }

  // ---- 1920x1080：11 个二级入口页溢出复检 ----
  for (const p of WIDE_CHECK) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
    await collectPageErrors(page)
    await page.goto(`${BASE}${p}`, { waitUntil: 'networkidle', timeout: 30000 })
    await page.waitForTimeout(500)
    const layout = await page.evaluate(() => ({
      clientW: document.documentElement.clientWidth,
      scrollW: document.documentElement.scrollWidth,
    }))
    const ok = layout.scrollW <= layout.clientW + 2
    if (!ok) failures += 1
    console.log(`${ok ? 'PASS' : 'FAIL'}  [1920x1080] ${p}  overflow=${!ok ? 'YES' : 'no'}`)
    await page.close()
  }

  await browser.close()

  console.log('\n==== FINAL RESULT ====')
  for (const r of summary) console.log(`${r.status === 200 ? 'OK' : 'BAD'}  ${r.path}  -> ${r.shot}`)
  console.log(`TOTAL PAGES: ${summary.length}, FAILURES: ${failures}, LABEL: ${LABEL}`)
  console.log('SUMMARY_JSON=' + JSON.stringify(summary))
  process.exit(failures === 0 ? 0 : 1)
}

main().catch((e) => { console.error('SCRIPT ERROR:', e); process.exit(2) })
