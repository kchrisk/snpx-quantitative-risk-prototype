# Repository objective

Build a low-fidelity interactive prototype for the Shaanxi electricity-market quantitative-trading risk monitoring system.

# Required product sources

Read before implementation:

- `docs/product/01_product_architecture_v0.3.md`
- `docs/product/02_page_inventory_v0.1.md`
- all 12 files under `docs/product/page-specs/`
- `docs/product/03_prototype_implementation_contract.md`
- `docs/product/04_mock_data_contract.md`
- `docs/product/05_prototype_acceptance_checklist.md`

Do not implement when required page specifications are missing.

# Stable business objects

- 风险监测场景
- 风险监测结果
- 异常行为线索
- 市场主体
- 监测规则
- 证据记录
- 数据问题

预警等级是异常行为线索的属性，不是独立业务对象。

# Non-negotiable business boundaries

- 风险监测结果不等于异常行为线索。
- 异常行为线索不等于已认定异常行为。
- 比较参考只用于解释、排序和辅助判断，不替代正式规则。
- 正式结果与试算结果必须明确分开。
- 关键数据不足时形成数据问题，不显示为“未发现异常”。
- 同一事实跨场景只确定一条主承办线索，其他结果作为关联证据。
- 不得将候选阈值、试算参数或模拟数据写成已批准的生产规则。

# Implementation constraints

Use only the approved stack unless explicitly changed:

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Recharts
- lucide-react
- pnpm
- Vitest

Use deterministic local Mock data. Do not add a backend, database, authentication system, workflow engine, Storybook, React Flow or Playwright without approval.

Implement business flow before visual polish. Preserve the approved Chinese names and states. Do not redesign the product or add pages merely to make the navigation look richer.

# Verification

Before completing a task:

- run type checking;
- run linting;
- run relevant tests;
- verify affected routes and cross-page links;
- compare the result with the page specification;
- report any unresolved product conflict instead of inventing a solution.
