/* eslint-disable @typescript-eslint/no-require-imports */
// Round-1 browser acceptance: walks the 11 nav entries + old route + detail routes,
// records console errors, verifies page titles, and takes screenshots.
// Uses the system Playwright from the npx cache; no project dependency added.
const { chromium } = require('playwright')

const BASE = 'http://127.0.0.1:3010'

const CHECKS = [
  { path: '/dashboard', expect: '风险监测驾驶舱', group: '综合监测' },
  { path: '/task-board', expect: '业务办理看板', group: '综合监测' },
  { path: '/market-entities', expect: '重点主体监测', group: '综合监测' },
  { path: '/scenarios', expect: '风险场景目录', group: '风险识别' },
  { path: '/monitoring-results', expect: '风险监测结果', group: '风险识别' },
  { path: '/clues', expect: '线索工作台', group: '线索预警' },
  { path: '/warning-disposition', expect: '预警处置', group: '线索预警' },
  { path: '/monitoring-data', expect: '监测数据', group: '数据运行' },
  { path: '/data-operations', expect: '数据运行监测', group: '数据运行' },
  { path: '/rules-baselines', expect: '规则阈值与行为基线', group: '规则知识' },
  { path: '/knowledge-archives', expect: '监管资料与案例档案', group: '规则知识' },
  { path: '/rules-knowledge', expect: '规则与知识', group: null },
  { path: '/clues/XS-20260802-0006', expect: 'XS-20260802-0006', group: '线索预警' },
  { path: '/scenarios/R2-S10', expect: 'R2-S10', group: '风险识别' },
]

async function main() {
  const browser = await chromium.launch({
    executablePath: 'C:/Users/lkk20/AppData/Local/ms-playwright/chromium-1223/chrome-win64/chrome.exe',
  })
  let failures = 0
  for (const c of CHECKS) {
    const page = await browser.newPage()
    const consoleErrors = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${err.message}`))
    const resp = await page.goto(`${BASE}${c.path}`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(600)
    const status = resp ? resp.status() : 0
    const bodyText = await page.evaluate(() => document.body.innerText)
    const hasTitle = bodyText.includes(c.expect)
    // Nav highlight: the active nav link should be an <a> whose text matches and is highlighted
    let activeChild = null
    if (c.group) {
      activeChild = await page.evaluate((g) => {
        const navLinks = Array.from(document.querySelectorAll('aside nav a, aside a'))
        const active = navLinks.filter((a) => {
          const text = (a.textContent || '').trim()
          const cls = a.className || ''
          return text === g || cls.includes('border-blue-400') || cls.includes('bg-slate-800 text-white')
        })
        return active.map((a) => (a.textContent || '').trim()).filter(Boolean)
      }, c.expect)
    }
    const ok = status === 200 && hasTitle && consoleErrors.length === 0
    if (!ok) failures += 1
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${c.path}  status=${status} title=${hasTitle ? 'ok' : 'MISSING'} consoleErrors=${consoleErrors.length}${consoleErrors.length ? ' -> ' + consoleErrors.join(' | ') : ''}`)
    if (c.group && activeChild) console.log(`      active-nav: ${activeChild.join(', ')}`)
    await page.screenshot({ path: `scripts/browser-shots${c.path.replace(/\//g, '_')}.png`, fullPage: true })
    await page.close()
  }

  // Interaction path: task-board -> priority item -> clue detail
  const flow = await browser.newPage()
  const flowErrors = []
  flow.on('console', (m) => { if (m.type() === 'error') flowErrors.push(m.text()) })
  flow.on('pageerror', (e) => flowErrors.push(`pageerror: ${e.message}`))
  await flow.goto(`${BASE}/task-board`, { waitUntil: 'networkidle' })
  await flow.waitForTimeout(800)
  const firstClueHref = await flow.evaluate(() => {
    const a = document.querySelector('a[href*="/clues/XS-20260802-"]')
    return a ? a.getAttribute('href') : null
  })
  console.log(`flow: task-board first priority clue href = ${firstClueHref}`)
  if (firstClueHref) {
    await flow.goto(`${BASE}${firstClueHref}`, { waitUntil: 'networkidle' })
    await flow.waitForTimeout(600)
    const bodyText = await flow.evaluate(() => document.body.innerText)
    console.log(`flow: clue detail has back link = ${bodyText.includes('业务办理看板')}`)
    await flow.screenshot({ path: 'scripts/browser-shots_flow_taskboard_to_clue.png', fullPage: true })
  }
  console.log(`flow consoleErrors=${flowErrors.length}${flowErrors.length ? ' -> ' + flowErrors.join(' | ') : ''}`)
  if (flowErrors.length) failures += 1

  await flow.close()
  await browser.close()
  console.log(failures === 0 ? 'ALL_PASS' : `FAILURES=${failures}`)
  process.exit(failures === 0 ? 0 : 1)
}

main().catch((e) => {
  console.error('verify script error:', e)
  process.exit(2)
})
