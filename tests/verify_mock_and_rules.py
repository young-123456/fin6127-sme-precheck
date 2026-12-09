#!/usr/bin/env python3
"""
FIN6127 掌柜贷 · 贷前预审工作台 —— Mock 数据与规则口径自动化验收脚本（零第三方依赖）
运行方式：python tests/verify_mock_and_rules.py
"""
import csv
import json
import math
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DISCLAIMER_TEXT = (
    "本报告仅为融资准备辅助工具，不构成任何授信审批、贷款承诺或额度保证。"
    "流水健康度为描述性指标，不构成信用评价。最终审批以银行内部政策及人工审核为准。"
)


def calc_metrics(revenues, net_flows, cash_bal, fixed_cost):
    assert len(revenues) == 6 and len(net_flows) == 6, "必须为 6 个月数据"
    rev_mean = sum(revenues) / len(revenues)
    net_mean = sum(net_flows) / len(net_flows)
    variance = sum((x - rev_mean) ** 2 for x in revenues) / (len(revenues) - 1)
    rev_std = math.sqrt(variance)
    vol_pct = (rev_std / rev_mean * 100.0) if rev_mean > 0 else 0.0
    runway = (cash_bal / fixed_cost) if fixed_cost > 0 else None
    return rev_mean, rev_std, net_mean, vol_pct, runway


def test_clients_and_csvs():
    clients_path = ROOT / "mock" / "clients.json"
    assert clients_path.exists(), "缺少 mock/clients.json"
    clients = json.loads(clients_path.read_text(encoding="utf-8"))
    assert len(clients) == 3, f"预期 3 个模拟客户，实际 {len(clients)}"

    for c in clients:
        csv_path = ROOT / c["cashflowFile"]
        assert csv_path.exists(), f"缺少流水文件：{csv_path}"
        with csv_path.open("r", encoding="utf-8-sig", newline="") as f:
            rows = list(csv.DictReader(f))
        assert len(rows) == 6, f"{csv_path.name} 应为 6 行月度数据，实际 {len(rows)}"

        revs, nets = [], []
        for row in rows:
            rev = float(row["operating_revenue_wan"])
            out = float(row["operating_outflow_wan"])
            net = float(row["net_operating_cashflow_wan"])
            assert math.isclose(rev - out, net, abs_tol=1e-6), (
                f"{csv_path.name} {row['month']} 恒等式不成立: {rev} - {out} != {net}"
            )
            revs.append(rev)
            nets.append(net)

        assert revs == c["cashflowSummary"]["revenue"], f"{c['name']} CSV 收入与 clients.json 不一致"
        assert nets == c["cashflowSummary"]["netCashflow"], f"{c['name']} CSV 净现金流与 clients.json 不一致"

        rev_mean, rev_std, net_mean, vol_pct, runway = calc_metrics(
            revs, nets, c["cashflowSummary"]["cashBal"], c["cashflowSummary"]["fixedCost"]
        )
        print(
            f"[PASS] {c['clientCode']} {c['name']} | "
            f"月均净现金流={net_mean:.1f}万 | 收入波动率={vol_pct:.1f}%({vol_pct:.0f}%) | "
            f"现金支撑={runway:.1f}月"
        )

    # 精确校验主案例（张记餐饮管理有限公司）对齐 02 文档附一
    c0 = clients[0]["cashflowSummary"]
    rev_mean, rev_std, net_mean, vol_pct, runway = calc_metrics(
        c0["revenue"], c0["netCashflow"], c0["cashBal"], c0["fixedCost"]
    )
    assert math.isclose(rev_mean, 14.0, abs_tol=1e-6)
    assert math.isclose(rev_std, 5.253570214625479, abs_tol=1e-4)
    assert math.isclose(vol_pct, 37.52550153303914, abs_tol=1e-2)
    assert math.isclose(net_mean, 8.2, abs_tol=1e-6)
    assert math.isclose(runway, 34.3 / 8.2, abs_tol=1e-6)
    print("[PASS] 主案例 C001 数学口径与 02_流程图与五页字段文案 附一完全一致")

    # 校验分母为 0 边界
    _, _, _, _, runway_zero = calc_metrics(c0["revenue"], c0["netCashflow"], 34.3, 0)
    assert runway_zero is None, "月均固定支出为 0 时现金支撑月数必须返回 None（前端显示 —）"
    print("[PASS] 边界条件：fixedCost = 0 不产生 Infinity")


def test_transactions_reconciliation():
    tx_path = ROOT / "mock" / "cashflow_transactions_sample.csv"
    assert tx_path.exists(), "缺少明细流水样例"
    monthly_in = {}
    monthly_out = {}
    excluded_non_op = 0
    with tx_path.open("r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            if row["is_operating"] != "1":
                excluded_non_op += 1
                continue
            ym = row["tx_date"][:7]
            amt_wan = float(row["amount_rmb"]) / 10000.0
            if row["direction"] == "IN":
                monthly_in[ym] = monthly_in.get(ym, 0.0) + amt_wan
            else:
                monthly_out[ym] = monthly_out.get(ym, 0.0) + amt_wan

    assert excluded_non_op >= 1, "明细表应包含至少 1 条已标记剔除的非经营性往来"
    c0_csv = ROOT / "mock" / "cashflow_zhangji_catering.csv"
    with c0_csv.open("r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            ym = row["month"]
            assert math.isclose(monthly_in.get(ym, 0.0), float(row["operating_revenue_wan"]), abs_tol=1e-6)
            assert math.isclose(monthly_out.get(ym, 0.0), float(row["operating_outflow_wan"]), abs_tol=1e-6)
    print(f"[PASS] 明细流水与 C001 月度汇总表 100% 勾稽一致（已剔除 {excluded_non_op} 条非经营性往来）")


def test_frontend_artifacts():
    for rel in ["index.html", "dist/demo_offline.html"]:
        p = ROOT / rel
        assert p.exists(), f"缺少前端交付文件：{rel}"
        text = p.read_text(encoding="utf-8")
        assert DISCLAIMER_TEXT in text, f"{rel} 缺少完整免责声明原文"
        assert "http://" not in text and "https://" not in text, f"{rel} 不得包含外部网络请求或外链"
    print("[PASS] index.html 与 dist/demo_offline.html 离线合规性与免责声明核验通过")


if __name__ == "__main__":
    try:
        test_clients_and_csvs()
        test_transactions_reconciliation()
        test_frontend_artifacts()
        print("\nALL CHECKS PASSED (100%).")
    except AssertionError as e:
        print(f"\n[FAIL] {e}", file=sys.stderr)
        sys.exit(1)
