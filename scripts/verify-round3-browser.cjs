/* eslint-disable @typescript-eslint/no-require-imports */
// Round-3 browser acceptance: verifies the 4 core detail pages across multiple
// state samples and the 6 core detail journeys. Uses the system Playwright.
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const BASE = process.env.VERIFY_BASE ?? 'http://127.0.0.1:3010'
const SHOT_DIR = path.resolve(__dirname, '..', 'docs', 'implementation', 'evidence', 'round-3')
fs.mkdirSync(SHOT_DIR, { recursive: true })

// 详情页多状态样本验收
const DETAIL_PAGES = [
  // 场景详情
  { path: '/scenarios/R2-S10', expect: ['已生效', '正常', '查看监测结果'], shot: 'scenario-detail-first-screen.png' },
  { path: '/scenarios/R2-S03', expect: ['待核准', '查看试算结果', '试算'], shot: null },
  { path: '/scenarios/R3-S01', expect: ['暂不可监测', '查看数据问题'], shot: null },
  { path: '/scenarios/R6-S06', expect: ['未启用', '查看启用条件'], shot: null },
  // 结果详情
  { path: '/monitoring-results/JR-20260802-0017', expect: ['达到线索生成条件', '查看异常行为线索'], shot: 'result-detail-first-screen.png' },
  { path: '/monitoring-results/JR-20260802-0018', expect: ['关注结果', '持续关注'], shot: null },
  { path: '/monitoring-results/JR-TRIAL-20260802-0001', expect: ['试算', '查看候选口径'], shot: null },
  { path: '/monitoring-results/JR-20260802-0021', expect: ['数据更新', '查看更新影响'], shot: null },
  // 线索详情
  { path: '/clues/XS-20260802-0001', expect: ['待核实', '开始核实'], shot: null },
  { path: '/clues/XS-20260802-0003', expect: ['核实中', '更新核实进展'], shot: 'clue-detail-current-workspace.png' },
  { path: '/clues/XS-20260802-0014', expect: ['待认定', '登记认定意见', '数据更新'], shot: null },
  { path: '/clues/XS-20260802-0006', expect: ['已认定待处置', '登记处置措施'], shot: null },
  { path: '/clues/XS-20260802-0007', expect: ['处置中', '更新处置进展'], shot: null },
  { path: '/clues/XS-20260802-0009', expect: ['已办结', '不认定为异常行为', '查看归档材料'], shot: null },
  // 临时系统保护措施位于"处置"工作区，用 ws=disposal 定位验证（不占用第一屏）
  { path: '/clues/XS-20260802-0004?ws=disposal', expect: ['待核实', '临时系统保护措施', '正式分类处置'], shot: null },
  // 主体详情
  { path: '/market-entities/ENT-0001', expect: ['陕西示范能源一公司', '当前关注摘要'], shot: 'entity-detail-first-screen.png' },
  { path: '/market-entities/ENT-0003', expect: ['西北示范售电公司', '在办'], shot: null },
]

async function newPage(browser, errors) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.on('console', (m) => {
    if (m.type() !== 'error') return
    const text = m.text()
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

  // ---- 1. 详情页多状态样本逐页验收 ----
  for (const c of DETAIL_PAGES) {
    const errors = []
    const page = await newPage(browser, errors)
    const resp = await page.goto(`${BASE}${c.path}`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    const bodyText = await page.evaluate(() => document.body.innerText)
    const allExpected = c.expect.every((t) => bodyText.includes(t))
    const noHScroll = await checkNoHScroll(page)
    const noHydration = await checkNoHydration(page)
    const ok = resp.status() === 200 && allExpected && errors.length === 0 && noHScroll && noHydration
    if (!ok) failures += 1
    console.log(
      `${ok ? 'PASS' : 'FAIL'}  detail ${c.path}  status=${resp.status()} expected=${allExpected ? 'ok' : 'MISSING'} hscroll=${noHScroll ? 'ok' : 'HSCROLL'} consoleErrors=${errors.length}${errors.length ? ' -> ' + errors.join(' | ') : ''}`,
    )
    if (c.shot) {
      await page.screenshot({ path: path.join(SHOT_DIR, c.shot), fullPage: false })
      console.log(`      shot -> docs/implementation/evidence/round-3/${c.shot}`)
    }
    await page.close()
  }

  // ---- 2. 路径一：风险场景目录 → 场景详情 → 正式监测结果 → 结果详情 ----
  {
    const errors = []
    const page = await newPage(browser, errors)
    await page.goto(`${BASE}/scenarios`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    const scenarioDetail = await page.$eval('a[href*="/scenarios/R2-S10"]', (a) => a.getAttribute('href')).catch(() => null)
    let ok = Boolean(scenarioDetail)
    if (scenarioDetail) {
      await page.goto(`${BASE}${scenarioDetail}`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(500)
      const detailText = await page.evaluate(() => document.body.innerText)
      const hasAction = detailText.includes('查看监测结果')
      const resultLink = await page.$eval('a[href*="/monitoring-results?resultType=formal"]', (a) => a.getAttribute('href')).catch(() => null)
      ok = ok && hasAction && Boolean(resultLink)
      if (resultLink) {
        await page.goto(`${BASE}${resultLink}`, { waitUntil: 'networkidle' })
        await page.waitForTimeout(500)
        const firstDetail = await page.$eval('a[href*="/monitoring-results/JR-"]', (a) => a.getAttribute('href')).catch(() => null)
        ok = ok && Boolean(firstDetail)
        if (firstDetail) {
          await page.goto(`${BASE}${firstDetail}`, { waitUntil: 'networkidle' })
          await page.waitForTimeout(500)
        }
      }
    }
    const finalOk = ok && errors.length === 0
    if (!finalOk) failures += 1
    console.log(`${finalOk ? 'PASS' : 'FAIL'}  path1 场景→详情→结果→结果详情  consoleErrors=${errors.length}`)
    await page.close()
  }

  // ---- 3. 路径二：风险监测结果 → 结果详情 → 关联线索 → 线索详情 ----
  {
    const errors = []
    const page = await newPage(browser, errors)
    await page.goto(`${BASE}/monitoring-results?view=clue-condition`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    const resultDetail = await page.$eval('a[href*="/monitoring-results/JR-20260802-0017"]', (a) => a.getAttribute('href')).catch(() => null)
    let ok = Boolean(resultDetail)
    if (resultDetail) {
      await page.goto(`${BASE}${resultDetail}`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(500)
      const detailText = await page.evaluate(() => document.body.innerText)
      const hasClueAction = detailText.includes('查看异常行为线索')
      const clueLink = await page.$eval('a[href*="/clues/XS-20260802-0003"]', (a) => a.getAttribute('href')).catch(() => null)
      ok = ok && hasClueAction && Boolean(clueLink)
      if (clueLink) {
        await page.goto(`${BASE}${clueLink}`, { waitUntil: 'networkidle' })
        await page.waitForTimeout(500)
      }
    }
    const finalOk = ok && errors.length === 0
    if (!finalOk) failures += 1
    console.log(`${finalOk ? 'PASS' : 'FAIL'}  path2 结果→结果详情→关联线索→线索详情  consoleErrors=${errors.length}`)
    await page.close()
  }

  // ---- 4. 路径三：业务办理看板 → 优先办理线索 → 当前办理工作区 ----
  {
    const errors = []
    const page = await newPage(browser, errors)
    await page.goto(`${BASE}/task-board`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    const clueLink = await page.$eval('a[href*="/clues/XS-20260802-"]', (a) => a.getAttribute('href')).catch(() => null)
    let ok = Boolean(clueLink)
    if (clueLink) {
      await page.goto(`${BASE}${clueLink}`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(500)
      const detailText = await page.evaluate(() => document.body.innerText)
      const hasCurrentTodo = detailText.includes('当前待办')
      const hasStageWorkspace = detailText.includes('事实核实') || detailText.includes('异常行为认定') || detailText.includes('正式分类处置')
      ok = ok && hasCurrentTodo && hasStageWorkspace && errors.length === 0
    }
    if (!ok) failures += 1
    console.log(`${ok ? 'PASS' : 'FAIL'}  path3 看板→优先线索→当前工作区  consoleErrors=${errors.length}`)
    await page.close()
  }

  // ---- 5. 路径四：预警处置 → 严重预警 → 线索详情 → 认定或处置工作区 ----
  {
    const errors = []
    const page = await newPage(browser, errors)
    await page.goto(`${BASE}/warning-disposition?tab=warnings`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    const listText = await page.evaluate(() => document.body.innerText)
    const hasSevere = listText.includes('严重')
    const clueLink = await page.$eval('a[href*="/clues/XS-20260802-"]', (a) => a.getAttribute('href')).catch(() => null)
    let ok = hasSevere && Boolean(clueLink)
    if (clueLink) {
      await page.goto(`${BASE}${clueLink}`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(500)
      const detailText = await page.evaluate(() => document.body.innerText)
      const hasBack = detailText.includes('预警处置')
      // 预警等级与认定状态分开：严重等级不直接显示为认定异常
      const levelNotRecognition = detailText.includes('监测等级') || detailText.includes('场景阶段')
      ok = ok && hasBack && levelNotRecognition && errors.length === 0
    }
    if (!ok) failures += 1
    console.log(`${ok ? 'PASS' : 'FAIL'}  path4 预警处置→严重预警→线索详情  consoleErrors=${errors.length}`)
    await page.close()
  }

  // ---- 6. 路径五：重点主体监测 → 主体详情 → 关联结果 → 结果详情 → 返回主体详情 ----
  {
    const errors = []
    const page = await newPage(browser, errors)
    await page.goto(`${BASE}/market-entities?tab=focus`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    const entityLink = await page.$eval('a[href*="/market-entities/ENT-0001"]', (a) => a.getAttribute('href')).catch(() => null)
    let ok = Boolean(entityLink)
    if (entityLink) {
      await page.goto(`${BASE}${entityLink}`, { waitUntil: 'networkidle' })
      await page.waitForTimeout(500)
      const entityText = await page.evaluate(() => document.body.innerText)
      const hasAttention = entityText.includes('当前关注摘要') || entityText.includes('当前最重要事项')
      const noRiskRating = !entityText.includes('高风险主体') && !entityText.includes('风险评分') && !entityText.includes('违规概率')
      const resultLink = await page.$eval('a[href*="/monitoring-results/JR-"]', (a) => a.getAttribute('href')).catch(() => null)
      ok = ok && hasAttention && noRiskRating
      if (resultLink) {
        await page.goto(`${BASE}${resultLink}`, { waitUntil: 'networkidle' })
        await page.waitForTimeout(500)
        const resultText = await page.evaluate(() => document.body.innerText)
        const hasBack = resultText.includes('重点主体监测')
        ok = ok && hasBack && errors.length === 0
      }
    }
    if (!ok) failures += 1
    console.log(`${ok ? 'PASS' : 'FAIL'}  path5 重点主体→主体详情→结果→结果详情  consoleErrors=${errors.length}`)
    await page.close()
  }

  // ---- 7. 路径六：结果详情 → 规则阈值与行为基线 → 返回原详情 ----
  {
    const errors = []
    const page = await newPage(browser, errors)
    await page.goto(`${BASE}/monitoring-results/JR-20260802-0017`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(500)
    // 结果详情工作区默认打开"结果说明"，规则链接在"规则与来源"页签
    const ruleTab = await page.$eval('button:has-text("规则与来源")', (b) => b.textContent).catch(() => null)
    let ok = ruleTab !== null
    if (ruleTab) {
      await page.click('button:has-text("规则与来源")')
      await page.waitForTimeout(400)
      // 精确匹配带 tab=formal-rules 的本次使用规则链接，避免命中侧边栏导航
      const rulesLink = await page.$eval('a[href*="tab=formal-rules"]', (a) => a.getAttribute('href')).catch(() => null)
      ok = ok && Boolean(rulesLink) && rulesLink.includes('ruleId=')
      if (rulesLink) {
        await page.goto(`${BASE}${rulesLink}`, { waitUntil: 'networkidle' })
        await page.waitForTimeout(500)
        const rulesText = await page.evaluate(() => document.body.innerText)
        const hasRulePage = rulesText.includes('规则阈值与行为基线')
        ok = ok && hasRulePage && errors.length === 0
      }
    }
    if (!ok) failures += 1
    console.log(`${ok ? 'PASS' : 'FAIL'}  path6 结果详情→规则阈值与行为基线  consoleErrors=${errors.length}`)
    await page.screenshot({ path: path.join(SHOT_DIR, 'result-detail-rule-trace.png'), fullPage: false })
    console.log('      shot -> docs/implementation/evidence/round-3/result-detail-rule-trace.png')
    await page.close()
  }

  await browser.close()
  console.log(failures === 0 ? 'ALL_PASS' : `FAILURES=${failures}`)
  process.exit(failures === 0 ? 0 : 1)
}

main().catch((e) => {
  console.error('round-3 verify script error:', e)
  process.exit(2)
})
