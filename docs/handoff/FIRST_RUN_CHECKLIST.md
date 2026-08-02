# 解压后的首次操作

1. 将12份页面规格文件复制到 `docs/product/page-specs/`。
2. 运行 `python scripts/check_package.py`。
3. 若脚本报告缺失文件，先补齐，不要开始开发。
4. 在项目根目录初始化Git：

```bash
git init
git add .
git commit -m "chore: initialize approved prototype handoff"
```

5. 新开项目窗口，使用 `NEW_WINDOW_PROMPT.md` 中的提示词。
6. Codex首次任务应先检查仓库并初始化前端工程，不得直接批量生成全部页面。
