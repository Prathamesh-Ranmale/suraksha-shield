/**
 * Recommendation scoring module — strictly separated from backtracking.
 * Weights below are illustrative product defaults, NOT actuarial standards.
 */
const { DEFAULT_SCORING_WEIGHTS } = require('../config/constants');
const { getBenefitTitles } = require('./constraintValidator');

function normalizeWeights(customWeights = {}) {
  const merged = {
    coverageSuitability: Number(customWeights.coverageSuitability ?? DEFAULT_SCORING_WEIGHTS.coverageSuitability),
    premiumAffordability: Number(customWeights.premiumAffordability ?? DEFAULT_SCORING_WEIGHTS.premiumAffordability),
    benefitsSuitability: Number(customWeights.benefitsSuitability ?? DEFAULT_SCORING_WEIGHTS.benefitsSuitability),
    customerPreferences: Number(customWeights.customerPreferences ?? DEFAULT_SCORING_WEIGHTS.customerPreferences),
  };

  const sum = Object.values(merged).reduce((acc, v) => acc + (v > 0 ? v : 0), 0);
  if (sum <= 0) return { ...DEFAULT_SCORING_WEIGHTS };

  return {
    coverageSuitability: Number((merged.coverageSuitability / sum).toFixed(4)),
    premiumAffordability: Number((merged.premiumAffordability / sum).toFixed(4)),
    benefitsSuitability: Number((merged.benefitsSuitability / sum).toFixed(4)),
    customerPreferences: Number((merged.customerPreferences / sum).toFixed(4)),
  };
}

function clamp01(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

/**
 * Scores a single policy or a policy combination on a 0–100 scale.
 */
function scoreCandidate(policies, requirements, customWeights) {
  const weights = normalizeWeights(customWeights);
  const totalPremium = policies.reduce((s, p) => s + Number(p.premium || 0), 0);
  const totalCoverage = policies.reduce((s, p) => s + Number(p.coverage || 0), 0);

  const budget = Number(requirements.budget || totalPremium || 1);
  const requiredCoverage = Number(requirements.requiredCoverage || 0);

  // 1. Coverage suitability: rewards meeting target with comfortable headroom (caps at 2x target)
  let coverageScore = 1;
  if (requiredCoverage > 0) {
    const ratio = totalCoverage / requiredCoverage;
    coverageScore = ratio >= 1 ? clamp01(0.75 + Math.min(0.25, (ratio - 1) * 0.25)) : clamp01(ratio * 0.5);
  } else {
    coverageScore = clamp01(totalCoverage / Math.max(totalCoverage, 1000000));
  }

  // 2. Premium affordability: lower share of budget scores higher, balanced with value
  const affordabilityScore = budget > 0 ? clamp01(1 - totalPremium / (budget * 1.15)) : 0.5;

  // 3. Benefits suitability: match desired benefits, or documented benefit depth
  const desiredBenefits = Array.isArray(requirements.desiredBenefits)
    ? requirements.desiredBenefits.map((b) => String(b).trim().toLowerCase()).filter(Boolean)
    : [];
  const allBenefitTitles = [...new Set(policies.flatMap((p) => getBenefitTitles(p)))];
  let benefitsScore = 0.5;
  if (desiredBenefits.length > 0) {
    const matched = desiredBenefits.filter((want) =>
      allBenefitTitles.some((title) => title.toLowerCase().includes(want))
    );
    benefitsScore = clamp01(matched.length / desiredBenefits.length);
  } else {
    benefitsScore = clamp01(allBenefitTitles.length / 4);
  }

  // 4. Customer preferences: provider match + risk level alignment
  const preferredProviders = Array.isArray(requirements.preferredProviders)
    ? requirements.preferredProviders.map((p) => String(p).trim().toLowerCase()).filter(Boolean)
    : [];
  const reqRisk = String(requirements.riskPreference || 'any').toLowerCase();

  let providerPart = 0.7;
  if (preferredProviders.length > 0) {
    const hits = policies.filter((p) =>
      preferredProviders.includes(String(p.provider || '').trim().toLowerCase())
    ).length;
    providerPart = clamp01(hits / policies.length);
  }

  let riskPart = 0.8;
  if (reqRisk && reqRisk !== 'any') {
    const hits = policies.filter((p) => String(p.riskLevel || '').toLowerCase() === reqRisk).length;
    riskPart = clamp01(hits / policies.length);
  }

  const preferencesScore = 0.5 * providerPart + 0.5 * riskPart;

  const breakdown = {
    coverageSuitability: Number((coverageScore * 100).toFixed(1)),
    premiumAffordability: Number((affordabilityScore * 100).toFixed(1)),
    benefitsSuitability: Number((benefitsScore * 100).toFixed(1)),
    customerPreferences: Number((preferencesScore * 100).toFixed(1)),
  };

  const totalScore = Number(
    (
      breakdown.coverageSuitability * weights.coverageSuitability +
      breakdown.premiumAffordability * weights.premiumAffordability +
      breakdown.benefitsSuitability * weights.benefitsSuitability +
      breakdown.customerPreferences * weights.customerPreferences
    ).toFixed(2)
  );

  return { score: totalScore, scoreBreakdown: breakdown, weightsUsed: weights };
}

module.exports = { normalizeWeights, scoreCandidate };
