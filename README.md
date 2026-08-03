# snpx-quantitative-risk-prototype

陕西电力市场量化交易风险智能识别与监测预警系统低保真交互原型仓库。

## 当前状态

- 产品业务架构：已评审通过（`docs/product/01_product_architecture_v0.3.md`）。
- 页面级低保真设计：已进入**业务导向新版设计基线**，16 份新版设计稿（1 份总控稿 + 15 份单页设计稿）位于 `docs/product/page-specs/` 根层级；旧版设计稿已归档至 `docs/product/page-specs/归档/` 用于历史追溯，不作为新版开发依据。
- 新版基线文档：页面清单（`02_page_inventory_v0.2.md`）、实施契约（`03_prototype_implementation_contract_v0.2.md`）、Mock 补充说明（`04_mock_data_contract_addendum_v0.2.md`）、验收清单（`05_prototype_acceptance_checklist_v0.2.md`）、追踪矩阵（`docs/implementation/requirements_traceability_matrix_v0.2.md`）、设计包清单（`design_package_manifest_v0.2.json`）。
- 前端代码：**当前代码仍主要对应旧版低保真设计，尚未完成新版业务导向重构**；第一轮信息架构与入口重构尚未开始。

## 开始前必须完成

1. 确认 `docs/product/page-specs/` 根层级已存在 16 份新版设计稿且旧稿位于 `归档/`。
2. 运行：

```bash
python scripts/check_package.py
```

3. 检查结果必须显示全部必需文件齐全。
4. 新开“陕西风险监测原型｜Codex落地实施总控”窗口，将 `docs/handoff/NEW_WINDOW_PROMPT.md` 作为首条提示词。

## 产品主线

```text
风险监测场景
→ 风险监测结果
→ 异常行为线索
→ 事实核实
→ 异常行为认定
→ 分类处置与归档
```

必须坚持：风险监测结果不等于异常行为线索，异常行为线索不等于已认定异常行为；预警等级属于线索属性；比较参考不替代正式规则；数据不足不能显示为“未发现异常”。

## 技术方向

批准技术栈：Next.js App Router、React、TypeScript、Tailwind CSS、shadcn/ui、Recharts、lucide-react、pnpm、Vitest。

当前仅建设本地Mock驱动的前端低保真交互原型，不建设后端、数据库、登录系统或正式工作流。
