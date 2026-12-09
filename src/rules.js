/**
 * 掌柜贷 · 贷前预审规则引擎（纯函数，无副作用，无网络请求）
 * 严格遵循三条边界：
 * 1. 仅做材料齐备度、跨材料一致性、公开准入条件核对；
 * 2. 流水健康度三指标仅为描述性指标，不打分、不预测违约、不输出贷款额度；
 * 3. 状态词全站统一：符合 / 表面符合 / 不符合 / 待人工确认 / 缺材料（以及 一致 / 不一致）。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PrecheckRules = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  const REF_DATE = '2026-12-14';

  function calcOperatingYears(foundDateStr, refDateStr) {
    if (!foundDateStr) return 0;
    const ref = new Date(refDateStr || REF_DATE);
    const found = new Date(foundDateStr);
    if (isNaN(ref.getTime()) || isNaN(found.getTime())) return 0;
    const diffYears = (ref - found) / (365.25 * 86400000);
    return Math.max(0, Math.floor(diffYears * 10) / 10);
  }

  function checkConsistency(input) {
    const defs = [
      { f: '企业名称', a: 'nameLic', b: 'nameCon', la: '营业执照', lb: '购销合同' },
      { f: '统一社会信用代码', a: 'usccLic', b: 'usccTax', la: '营业执照', lb: '纳税申报表' },
      { f: '法定代表人姓名', a: 'legalLic', b: 'legalContract', la: '营业执照', lb: '购销合同' }
    ];
    return defs.map(d => {
      const va = String((input && input[d.a]) || '').trim();
      const vb = String((input && input[d.b]) || '').trim();
      const same = Boolean(va && vb && va.toUpperCase() === vb.toUpperCase());
      return {
        kind: 'consist',
        item: '一致性 · ' + d.f,
        tagName: d.f,
        va,
        vb,
        la: d.la,
        lb: d.lb,
        detail: `${d.la}「${va}」 / ${d.lb}「${vb}」`,
        status: same ? '一致' : '不一致',
        cls: same ? 'ok' : 'bad',
        note: '系统只发现差异，不判断哪份为真',
        same
      };
    });
  }

  function checkEligibility(product, profile, refDateStr) {
    const rows = [];
    const y = calcOperatingYears(profile.foundDate, refDateStr);
    const amt = Number(profile.amount);
    const age = Number(profile.ownerAge);

    rows.push({
      kind: 'rule',
      item: '成立年限',
      detail: `公开演示门槛 ≥${product.minYears} 年；按成立日期推算 ${y} 年`,
      status: y >= product.minYears ? '符合' : '不符合',
      cls: y >= product.minYears ? 'ok' : 'bad',
      note: '实际经营起始时间仍需人工核实'
    });

    rows.push({
      kind: 'rule',
      item: '申请金额',
      detail: `申请 ${amt} 万；演示产品上限 ${product.max} 万`,
      status: amt <= product.max ? '符合' : '不符合',
      cls: amt <= product.max ? 'ok' : 'bad',
      note: '不代表银行会按申请额批准'
    });

    rows.push({
      kind: 'rule',
      item: '企业主年龄',
      detail: `录入 ${age || '—'} 岁；公开演示口径 18–65 岁`,
      status: age >= 18 && age <= 65 ? '符合' : '不符合',
      cls: age >= 18 && age <= 65 ? 'ok' : 'bad',
      note: '各产品年龄口径略有差异，须以身份证及当地分行口径为准'
    });

    const excluded = product.excludedIndustries || [];
    if (excluded.length && excluded.includes(profile.industry)) {
      rows.push({
        kind: 'rule',
        item: '行业限制',
        detail: profile.industry,
        status: '不符合',
        cls: 'bad',
        note: '以营业执照经营范围及银行认定为准'
      });
    }

    if (product.id === 'ccb_t') {
      const g = profile.taxGrade;
      const t = Number(profile.taxTotal);
      const b = Number(profile.bankCount);
      rows.push({
        kind: 'rule',
        item: '纳税信用等级',
        detail: `填写值 ${g}；公开范围为 A/B/M`,
        status: ['A', 'B', 'M'].includes(g) ? '表面符合' : '不符合',
        cls: ['A', 'B', 'M'].includes(g) ? 'ok' : 'bad',
        note: '须税务授权核验'
      });
      rows.push({
        kind: 'rule',
        item: '近 12 个月纳税总额',
        detail: `${t} 元；演示规则门槛 5000 元`,
        status: t >= 5000 ? '表面符合' : '不符合',
        cls: t >= 5000 ? 'ok' : 'bad',
        note: '部分地区/时期口径不同'
      });
      rows.push({
        kind: 'rule',
        item: '他行授信家数',
        detail: `${b} 家；演示规则不超过 2 家`,
        status: b <= 2 ? '表面符合' : '不符合',
        cls: b <= 2 ? 'ok' : 'bad',
        note: '须征信授权核验'
      });
    }

    rows.push({
      kind: 'rule',
      item: '信用记录与经营真实性',
      detail: '无公开字段可直接判断',
      status: '待人工确认',
      cls: 'warn',
      note: '征信、贸易背景及实际经营由银行审核'
    });

    return rows;
  }

  function checkMaterials(product, checkedSet) {
    const missingRows = [];
    if (product.materials && product.materials.length) {
      product.materials.forEach((m, i) => {
        if (!checkedSet.has(i)) {
          missingRows.push({
            kind: 'missing',
            item: '缺失材料',
            detail: m,
            status: '缺材料',
            cls: 'bad',
            note: '补齐后重新勾选'
          });
        }
      });
    }
    return missingRows;
  }

  /**
   * 计算流水健康度三项描述性指标
   * - 月均净经营现金流：6 个月净经营现金流算术平均
   * - 收入波动率：样本标准差(n-1) ÷ 月均收入 × 100
   * - 现金支撑月数：期末现金余额 ÷ 月均固定支出（分母 <= 0 时返回 NaN，界面显示「—」）
   */
  function calcCashflowMetrics(revenues, netCashflows, cashBal, fixedCost) {
    if (!Array.isArray(revenues) || !Array.isArray(netCashflows) || revenues.length < 2 || revenues.length !== netCashflows.length) {
      throw new Error('需要至少 2 个月且长度一致的收入与净经营现金流数组');
    }
    const r = revenues.map(Number);
    const n = netCashflows.map(Number);
    if (r.some(isNaN) || n.some(isNaN)) {
      throw new Error('收入与净经营现金流必须为有效数字');
    }
    const mean = arr => arr.reduce((acc, v) => acc + v, 0) / arr.length;
    const revMean = mean(r);
    const netMean = mean(n);
    const variance = r.reduce((acc, v) => acc + Math.pow(v - revMean, 2), 0) / (r.length - 1);
    const revStd = Math.sqrt(variance);
    const volPct = revMean > 0 ? (revStd / revMean) * 100 : 0;
    const bal = Number(cashBal);
    const fixed = Number(fixedCost);
    const runwayMonths = fixed > 0 ? bal / fixed : NaN;

    return {
      revMean,
      revStd,
      netMean,
      volPct,
      runwayMonths,
      display: {
        netMean: `¥${netMean.toFixed(1)} 万`,
        volPct: `${volPct.toFixed(0)}%`,
        runwayMonths: isNaN(runwayMonths) ? '—' : `${runwayMonths.toFixed(1)} 月`
      }
    };
  }

  /**
   * 解析月度流水 CSV（纯前端本地解析）
   * 期望表头包含：month, operating_revenue_wan, operating_outflow_wan, net_operating_cashflow_wan
   */
  function parseCashflowCsv(csvText) {
    const lines = String(csvText || '')
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean);
    if (lines.length < 2) throw new Error('CSV 内容为空或缺少数据行');
    const headers = lines[0].split(',').map(h => h.trim());
    const revIdx = headers.indexOf('operating_revenue_wan');
    const netIdx = headers.indexOf('net_operating_cashflow_wan');
    const monthIdx = headers.indexOf('month');
    const flagIdx = headers.indexOf('non_operating_flag');
    if (revIdx === -1 || netIdx === -1) {
      throw new Error('CSV 缺少必需列：operating_revenue_wan 或 net_operating_cashflow_wan');
    }
    const months = [];
    const revenue = [];
    const netCashflow = [];
    let flaggedCount = 0;
    for (let i = 1; i < lines.length && revenue.length < 6; i++) {
      const cols = lines[i].split(',').map(c => c.trim());
      months.push(monthIdx >= 0 ? cols[monthIdx] : `M${i}`);
      revenue.push(Number(cols[revIdx]));
      netCashflow.push(Number(cols[netIdx]));
      if (flagIdx >= 0 && cols[flagIdx] === '1') flaggedCount += 1;
    }
    if (revenue.length !== 6) {
      throw new Error(`需要 6 个月数据，当前仅解析到 ${revenue.length} 行`);
    }
    return { months, revenue, netCashflow, flaggedCount };
  }

  return {
    REF_DATE,
    calcOperatingYears,
    checkConsistency,
    checkEligibility,
    checkMaterials,
    calcCashflowMetrics,
    parseCashflowCsv
  };
}));
