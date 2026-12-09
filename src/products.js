/**
 * 8 个公开小微融资产品规则库（快照日期：2026-12-09，对齐附录 A v1.1）
 * 按材料复杂度降序排列：房产抵押 -> 政府性融资担保 -> 纯信用
 * 注意：仅作课程 Demo 规则快照，不代表全国统一授信标准。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PrecheckProducts = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  const PRODUCTS = [
    {
      id: 'abc',
      name: '农业银行 · 抵押 e 贷',
      institution: '中国农业银行',
      type: '房产抵押',
      mode: '线上申请 + 线下提交',
      max: 1000,
      minYears: 1,
      excludedIndustries: ['房地产业', '金融业'],
      snapshotDate: '2026-12-09',
      materials: [
        '营业执照',
        '公司章程',
        '法定代表人身份证明',
        '企业主身份证',
        '配偶身份证及婚姻状况证明',
        '纳税证明',
        '近 6 个月银行流水',
        '不动产权证',
        '房产评估报告',
        '权属人同意抵押书面证明',
        '购销合同或采购订单',
        '贷款用途说明或经营计划'
      ]
    },
    {
      id: 'ccb_m',
      name: '建设银行 · 抵押快贷',
      institution: '中国建设银行',
      type: '房产抵押',
      mode: '线上审批 + 线下签约',
      max: 1000,
      minYears: 1,
      excludedIndustries: ['房地产业', '金融业'],
      snapshotDate: '2026-12-09',
      materials: [
        '营业执照',
        '实际控制人身份证及婚姻证明',
        '抵押人身份证及婚姻证明',
        '抵押物产权证',
        '银行流水',
        '经营合同',
        '纳税记录',
        '其他经营佐证材料'
      ]
    },
    {
      id: 'ccb_g',
      name: '建设银行 · 善担贷',
      institution: '中国建设银行',
      type: '政府性融资担保（保证）',
      mode: '线下审核 + 线上支用',
      max: 500,
      minYears: 1,
      excludedIndustries: [],
      snapshotDate: '2026-12-09',
      materials: [
        '营业执照',
        '公司章程',
        '近一年结算流水',
        '近三年财务报表及最新一期',
        '企业主身份证',
        '婚姻证明',
        '社保缴费及工资明细'
      ]
    },
    {
      id: 'ccb_t',
      name: '建设银行 · 云税贷',
      institution: '中国建设银行',
      type: '纯信用（以税授信）',
      mode: '全线上授权与申请',
      max: 500,
      minYears: 2,
      excludedIndustries: [],
      snapshotDate: '2026-12-09',
      materials: []
    },
    {
      id: 'ccb_c',
      name: '建设银行 · 信用快贷',
      institution: '中国建设银行',
      type: '纯信用',
      mode: '全线上',
      max: 500,
      minYears: 1,
      excludedIndustries: [],
      snapshotDate: '2026-12-09',
      materials: []
    },
    {
      id: 'icbc',
      name: '工商银行 · 经营快贷',
      institution: '中国工商银行',
      type: '纯信用',
      mode: '全线上',
      max: 500,
      minYears: 1,
      excludedIndustries: [],
      snapshotDate: '2026-12-09',
      materials: []
    },
    {
      id: 'webank',
      name: '微众银行 · 微业贷',
      institution: '微众银行',
      type: '纯信用',
      mode: '全线上',
      max: 1000,
      minYears: 2,
      excludedIndustries: [],
      snapshotDate: '2026-12-09',
      materials: []
    },
    {
      id: 'mybank',
      name: '网商银行 · 网商贷',
      institution: '网商银行',
      type: '纯信用',
      mode: '全线上',
      max: 300,
      minYears: 0.5,
      excludedIndustries: [],
      snapshotDate: '2026-12-09',
      materials: []
    }
  ];

  const DEFAULT_CLIENTS = [
    {
      id: 0,
      clientCode: 'C001',
      name: '张记餐饮管理有限公司',
      meta: '本次申请：抵押 e 贷',
      status: '材料待核对',
      defaultProductId: 'abc',
      consistency: {
        nameLic: '张记餐饮管理有限公司',
        nameCon: '张记餐饮管理有限公司',
        usccLic: '91440300MA5F2A7X',
        usccTax: '91440300MA5F2A7X',
        legalLic: '张叁',
        legalContract: '张三'
      },
      profile: {
        foundDate: '2021-03-02',
        amount: 80,
        ownerAge: 43,
        industry: '餐饮业',
        taxGrade: 'A',
        taxTotal: 20000,
        bankCount: 1
      },
      checkedMaterialIndices: [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11],
      cashflowSummary: {
        months: ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'],
        revenue: [22.0, 16.0, 10.0, 11.0, 17.0, 8.0],
        netCashflow: [12.0, 9.5, 6.8, 7.2, 8.9, 4.8],
        cashBal: 34.3,
        fixedCost: 8.2
      }
    },
    {
      id: 1,
      clientCode: 'C002',
      name: '李姐便利店',
      meta: '本次申请：云税贷',
      status: '待授权税务数据',
      defaultProductId: 'ccb_t',
      consistency: {
        nameLic: '深圳市南山区李姐便利店',
        nameCon: '深圳市南山区李姐便利店',
        usccLic: '91440300MA5H8K2P',
        usccTax: '91440300MA5H8K2P',
        legalLic: '李秀兰',
        legalContract: '李秀兰'
      },
      profile: {
        foundDate: '2023-05-15',
        amount: 30,
        ownerAge: 38,
        industry: '零售业',
        taxGrade: 'B',
        taxTotal: 8600,
        bankCount: 1
      },
      checkedMaterialIndices: [],
      cashflowSummary: {
        months: ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'],
        revenue: [9.2, 9.8, 9.5, 10.1, 9.6, 10.4],
        netCashflow: [2.1, 2.3, 2.0, 2.4, 2.2, 2.5],
        cashBal: 15.6,
        fixedCost: 3.0
      }
    },
    {
      id: 2,
      clientCode: 'C003',
      name: '王记汽修',
      meta: '尚未匹配产品（建议演练：善担贷）',
      status: '未开始',
      defaultProductId: 'ccb_g',
      consistency: {
        nameLic: '王记汽车维修服务部',
        nameCon: '王记汽车维修服务部',
        usccLic: '91440300MA5J9C1W',
        usccTax: '91440300MA5J9C1',
        legalLic: '王建国',
        legalContract: '王建国'
      },
      profile: {
        foundDate: '2026-03-10',
        amount: 120,
        ownerAge: 52,
        industry: '零售业',
        taxGrade: 'M',
        taxTotal: 4200,
        bankCount: 3
      },
      checkedMaterialIndices: [0, 1, 2, 4, 5],
      cashflowSummary: {
        months: ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'],
        revenue: [18.5, 12.0, 14.2, 9.5, 16.8, 11.0],
        netCashflow: [5.4, 2.8, 3.6, 1.5, 4.9, 2.2],
        cashBal: 18.0,
        fixedCost: 6.0
      }
    }
  ];

  return { PRODUCTS, DEFAULT_CLIENTS };
}));
