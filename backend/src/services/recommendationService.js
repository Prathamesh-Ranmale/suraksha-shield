const {
  Policy,
  PolicyBenefit,
  UserRequirement,
  Recommendation,
} = require('../models');
const { recommendPolicies } = require('../algorithms/backtracking');
const AppError = require('../utils/AppError');
const { generateRecommendationPdf } = require('../utils/pdfGenerator');

async function generateRecommendation(user, payload) {
  // Fetch all policies (active/inactive/expired if same category) so we can also
  // return accurate rejection explanations for inactive/expired candidates when requested.
  const categoryFilter =
    payload.category && payload.category !== 'all'
      ? { type: payload.category.toLowerCase() }
      : {};

  const policies = await Policy.find(categoryFilter)
    .populate('providerId', 'name slug isVerified claimSettlementInfo')
    .lean();

  const policyIds = policies.map((p) => p._id);
  const benefits = await PolicyBenefit.find({ policyId: { $in: policyIds }, isActive: true })
    .select('policyId title')
    .lean();

  const benefitsByPolicy = new Map();
  for (const b of benefits) {
    const key = String(b.policyId);
    if (!benefitsByPolicy.has(key)) benefitsByPolicy.set(key, []);
    benefitsByPolicy.get(key).push({ title: b.title });
  }

  const enrichedPolicies = policies.map((p) => ({
    ...p,
    benefits: benefitsByPolicy.get(String(p._id)) || [],
  }));

  // Persist requirement snapshot
  const requirementDoc = await UserRequirement.create({
    userId: user._id,
    category: payload.category,
    budget: payload.budget,
    requiredCoverage: payload.requiredCoverage,
    maxCoverage: payload.maxCoverage ?? null,
    riskPreference: payload.riskPreference || 'any',
    preferredProviders: payload.preferredProviders || [],
    paymentFrequency: payload.paymentFrequency || 'annual',
    age: payload.age ?? null,
    desiredBenefits: payload.desiredBenefits || [],
    categoryDetails: payload.categoryDetails || {},
    sensitiveDataConsent: Boolean(payload.sensitiveDataConsent),
  });

  // Execute Express-independent backtracking engine
  const result = recommendPolicies(enrichedPolicies, payload, {
    mode: payload.mode || 'single',
    scoringWeights: payload.scoringWeights,
  });

  const savedRec = await Recommendation.create({
    userId: user._id,
    requirementId: requirementDoc._id,
    category: payload.category,
    mode: result.mode,
    requirementsSnapshot: payload,
    scoringWeightsUsed: result.scoringWeightsUsed,
    recommendedResults: result.recommendedResults,
    rejectedPolicies: result.rejectedPolicies,
    algorithmMeta: result.algorithmMeta,
  });

  return savedRec;
}

async function getRecommendationById(id, user) {
  const rec = await Recommendation.findById(id).lean();
  if (!rec) {
    throw new AppError('Recommendation not found.', 404, 'RECOMMENDATION_NOT_FOUND');
  }
  if (user.role !== 'admin' && String(rec.userId) !== String(user._id)) {
    throw new AppError('You do not have access to this recommendation.', 403, 'FORBIDDEN');
  }
  return rec;
}

async function getRecommendationHistory(userId, query = {}) {
  const page = query.page || 1;
  const limit = query.limit || 12;
  const filter = { userId };

  const [recommendations, total] = await Promise.all([
    Recommendation.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Recommendation.countDocuments(filter),
  ]);

  return {
    recommendations,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

async function deleteRecommendation(id, user) {
  const rec = await Recommendation.findById(id);
  if (!rec) {
    throw new AppError('Recommendation not found.', 404, 'RECOMMENDATION_NOT_FOUND');
  }
  if (user.role !== 'admin' && String(rec.userId) !== String(user._id)) {
    throw new AppError('You do not have access to delete this recommendation.', 403, 'FORBIDDEN');
  }
  await rec.deleteOne();
}

async function getRecommendationPdf(id, user) {
  const rec = await getRecommendationById(id, user);
  const buffer = await generateRecommendationPdf(rec);
  return { buffer, fileName: `recommendation-${rec._id}.pdf` };
}

module.exports = {
  generateRecommendation,
  getRecommendationById,
  getRecommendationHistory,
  deleteRecommendation,
  getRecommendationPdf,
};
