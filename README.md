# snpx-quantitative-risk-prototype

陕西电力市场量化交易风险智能识别与监测预警系统低保真交互原型仓库。

## 当前状态

- 产品业务架构：已评审通过。
- 页面级低保真设计：12个核心页面已评审通过，由使用者复制到 `docs/product/page-specs/`。
- 实施契约、Mock数据契约和验收清单：已包含在本包中。
- 前端代码：尚未初始化，应由Codex在读取全部产品文档后按实施契约创建。

## 开始前必须完成

1. 将已保存的12份页面设计Markdown原名复制到 `docs/product/page-specs/`。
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
