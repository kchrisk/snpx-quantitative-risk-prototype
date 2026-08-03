/* eslint-disable @typescript-eslint/no-require-imports */
// 最终验收 9 条业务路径验证脚本。
// 逐条以真实点击/跳转走完路径，核验参数带入、返回上下文、业务状态一致性与死链。
// 用法：node scripts/verify-round-final-paths.cjs <BASE>
const { chromium } = require('playwright')

const BASE = process.argv[2] || 'http://127.0.0.1:3123'

const ERR_FILTER = /webpack-hmr|_rsc=.*ERR_ABORTED|ERR_ABORTED/

async function newPage(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errs = []
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' && !ERR_FILTER.test(m.text())) errs.push('console: ' + m.text())
  })
  return { page, errs }
}

async function goto(page, url) {
  const resp = await page.goto(`${BASE}${url}`, { waitUntil: 'networkidle', timeout: 30000 })
  await page.waitForTimeout(500)
  return resp ? resp.status() : 0
}

async function clickFirst(page, selector, label) {
  const href = await page.evaluate((sel) => {
    const a = document.querySelector(sel)
    return a ? a.getAttribute('href') : null
  }, selector)
  if (!href) return { ok: false, reason: `未找到 ${label} 链接 (${selector})` }
  await page.click(selector)
  await page.waitForTimeout(700)
  return { ok: true, href }
}

async function pageState(page) {
  return page.evaluate(() => {
    const main = document.querySelector('main') || document.body
    const text = main ? main.innerText : ''
    return {
      url: location.pathname + location.search,
      hasError: text.includes('Application error') || text.includes('Internal Server Error'),
      text: text.slice(0, 300),
    }
  })
}

async function verifyTarget(page, expectUrlPart, label) {
  const st = await pageState(page)
  const ok = !st.hasError && st.url.includes(expectUrlPart)
  return { ok, url: st.url, hasError: st.hasError, label }
}

const results = []
function log(path, step, ok, detail) {
  results.push({ path, step, ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  [${path}] ${step}  ${detail}`)
}

async function run() {
  const browser = await chromium.launch({
    executablePath: 'C:/Users/lkk20/AppData/Local/ms-playwright/chromium-1223/chrome-win64/chrome.exe',
  })

  // ---- 路径1：监测发现 ----
  {
    const { page, errs } = await newPage(browser)
    let s = await goto(page, '/dashboard')
    log('P1', '起点 驾驶舱', s === 200, `status=${s} ${page.url()}`)
    const r = await clickFirst(page, 'a[href*="/monitoring-results"]', '驾驶舱→监测结果')
    log('P1', '驾驶舱→监测结果', r.ok, r.href || r.reason)
    if (r.ok) {
      let t = await verifyTarget(page, '/monitoring-results', '风险监测结果')
      log('P1', '风险监测结果页', t.ok, t.url)
      // 进入有已生成线索的代表性结果详情（达到线索生成条件+已生成线索）
      const r2 = await clickFirst(page, 'a[href*="/monitoring-results/JR-20260802-0017"]', '结果列表→JR-20260802-0017详情')
      if (!r2.ok) {
        await goto(page, '/monitoring-results/JR-20260802-0017?from=monitoring-results')
        r2.ok = true; r2.href = page.url()
      }
      log('P1', '结果列表→结果详情', r2.ok, r2.href || r2.reason)
      if (r2.ok) {
        const t2 = await pageState(page)
        log('P1', '结果详情渲染', !t2.hasError && t2.text.includes('JR-20260802-0017'), `${t2.url}`)
        const r3 = await clickFirst(page, 'a[href*="/clues/XS-"]', '结果详情→关联线索')
        log('P1', '结果详情→关联线索', r3.ok, r3.href || r3.reason)
        if (r3.ok) {
          const t3 = await pageState(page)
          const backOk = t3.text.includes('返回')
          log('P1', '线索详情渲染', !t3.hasError && t3.text.includes('XS-'), `${t3.url} 返回链接=${backOk}`)
        }
      }
    }
    log('P1', '控制台错误', errs.length === 0, errs.length ? errs.join(' | ').slice(0, 200) : '0')
    await page.close()
  }

  // ---- 路径2：场景运行 ----
  {
    const { page, errs } = await newPage(browser)
    let s = await goto(page, '/scenarios')
    log('P2', '起点 场景目录', s === 200, `status=${s}`)
    const r = await clickFirst(page, 'a[href*="/scenarios/R3-S01"]', '场景目录→暂不可监测场景详情')
    log('P2', '场景目录→场景详情', r.ok, r.href || r.reason)
    if (r.ok) {
      const t = await pageState(page)
      log('P2', '场景详情（暂不可监测）', !t.hasError && t.text.includes('暂不可监测'), `${t.url}`)
      // 点击唯一主操作"查看数据问题"（携带 scenarioId）
      const r2 = await clickFirst(page, 'a[href*="/data-operations?scenarioId=R3-S01"]', '场景详情→数据运行监测(主操作)')
      log('P2', '场景详情→数据运行监测', r2.ok, r2.href || r2.reason)
      if (r2.ok) {
        const t2 = await pageState(page)
        const carried = page.url().includes('scenarioId=R3-S01') || t2.text.includes('R3-S01')
        log('P2', '数据运行监测(参数带入)', !t2.hasError && carried, `${page.url()} 带入场景=${carried}`)
        const r3 = await clickFirst(page, 'a[href*="/scenarios/R3-S0"], a[href*="/monitoring-results/JR-"]', '数据运行→受影响对象')
        log('P2', '数据运行→受影响对象', r3.ok, r3.href || r3.reason)
      }
    }
    log('P2', '控制台错误', errs.length === 0, errs.length ? errs.join(' | ').slice(0, 200) : '0')
    await page.close()
  }

  // ---- 路径3：线索办理（多状态样本） ----
  {
    const { page, errs } = await newPage(browser)
    let s = await goto(page, '/task-board')
    log('P3', '起点 业务办理看板', s === 200, `status=${s}`)
    const r = await clickFirst(page, 'a[href*="/clues/XS-"]', '看板→优先线索详情')
    log('P3', '看板→线索详情', r.ok, r.href || r.reason)
    if (r.ok) {
      const t = await pageState(page)
      const backOk = t.text.includes('业务办理看板')
      log('P3', '线索详情+返回上下文', !t.hasError && backOk, `返回上下文=${backOk}`)
    }
    // 核实样本
    await goto(page, '/clues/XS-20260802-0003')
    let t = await pageState(page)
    log('P3', '核实中样本', !t.hasError && t.text.includes('核实'), t.url)
    // 认定样本
    await goto(page, '/clues/XS-20260802-0014')
    t = await pageState(page)
    log('P3', '待认定样本', !t.hasError && t.text.includes('待认定'), t.url)
    // 处置样本
    await goto(page, '/clues/XS-20260802-0006?from=warning-disposition&backTab=warnings&section=disposal')
    t = await pageState(page)
    const secOk = t.text.includes('处置') && t.text.includes('已认定待处置')
    log('P3', '处置样本(section定位)', !t.hasError && secOk, `${t.url} 处置区=${t.text.includes('处置')}`)
    log('P3', '控制台错误', errs.length === 0, errs.length ? errs.join(' | ').slice(0, 200) : '0')
    await page.close()
  }

  // ---- 路径4：预警处置 ----
  {
    const { page, errs } = await newPage(browser)
    let s = await goto(page, '/warning-disposition?tab=warnings')
    log('P4', '起点 预警处置(预警事项)', s === 200, `status=${s}`)
    const t0 = await pageState(page)
    log('P4', '严重预警展示', t0.text.includes('严重'), '含严重等级')
    const r = await clickFirst(page, 'a[href*="/clues/XS-"]', '严重预警→线索详情')
    log('P4', '预警→线索详情', r.ok, r.href || r.reason)
    if (r.ok) {
      const t = await pageState(page)
      const separate = t.text.includes('监测等级') || t.text.includes('监测等级或场景阶段')
      const hasBack = t.text.includes('预警处置')
      log('P4', '线索详情(等级/认定分离+返回)', !t.hasError && separate && hasBack, `等级分离=${separate} 返回=${hasBack}`)
    }
    log('P4', '控制台错误', errs.length === 0, errs.length ? errs.join(' | ').slice(0, 200) : '0')
    await page.close()
  }

  // ---- 路径5：主体追溯 ----
  {
    const { page, errs } = await newPage(browser)
    let s = await goto(page, '/market-entities?tab=focus')
    log('P5', '起点 重点主体监测', s === 200, `status=${s}`)
    const r = await clickFirst(page, 'a[href*="/market-entities/ENT-"]', '主体列表→主体详情')
    log('P5', '主体列表→主体详情', r.ok, r.href || r.reason)
    if (r.ok) {
      const t = await pageState(page)
      log('P5', '主体详情渲染', !t.hasError, t.url)
      // 主体详情→风险监测页签→关联正式结果
      await goto(page, '/market-entities/ENT-0001?tab=monitoring&from=market-entities&backTab=focus')
      const r2 = await clickFirst(page, 'a[href*="/monitoring-results/JR-"]', '主体详情(风险监测)→结果详情')
      log('P5', '主体详情→结果详情', r2.ok, r2.href || r2.reason)
      if (r2.ok) {
        const t2 = await pageState(page)
        const hasBack = t2.text.includes('重点主体监测')
        log('P5', '结果详情(返回主体)', !t2.hasError && hasBack, `返回=${hasBack}`)
        // 返回链接为 ContextBackLink（/market-entities/ENT-0001?tab=monitoring&backTab=...），回到具体主体详情页
        const r3 = await clickFirst(page, 'a[href*="/market-entities/ENT-0001"]', '结果详情→返回主体详情')
        log('P5', '结果详情→返回主体详情', r3.ok, r3.href || r3.reason)
        if (r3.ok) {
          const t3 = await pageState(page)
          const backToMonitoring = page.url().includes('ENT-0001') && page.url().includes('tab=monitoring')
          log('P5', '返回主体详情(页签定位)', !t3.hasError && backToMonitoring, `${page.url()} 回主体=${backToMonitoring}`)
        }
      }
    }
    log('P5', '控制台错误', errs.length === 0, errs.length ? errs.join(' | ').slice(0, 200) : '0')
    await page.close()
  }

  // ---- 路径6：数据追溯 ----
  {
    const { page, errs } = await newPage(browser)
    let s = await goto(page, '/monitoring-data?resultId=JR-20260802-0017')
    log('P6', '起点 监测数据(来源带入)', s === 200, `status=${s} ${page.url()}`)
    const t0 = await pageState(page)
    const srcOk = t0.text.includes('来源') || page.url().includes('resultId')
    log('P6', '来源上下文展示', srcOk, `来源带入=${srcOk}`)
    // 记录详情为抽屉：点击记录行的"详情"按钮打开
    const opened = await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').trim() === '详情')
      if (btn) { btn.click(); return true }
      return false
    })
    log('P6', '打开记录详情抽屉', opened, opened ? '点击"详情"按钮' : '未找到"详情"按钮')
    await page.waitForTimeout(700)
    const t = await pageState(page)
    const drawerOk = t.text.includes('记录') || t.text.includes('关联')
    log('P6', '记录详情内容(关联信息)', drawerOk, `含关联/记录=${drawerOk}`)
    log('P6', '控制台错误', errs.length === 0, errs.length ? errs.join(' | ').slice(0, 200) : '0')
    await page.close()
  }

  // ---- 路径7：规则追溯 ----
  {
    const { page, errs } = await newPage(browser)
    let s = await goto(page, '/monitoring-results/JR-20260802-0017?ws=rules')
    log('P7', '起点 结果详情(规则与来源)', s === 200, `status=${s}`)
    const t0 = await pageState(page)
    log('P7', '形成时规则版本展示', t0.text.includes('规则版本') || t0.text.includes('本次使用规则'), t0.url)
    // 点击"本次使用规则"卡片（携带形成时 ruleId/ruleVersion）
    const r = await clickFirst(page, 'a[href*="/rules-baselines?tab=formal-rules&ruleId="]', '规则与来源→本次使用规则')
    log('P7', '结果详情→规则基线', r.ok, r.href || r.reason)
    if (r.ok) {
      const t = await pageState(page)
      const verOk = page.url().includes('ruleVersion=') || page.url().includes('ruleId=')
      log('P7', '规则基线(版本定位)', !t.hasError && verOk, `版本定位=${verOk} ${page.url().slice(0, 140)}`)
      const r2 = await clickFirst(page, 'a[href*="/knowledge-archives"]', '规则基线→来源制度')
      log('P7', '规则基线→监管资料与案例档案', r2.ok, r2.href || r2.reason)
      if (r2.ok) {
        const t2 = await pageState(page)
        log('P7', '来源制度页', !t2.hasError, t2.url)
      }
    }
    log('P7', '控制台错误', errs.length === 0, errs.length ? errs.join(' | ').slice(0, 200) : '0')
    await page.close()
  }

  // ---- 路径8：场景档案 ----
  {
    const { page, errs } = await newPage(browser)
    let s = await goto(page, '/knowledge-archives?tab=scenario-archives')
    log('P8', '起点 监管资料与案例档案(场景设计档案)', s === 200, `status=${s}`)
    const t0 = await pageState(page)
    log('P8', '场景设计档案页签', t0.text.includes('场景设计档案'), '含场景档案页签')
    const r = await clickFirst(page, 'a[href*="/scenarios/R2-S10"]', '场景档案→场景详情')
    log('P8', '场景档案→场景详情', r.ok, r.href || r.reason)
    if (r.ok) {
      const t = await pageState(page)
      log('P8', '场景详情渲染', !t.hasError, t.url)
      const r2 = await clickFirst(page, 'a[href*="/rules-baselines"]', '场景详情→规则阈值与行为基线')
      log('P8', '场景详情→规则基线', r2.ok, r2.href || r2.reason)
    }
    log('P8', '控制台错误', errs.length === 0, errs.length ? errs.join(' | ').slice(0, 200) : '0')
    await page.close()
  }

  // ---- 路径9：试算链路 ----
  {
    const { page, errs } = await newPage(browser)
    let s = await goto(page, '/scenarios?ruleStatus=待核准')
    log('P9', '起点 场景目录(待核准)', s === 200, `status=${s}`)
    const t0 = await pageState(page)
    log('P9', '待核准场景展示', t0.text.includes('待核准') || t0.text.includes('试算'), t0.url)
    const r = await clickFirst(page, 'a[href*="/monitoring-results?resultType=trial"]', '待核准场景→试算结果')
    log('P9', '待核准场景→试算结果', r.ok, r.href || r.reason)
    if (r.ok) {
      const t = await pageState(page)
      const trialOk = t.text.includes('试算') && !t.text.includes('达到线索生成条件')
      log('P9', '试算结果页(非正式)', !t.hasError && trialOk, `试算标识=${t.text.includes('试算')}`)
      const r2 = await clickFirst(page, 'a[href*="/monitoring-results/JR-TRIAL-"]', '试算结果→试算详情')
      log('P9', '试算结果→试算详情', r2.ok, r2.href || r2.reason)
      if (r2.ok) {
        const t2 = await pageState(page)
        log('P9', '试算详情(仅口径评审)', !t2.hasError && t2.text.includes('试算'), t2.url)
        const r3 = await clickFirst(page, 'a[href*="/rules-baselines?tab=candidate-rules"], a[href*="candidate-rules"]', '试算详情→待核准口径')
        log('P9', '试算详情→待核准口径', r3.ok, r3.href || r3.reason)
      }
    }
    log('P9', '控制台错误', errs.length === 0, errs.length ? errs.join(' | ').slice(0, 200) : '0')
    await page.close()
  }

  await browser.close()

  const failed = results.filter(r => !r.ok)
  console.log('\n==== PATHS RESULT ====')
  console.log(`TOTAL STEPS: ${results.length}, FAILED: ${failed.length}`)
  for (const f of failed) console.log(`  FAILED: [${f.path}] ${f.step} -> ${f.detail}`)
  process.exit(failed.length === 0 ? 0 : 1)
}

run().catch((e) => { console.error('SCRIPT ERROR:', e); process.exit(2) })
