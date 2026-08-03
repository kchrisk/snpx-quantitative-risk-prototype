/* eslint-disable @typescript-eslint/no-require-imports */
// Round-2 browser acceptance: verifies the 7 daily entry pages and 6 core business tasks.
// Uses the system Playwright from the npx cache; no project dependency added.
const { chromium } = require('playwright')

const BASE = 'http://127.0.0.1:3010'

const PAGES = [
  { path: '/dashboard', expect: '风险监测驾驶舱' },
  { path: '/task-board', expect: '业务办理看板' },
  { path: '/market-entities', expect: '重点主体监测' },
  { path: '/scenarios', expect: '风险场景目录' },
  { path: '/monitoring-results', expect: '风险监测结果' },
  { path: '/clues', expect: '线索工作台' },
  { path: '/warning-disposition', expect: '预警处置' },
]

async function newPage(browser, errors) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.on('console', (m) => {
    if (m.type() !== 'error') return
    const text = m.text()
    // 过滤 Next.js dev HMR WebSocket 握手噪声（非应用错误）
    if (text.includes('webpack-hmr')) return
    errors.push(text)
  })
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  return page
}

async function checkNoHydration(page) {
  const text = await page.evaluate(() => document.body.innerText)
  return !text.includes('Application error') && !text.includes('Hydration failed')
}

async function checkNoHScroll(page) {
  return await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth < 12)
}

async function main() {
  const browser = await chromium.launch({
    executablePath: 'C:/Users/lkk20/AppData/Local/ms-playwright/chromium-1223/chrome-win64/chrome.exe',
  })
  let failures = 0

  // ---- 1. 逐页验收 7 个页面 ----
  for (const c of PAGES) {
    const errors = []
    const page = await newPage(browser, errors)
    const resp = await page.goto(`${BASE}${c.path}`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    const bodyText = await page.evaluate(() => document.body.innerText)
    const titleOk = bodyText.includes(c.expect)
    const noHScroll = await checkNoHScroll(page)
    const noHydration = await checkNoHydration(page)
    const ok = resp.status() === 200 && titleOk && errors.length === 0 && noHScroll && noHydration
    if (!ok) failures += 1
    console.log(
      `${ok ? 'PASS' : 'FAIL'}  page ${c.path}  status=${resp.status()} title=${titleOk ? 'ok' : 'MISSING'} hscroll=${noHScroll ? 'ok' : 'HSCROLL'} consoleErrors=${errors.length}${errors.length ? ' -> ' + errors.join(' | ') : ''}`,
    )
    await page.screenshot({ path: `scripts/browser-shots-r2${c.path.replace(/\//g, '_')}.png`, fullPage: true })
    await page.close()
  }

  // ---- 2. 核心任务一：查看监测发现（驾驶舱 → 达到线索条件 → 结果 → 结果详情）----
  {
    const errors = []
    const page = await newPage(browser, errors)
    await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(600)
    const dashText = await page.evaluate(() => document.body.innerText)
    const reachTextMatch = dashText.match(/达到线索生成条件\s*(\d+)条/)
    const dashboardReach = reachTextMatch ? Number(reachTextMatch[1]) : -1
    // 找到达到线索条件的下钻入口（中文参数在 DOM 中为 URL 编码，需解码判断）
    const reachLinks = await page.$$eval('a[href*="/monitoring-results"]', (as) =>
      as
        .map((a) => a.getAttribute('href'))
        .filter((h) => {
          if (!h) return false
          try {
            return decodeURIComponent(h).includes('judgement=达到线索生成条件')
          } catch {
            return h.includes('judgement')
          }
        }),
    )
    let task1ok = dashboardReach >= 0 && reachLinks.length > 0
    if (reachLinks.length > 0) {
      // reachLinks[0] 已是编码后的查询串，不能再次 encodeURI，否则中文参数被双重编码
      await page.goto(`${BASE}${reachLinks[0]}`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(600)
      const listText = await page.evaluate(() => document.body.innerText)
      // 结果列表显示达到线索条件的结果
      const resultCountText = listText.match(/共 (\d+) 项/)
      const listCount = resultCountText ? Number(resultCountText[1]) : -1
      // 达到线索条件结果不显示“认定为异常行为”的认定性结论
      const noRecognition = !listText.includes('认定为异常行为')
      task1ok = task1ok && listCount === dashboardReach && noRecognition
      // 进入第一条结果详情
      const firstDetail = await page.$eval('a[href*="/monitoring-results/"]', (a) => a.getAttribute('href')).catch(() => null)
      if (firstDetail) {
        await page.goto(`${BASE}${firstDetail}`, { waitUntil: 'networkidle' })
        await page.waitForTimeout(500)
      }
    }
    const ok = task1ok && errors.length === 0
    if (!ok) failures += 1
    console.log(`${ok ? 'PASS' : 'FAIL'}  task1 查看监测发现  dashboardReach=${dashboardReach} reachLinks=${reachLinks.length} consoleErrors=${errors.length}`)
    await page.screenshot({ path: 'scripts/browser-shots-r2_task1.png', fullPage: true })
    await page.close()
  }

  // ---- 3. 核心任务二：推进优先线索（看板 → 优先事项 → 线索详情 → 返回保留）----
  {
    const errors = []
    const page = await newPage(browser, errors)
    await page.goto(`${BASE}/task-board`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(600)
    const firstClue = await page.$eval('a[href*="/clues/XS-20260802-"]', (a) => a.getAttribute('href')).catch(() => null)
    const boardHasPriority = (await page.evaluate(() => document.body.innerText)).includes('优先办理事项')
    let ok = boardHasPriority && Boolean(firstClue)
    if (firstClue) {
      await page.goto(`${BASE}${firstClue}`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(500)
      const detailText = await page.evaluate(() => document.body.innerText)
      const hasBack = detailText.includes('业务办理看板')
      ok = ok && hasBack && errors.length === 0
    }
    if (!ok) failures += 1
    console.log(`${ok ? 'PASS' : 'FAIL'}  task2 推进优先线索  priority=${boardHasPriority} clue=${firstClue ? 'ok' : 'MISSING'} consoleErrors=${errors.length}`)
    await page.close()
  }

  // ---- 4. 核心任务三：查重点主体（重点主体监测 → 存在在办线索 → 主体详情）----
  {
    const errors = []
    const page = await newPage(browser, errors)
    await page.goto(`${BASE}/market-entities?tab=focus&view=active-clues`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(600)
    const listText = await page.evaluate(() => document.body.innerText)
    const hasFocusTab = listText.includes('重点关注主体')
    const firstEntity = await page.$eval('a[href*="/market-entities/ENT-"]', (a) => a.getAttribute('href')).catch(() => null)
    // 主体列表不出现高风险主体名单或综合风险评级
    let ok = hasFocusTab && Boolean(firstEntity) && !listText.includes('高风险主体') && !listText.includes('综合风险')
    if (firstEntity) {
      await page.goto(`${BASE}${firstEntity}`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(500)
      const detailText = await page.evaluate(() => document.body.innerText)
      const noRiskRating = !detailText.includes('高风险主体') && !detailText.includes('风险评分')
      ok = ok && noRiskRating && errors.length === 0
    }
    if (!ok) failures += 1
    console.log(`${ok ? 'PASS' : 'FAIL'}  task3 查重点主体  focusTab=${hasFocusTab} entity=${firstEntity ? 'ok' : 'MISSING'} consoleErrors=${errors.length}`)
    await page.screenshot({ path: 'scripts/browser-shots-r2_task3.png', fullPage: true })
    await page.close()
  }

  // ---- 5. 核心任务四：查场景运行问题（场景目录 → 暂不可监测 → 数据运行监测）----
  {
    const errors = []
    const page = await newPage(browser, errors)
    await page.goto(`${BASE}/scenarios?operationStatus=暂不可监测`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(600)
    const listText = await page.evaluate(() => document.body.innerText)
    const noZeroFormal = !listText.includes('正式结果：0条')
    const showsNotFormed = listText.includes('本期正式结果尚未形成') || listText.includes('暂不可监测')
    const dataIssueLink = await page.$eval('a[href*="/data-operations?scenarioId="]', (a) => a.getAttribute('href')).catch(() => null)
    let ok = noZeroFormal && showsNotFormed && Boolean(dataIssueLink)
    if (dataIssueLink) {
      await page.goto(`${BASE}${dataIssueLink}`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(500)
      const dataText = await page.evaluate(() => document.body.innerText)
      ok = ok && dataText.length > 0 && errors.length === 0
    }
    if (!ok) failures += 1
    console.log(`${ok ? 'PASS' : 'FAIL'}  task4 查场景运行问题  noZero=${noZeroFormal} notFormed=${showsNotFormed} dataLink=${dataIssueLink ? 'ok' : 'MISSING'} consoleErrors=${errors.length}`)
    await page.screenshot({ path: 'scripts/browser-shots-r2_task4.png', fullPage: true })
    await page.close()
  }

  // ---- 6. 核心任务五：查试算结果（场景目录 → 待核准试算 → 风险监测结果-试算）----
  {
    const errors = []
    const page = await newPage(browser, errors)
    await page.goto(`${BASE}/scenarios?ruleStatus=待核准`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(600)
    const trialLink = await page.$eval('a[href*="resultType=trial"]', (a) => a.getAttribute('href')).catch(() => null)
    let ok = Boolean(trialLink)
    if (trialLink) {
      await page.goto(`${BASE}${trialLink}`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(600)
      const trialText = await page.evaluate(() => document.body.innerText)
      const hasTrialBanner = trialText.includes('试算结果')
      const noFormalAction = !trialText.includes('达到线索生成条件')
      ok = ok && hasTrialBanner && noFormalAction && errors.length === 0
    }
    if (!ok) failures += 1
    console.log(`${ok ? 'PASS' : 'FAIL'}  task5 查试算结果  trialLink=${trialLink ? 'ok' : 'MISSING'} consoleErrors=${errors.length}`)
    await page.screenshot({ path: 'scripts/browser-shots-r2_task5.png', fullPage: true })
    await page.close()
  }

  // ---- 7. 核心任务六：查预警处置（预警处置 → 严重预警 → 线索详情）----
  {
    const errors = []
    const page = await newPage(browser, errors)
    await page.goto(`${BASE}/warning-disposition?tab=warnings&view=severe`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(600)
    const listText = await page.evaluate(() => document.body.innerText)
    const hasSevere = listText.includes('严重')
    const noWarningNumber = !/YS-\d|WS-\d|AL-\d/.test(listText)
    const clueLink = await page.$eval('a[href*="/clues/XS-20260802-"]', (a) => a.getAttribute('href')).catch(() => null)
    let ok = hasSevere && noWarningNumber && Boolean(clueLink)
    if (clueLink) {
      await page.goto(`${BASE}${clueLink}`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(500)
      const detailText = await page.evaluate(() => document.body.innerText)
      const hasBack = detailText.includes('预警处置')
      ok = ok && hasBack && errors.length === 0
    }
    if (!ok) failures += 1
    console.log(`${ok ? 'PASS' : 'FAIL'}  task6 查预警处置  severe=${hasSevere} noNewNumber=${noWarningNumber} clue=${clueLink ? 'ok' : 'MISSING'} consoleErrors=${errors.length}`)
    await page.screenshot({ path: 'scripts/browser-shots-r2_task6.png', fullPage: true })
    await page.close()
  }

  await browser.close()
  console.log(failures === 0 ? 'ALL_PASS' : `FAILURES=${failures}`)
  process.exit(failures === 0 ? 0 : 1)
}

main().catch((e) => {
  console.error('round-2 verify script error:', e)
  process.exit(2)
})
