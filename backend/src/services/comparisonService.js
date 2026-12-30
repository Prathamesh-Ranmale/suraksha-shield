const {
  Policy,
  PolicyBenefit,
  PolicyExclusion,
  EligibilityRule,
  Comparison,
} = require('../models');
const AppError = require('../utils/AppError');
const { generateComparisonPdf } = require('../utils/pdfGenerator');

async function buildComparisonSnapshots(policyIds) {
  const uniqueIds = [...new Set(policyIds.map(String))];
  if (uniqueIds.length < 2 || uniqueIds.length > 4) {
    throw new AppError('Please select between 2 and 4 distinct policies to compare.', 400, 'INVALID_COMPARISON_COUNT');
  }

  const policies = await Policy.find({ _id: { $in: uniqueIds }, status: 'active' })
    .populate('providerId', 'name website isVerified claimSettlementInfo')
    .lean();

  if (policies.length < 2) {
    throw new AppError('At least 2 active policies are required for comparison.', 404, 'POLICIES_NOT_FOUND');
  }

  const ids = policies.map((p) => p._id);
  const [benefits, exclusions, rules] = await Promise.all([
    PolicyBenefit.find({ policyId: { $in: ids }, isActive: true }).lean(),
    PolicyExclusion.find({ policyId: { $in: ids }, isActive: true }).lean(),
    EligibilityRule.find({ policyId: { $in: ids }, isActive: true }).lean(),
  ]);

  const snapshots = policies.map((p) => ({
    _id: p._id,
    name: p.name,
    type: p.type,
    provider: p.provider,
    premium: p.premium,
    coverage: p.coverage,
    riskLevel: p.riskLevel,
    minAge: p.minAge,
    maxAge: p.maxAge,
    durationYears: p.durationYears,
    waitingPeriodDays: p.waitingPeriodDays,
    deductible: p.deductible,
    addOns: p.addOns || [],
    pricingBasis: p.pricingBasis,
    quoteSource: p.quoteSource,
    officialUrl: p.officialUrl || p.providerId?.website || '',
    claimSettlementInfo:
      p.claimSettlementInfo?.ratioPercent != null
        ? p.claimSettlementInfo
        : p.providerId?.claimSettlementInfo || null,
    documents: (p.documents || []).filter((d) => d.isActive !== false).map((d) => ({
      _id: d._id,
      title: d.title,
      documentType: d.documentType,
    })),
    benefits: benefits.filter((b) => String(b.policyId) === String(p._id)).map((b) => b.title),
    exclusions: exclusions.filter((e) => String(e.policyId) === String(p._id)).map((e) => e.title),
    eligibilityRules: rules.filter((r) => String(r.policyId) === String(p._id)).map((r) => r.description || `${r.ruleType} ${r.operator}`),
  }));

  // Highlight fields that differ across selected policies
  const fieldsToCheck = ['premium', 'coverage', 'durationYears', 'waitingPeriodDays', 'deductible', 'riskLevel', 'minAge', 'maxAge'];
  const differences = {};
  for (const field of fieldsToCheck) {
    const vals = new Set(snapshots.map((s) => JSON.stringify(s[field])));
    differences[field] = vals.size > 1;
  }

  return { snapshots, differences, validIds: ids };
}

async function createComparison(user, payload) {
  const { snapshots, differences, validIds } = await buildComparisonSnapshots(payload.policyIds);
  const title =
    payload.title ||
    snapshots.map((s) => s.name).slice(0, 3).join(' vs ');

  const comparison = await Comparison.create({
    userId: user._id,
    policyIds: validIds,
    policySnapshots: snapshots,
    title,
    notes: payload.notes || '',
  });

  return { comparison: comparison.toObject(), differences };
}

async function getComparisonById(id, user) {
  const comparison = await Comparison.findById(id).lean();
  if (!comparison) {
    throw new AppError('Comparison not found.', 404, 'COMPARISON_NOT_FOUND');
  }
  if (user.role !== 'admin' && String(comparison.userId) !== String(user._id)) {
    throw new AppError('You do not have access to this comparison.', 403, 'FORBIDDEN');
  }

  const fieldsToCheck = ['premium', 'coverage', 'durationYears', 'waitingPeriodDays', 'deductible', 'riskLevel'];
  const differences = {};
  for (const field of fieldsToCheck) {
    const vals = new Set((comparison.policySnapshots || []).map((s) => JSON.stringify(s[field])));
    differences[field] = vals.size > 1;
  }

  return { comparison, differences };
}

async function getComparisonHistory(userId, query = {}) {
  const page = query.page || 1;
  const limit = query.limit || 12;
  const [comparisons, total] = await Promise.all([
    Comparison.find({ userId })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Comparison.countDocuments({ userId }),
  ]);

  return {
    comparisons,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

async function getComparisonPdf(id, user) {
  const { comparison } = await getComparisonById(id, user);
  const buffer = await generateComparisonPdf(comparison);
  return { buffer, fileName: `comparison-${comparison._id}.pdf` };
}

module.exports = {
  buildComparisonSnapshots,
  createComparison,
  getComparisonById,
  getComparisonHistory,
  getComparisonPdf,
};
