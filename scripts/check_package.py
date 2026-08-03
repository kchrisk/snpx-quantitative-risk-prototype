"""业务导向新版产品包检查脚本。

校验新版设计基线的完整性：
1. 当前 16 份有效设计稿（1 份总控稿 + 15 份单页设计稿）完整；
2. 归档目录存在，且归档文件不计入当前有效设计数量；
3. page-specs 根目录中的 Markdown 文件与实际有效清单一致（不允许旧稿残留在根目录）；
4. page-specs/README.md 中登记的当前文件列表与实际目录一致；
5. 新版页面清单、实施契约、Mock 补充说明、验收清单、追踪矩阵与 manifest 存在；
6. 4 份新版影响分析文档存在；
7. 输出清晰的缺失文件和版本错误；
8. 不再依赖旧版设计稿必须位于 page-specs 根目录。

用法：python scripts/check_package.py
"""

from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
PAGE_SPECS = ROOT / "docs" / "product" / "page-specs"
ARCHIVE = PAGE_SPECS / "归档"

# 当前有效设计稿（唯一依据）：1 份总控稿 + 15 份单页设计稿
DESIGN_MASTER = "陕西电力市场量化交易风险智能识别与监测预警系统.md"
DESIGN_PAGES = [
    "P01 风险监测驾驶舱｜业务导向重设计稿 v0.2.md",
    "业务办理看板｜业务导向低保真设计稿 v0.1.md",
    "重点主体监测｜业务导向低保真设计稿 v0.2.md",
    "市场主体详情｜业务导向低保真设计稿 v0.2.md",
    "风险场景目录｜业务导向低保真设计稿 v0.2.md",
    "风险监测场景详情｜业务导向低保真设计稿 v0.2.md",
    "风险监测结果｜业务导向低保真设计稿 v0.2.md",
    "风险监测结果详情｜业务导向低保真设计稿 v0.2.md",
    "线索工作台｜业务导向低保真设计稿 v0.2.md",
    "异常行为线索详情｜业务导向低保真设计稿 v0.2.md",
    "预警处置｜业务导向低保真设计稿 v0.1.md",
    "监测数据｜业务导向低保真设计稿 v0.2.md",
    "数据运行监测｜业务导向低保真设计稿 v0.2.md",
    "规则阈值与行为基线｜业务导向低保真设计稿 v0.2.md",
    "监管资料与案例档案｜业务导向低保真设计稿 v0.2.md",
]
DESIGN_ALL = [DESIGN_MASTER] + DESIGN_PAGES

# 根目录允许存在的其他 Markdown 文件（非设计稿）
ROOT_NON_DESIGN = ["README.md"]

# 新版基线文档
REQUIRED_V02 = [
    "docs/product/02_page_inventory_v0.2.md",
    "docs/product/03_prototype_implementation_contract_v0.2.md",
    "docs/product/04_mock_data_contract_addendum_v0.2.md",
    "docs/product/05_prototype_acceptance_checklist_v0.2.md",
    "docs/implementation/requirements_traceability_matrix_v0.2.md",
    "docs/product/design_package_manifest_v0.2.json",
]

# 新版影响分析文档（4 份）
REQUIRED_IMPACT = [
    "docs/implementation/business_oriented_redesign_impact_analysis_v0.1.md",
    "docs/implementation/design_to_code_mapping_v0.2.md",
    "docs/implementation/round_1_information_architecture_contract_v0.1.md",
    "docs/implementation/route_and_navigation_migration_plan_v0.1.md",
]

# 旧版核心文档（保持原位，用于旧版追溯，不要求位于 page-specs 根目录）
REQUIRED_LEGACY = [
    "AGENTS.md",
    "README.md",
    "docs/product/01_product_architecture_v0.3.md",
    "docs/product/02_page_inventory_v0.1.md",
    "docs/product/03_prototype_implementation_contract.md",
    "docs/product/04_mock_data_contract.md",
    "docs/product/05_prototype_acceptance_checklist.md",
    "docs/implementation/requirements_traceability_matrix.md",
]

MANIFEST_PATH = ROOT / "docs" / "product" / "design_package_manifest_v0.2.json"

# README 中登记当前设计稿的标题（用于提取清单）
README_LIST_HEADING = "### 1.1 当前有效设计稿清单"


def main() -> int:
    errors: list[str] = []
    warnings: list[str] = []

    print(f"Project root: {ROOT}")
    print(f"Current valid design drafts expected: {len(DESIGN_ALL)} "
          f"(1 master + {len(DESIGN_PAGES)} pages)")

    # 1. 校验当前 16 份设计稿完整
    missing = [n for n in DESIGN_ALL if not (PAGE_SPECS / n).is_file()]
    if missing:
        errors.append("当前有效设计稿缺失:")
        for n in missing:
            errors.append(f"  - docs/product/page-specs/{n}")

    # 2. 校验归档目录存在；归档文件不计入当前有效设计数量
    if not ARCHIVE.is_dir():
        errors.append(f"归档目录不存在: {ARCHIVE.relative_to(ROOT)}")
    else:
        archive_md = sorted(p.name for p in ARCHIVE.iterdir()
                            if p.is_file() and p.suffix.lower() == ".md")
        print(f"Archive directory: {ARCHIVE.relative_to(ROOT)} "
              f"({len(archive_md)} archived design files, not counted as current)")
        if not archive_md:
            warnings.append("归档目录为空，历史设计稿可能尚未归档。")

    # 3. 校验 page-specs 根目录中的 .md 文件与有效清单一致（不允许旧稿残留）
    if PAGE_SPECS.is_dir():
        root_md = sorted(p.name for p in PAGE_SPECS.iterdir()
                         if p.is_file() and p.suffix.lower() == ".md")
        expected_root = set(DESIGN_ALL) | set(ROOT_NON_DESIGN)
        unexpected = sorted(set(root_md) - expected_root)
        if unexpected:
            errors.append("page-specs 根目录存在未登记的设计文件（版本错误，旧稿应位于归档目录）:")
            for n in unexpected:
                errors.append(f"  - docs/product/page-specs/{n}")
    else:
        errors.append("page-specs 目录不存在: docs/product/page-specs")

    # 4. 校验 README 中登记的当前文件列表与实际目录一致
    readme = PAGE_SPECS / "README.md"
    if not readme.is_file():
        errors.append(f"设计索引缺失: docs/product/page-specs/{readme.name}")
    else:
        readme_list = _extract_readme_design_list(readme)
        if readme_list is None:
            errors.append(f"README 缺少可解析的当前设计稿清单（未找到标题 `{README_LIST_HEADING}` 或其后代码块）")
        else:
            actual = set(DESIGN_ALL)
            if set(readme_list) != actual:
                errors.append("README 登记的当前设计稿清单与实际设计目录不一致:")
                for n in sorted(actual - set(readme_list)):
                    errors.append(f"  - README 缺少: {n}")
                for n in sorted(set(readme_list) - actual):
                    errors.append(f"  - README 多余: {n}")
            else:
                print(f"README design list: {len(readme_list)} entries, matches directory")

    # 5. 校验新版页面清单、实施契约、Mock 补充说明、验收清单、追踪矩阵与 manifest 存在
    for rel in REQUIRED_V02:
        if not (ROOT / rel).is_file():
            errors.append(f"新版基线文档缺失: {rel}")

    # 6. 校验新版影响分析 4 份文档存在
    for rel in REQUIRED_IMPACT:
        if not (ROOT / rel).is_file():
            errors.append(f"新版影响分析文档缺失: {rel}")

    # 7. 校验旧版核心文档保持原位
    for rel in REQUIRED_LEGACY:
        if not (ROOT / rel).is_file():
            errors.append(f"旧版核心文档缺失（应保持原位）: {rel}")

    # 8. 校验 manifest 存在且内部清单与约定一致
    if (ROOT / "docs/product/design_package_manifest_v0.2.json").is_file():
        manifest_errors = _validate_manifest(MANIFEST_PATH)
        errors.extend(manifest_errors)
    else:
        errors.append("design_package_manifest_v0.2.json 缺失")

    print(f"\nRequired current design drafts checked: {len(DESIGN_ALL)}")
    print(f"Required v0.2 baseline docs: {len(REQUIRED_V02)}")
    print(f"Required impact analysis docs: {len(REQUIRED_IMPACT)}")

    for w in warnings:
        print(f"WARNING: {w}")

    if errors:
        print("\nMISSING / INVALID:")
        for e in errors:
            print(f"  - {e}")
        print("\nPackage check FAILED. Fix the above before implementation.")
        return 1

    print("\nPackage check PASSED.")
    print("Current 16 design drafts complete; archive present and excluded; "
          "README list consistent; v0.2 baseline docs present; manifest consistent.")
    return 0


def _extract_readme_design_list(readme: Path) -> list[str] | None:
    """从 README 指定标题后的第一个 fenced code block 提取设计稿文件名清单。

    返回文件名列表；若找不到标题或代码块，返回 None。
    """
    try:
        text = readme.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError) as exc:
        print(f"WARNING: cannot read README for list extraction: {exc}")
        return None

    lines = text.splitlines()
    heading_idx = None
    for i, line in enumerate(lines):
        if line.strip() == README_LIST_HEADING:
            heading_idx = i
            break
    if heading_idx is None:
        return None

    # 定位标题后的第一个 fenced code block 开围栏
    fence_idx = None
    for i, line in enumerate(lines[heading_idx + 1:], start=heading_idx + 1):
        if line.strip().startswith("```"):
            fence_idx = i
            break
    if fence_idx is None:
        return None

    # 从开围栏之后收集文件名，直到闭合围栏
    items: list[str] = []
    for line in lines[fence_idx + 1:]:
        if line.strip().startswith("```"):
            break
        name = line.strip()
        if name:
            items.append(name)
    return items


def _validate_manifest(path: Path) -> list[str]:
    """校验 manifest JSON 可解析且内部文件清单与约定一致。"""
    result: list[str] = []
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        result.append(f"design_package_manifest_v0.2.json 无法解析: {exc}")
        return result

    master = data.get("currentDesignBaseline", {}).get("masterControl")
    pages = data.get("currentDesignBaseline", {}).get("singlePageDrafts", [])
    expected_pages = [f"docs/product/page-specs/{n}" for n in DESIGN_PAGES]
    expected_master = f"docs/product/page-specs/{DESIGN_MASTER}"

    if master != expected_master:
        result.append(f"manifest 总控稿路径与约定不一致: {master}")
    if pages != expected_pages:
        result.append("manifest 单页设计稿清单与约定不一致")

    archive = data.get("archive", {}).get("path")
    if archive != "docs/product/page-specs/归档":
        result.append(f"manifest 归档目录路径与约定不一致: {archive}")

    for key in ["pageInventory", "implementationContract", "mockDataContract",
                "mockDataContractAddendum", "acceptanceChecklist",
                "traceabilityMatrix", "designPackageManifest"]:
        v = data.get("v02Documents", {}).get(key)
        if not v or not (ROOT / v).is_file():
            result.append(f"manifest v02Documents.{key} 指向不存在: {v}")

    impact = data.get("impactAnalysisDocuments", [])
    if set(impact) != set(REQUIRED_IMPACT):
        result.append("manifest 影响分析文档清单与约定不一致")
    return result


if __name__ == "__main__":
    sys.exit(main())
