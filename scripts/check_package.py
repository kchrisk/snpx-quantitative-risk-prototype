from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
required = [
    'AGENTS.md',
    'README.md',
    'docs/product/01_product_architecture_v0.3.md',
    'docs/product/02_page_inventory_v0.1.md',
    'docs/product/03_prototype_implementation_contract.md',
    'docs/product/04_mock_data_contract.md',
    'docs/product/05_prototype_acceptance_checklist.md',
]
page_specs = [
    'P01 风险监测驾驶舱｜低保真产品设计稿 v0.1.md',
    'P02 风险监测场景｜低保真产品设计稿 v0.1.md',
    'P03 风险监测结果｜低保真产品设计稿 v0.1.md',
    'P04 异常行为线索｜低保真产品设计稿 v0.1.md',
    'P05 市场主体画像｜低保真产品设计稿 v0.1.md',
    'P06 监测数据｜低保真产品设计稿 v0.1.md',
    'P07 数据运行监测｜低保真产品设计稿 v0.1.md',
    'P08 规则与知识｜低保真产品设计稿 v0.1.md',
    'D01 风险监测场景详情｜低保真产品设计稿 v0.1.md',
    'D02 风险监测结果详情｜低保真产品设计稿 v0.1.md',
    'D03 异常行为线索详情｜低保真产品设计稿 v0.1.md',
    'D04 市场主体详情｜低保真产品设计稿 v0.1.md',
]
required.extend(f'docs/product/page-specs/{name}' for name in page_specs)

missing = [p for p in required if not (ROOT / p).is_file()]
print(f'Project root: {ROOT}')
print(f'Required files: {len(required)}')
if missing:
    print('\nMISSING FILES:')
    for item in missing:
        print(f'  - {item}')
    print('\nCopy the approved page specifications into docs/product/page-specs/ before implementation.')
    sys.exit(1)

print('All required product handoff files are present.')
