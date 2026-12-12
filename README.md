# 掌柜贷 · 贷前预审工作台（FIN6127 期末项目 Demo）

> **小微融资材料预审工作台（嵌入式金融 · 精简型收窄版）**
> 纯前端、零第三方依赖、无后端、无网络请求、数据不上传；面向代账公司服务小微客户的 5 步融资材料预审与现金流健康度描述工具。

## 1. 快速启动（零依赖，两种方式任选）

```bash
git clone https://github.com/young-123456/fin6127-sme-precheck.git
cd fin6127-sme-precheck
```

- **方式 A（推荐，最简，无需任何运行环境）**：
  直接用现代浏览器（Chrome / Edge / Safari）双击打开项目根目录的 `index.html`，或打开单文件离线包 `dist/demo_offline.html`。
- **方式 B（本地 HTTP 服务）**：
  ```bash
  python -m http.server 8000
  ```
  浏览器访问 `http://localhost:8000`。

## 2. 一键验收与单元测试

- **Python 数据与口径验收（零第三方依赖，仅用 Python 3 标准库）**：
  ```bash
  python tests/verify_mock_and_rules.py
  ```
  验证全部 Mock CSV/JSON 数据恒等式、明细表与月度汇总勾稽、主案例三项流水指标（8.2 万元 / 38% / 4.2 月）、分母为 0 边界及离线合规性。
- **浏览器端 JS 规则单元测试**：
  双击打开 `tests/test_rules.html`，即可查看 10 项规则引擎单元测试结果。
- **重新生成单文件离线包（供 12/13 断网演练与 12/20 交付）**：
  ```bash
  python scripts/build_offline.py
  ```

## 3. 仓库结构与 Mock 数据说明

```text
├── index.html                           # 5 步可运行 Demo v2.4（选客户 → 匹配产品 → 录入与核对 → 流水健康度 → 导出报告）
├── dist/demo_offline.html               # 单文件完全离线版 v2.4（可直接拷贝至备份机断网演示）
├── docs/                                # M5 测试案例与试玩手册、2m22s 备用录屏分镜稿、断网演练 SOP 及 1080p 截图包
├── release/                             # 2分22秒 1080p 备用演示录屏 MP4、单文件离线规则自检页与备份包
├── src/
│   ├── products.js                      # 8 个公开小微融资产品规则快照（对齐附录 A v1.1，2026-12-09）
│   └── rules.js                         # 纯函数规则引擎（一致性核对、公开准入核对、材料齐备度、三项流水指标、CSV 解析）
├── mock/
│   ├── README_mock.md                   # Mock 数据字典与三个核心案例预期输出
│   ├── clients.json                     # 3 家模拟小微客户档案（张记餐饮 / 李姐便利店 / 王记汽修）
│   ├── cashflow_zhangji_catering.csv    # 案例 1：农行抵押 e 贷（12 项材料，含跨材料姓名差异）
│   ├── cashflow_lijie_store.csv         # 案例 2：建行云税贷（0 项纸质材料，纯信用对比）
│   ├── cashflow_wangji_auto.csv         # 案例 3：建行善担贷（7 项材料，含年限不足与代码差异边界）
│   └── cashflow_transactions_sample.csv # 案例 1 明细级银行流水样例（含标注 ⚠️ 的非经营性股东往来剔除示范）
├── scripts/build_offline.py             # 单文件离线包打包脚本
└── tests/
    ├── verify_mock_and_rules.py         # Python 自动化数据与口径验收脚本
    └── test_rules.html                  # 浏览器端 JS 规则函数单元测试页
```

在 Demo 第 4 步「流水健康度」页面，点击文件选择框即可本地导入 `mock/cashflow_*.csv` 实时重算三项指标。

## 4. 合规边界与免责声明

- 本项目仅做**材料齐备度核对、跨材料一致性比对、公开准入条件核对**与**描述性流水健康度计算**；
- 不打分、不预测违约、不输出贷款额度、不替代银行授信审批；
- 规则快照抓取日期为 2026-12-09，仅作课程教学演示，不代表银行全国统一标准。

## 5. AI 工具使用披露（供课程最终提交核验）

本项目在脚手架搭建、Mock 模拟数据生成、单元测试与文档整理过程中使用了大语言模型编程助手辅助编写，所有业务规则口径、财务指标公式与输出边界均由小组成员人工核验并与课程报告对齐。
