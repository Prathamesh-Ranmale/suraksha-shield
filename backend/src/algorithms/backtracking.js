/**
 * Core Backtracking Recommendation Engine (Express & MongoDB independent).
 *
 * Workflow:
 * 1. Validate requirements
 * 2. Deduplicate & pre-filter candidates (without mutating input)
 * 3. Run recursive backtracking with pruning, depth, candidate, and time safeguards
 * 4. Rank valid results using the separate scoring module
 * 5. Attach factual explanations for selected and rejected candidates
 */
const {
  validatePolicyConstraints,
  validatePortfolioConstraints,
  validateRequirements,
} = require('./constraintValidator');
const { scoreCandidate, normalizeWeights } = require('./scoring');
const {
  buildRecommendationSummary,
  buildRejectionRecord,
} = require('./recommendationExplainer');

const DEFAULT_LIMITS = Object.freeze({
  maxSingleCandidates: 100,
  maxPortfolioCandidates: 18,
  maxPortfolioSize: 3,
  maxResults: 50,
  maxExecutionMs: 250,
});

function buildPolicySnapshot(policy) {
  return {
    _id: policy._id || null,
    name: policy.name,
    type: policy.type,
    provider: policy.provider,
    premium: Number(policy.premium),
    coverage: Number(policy.coverage),
    riskLevel: policy.riskLevel,
    minAge: policy.minAge ?? 18,
    maxAge: policy.maxAge ?? 65,
    durationYears: policy.durationYears ?? 1,
    waitingPeriodDays: policy.waitingPeriodDays ?? 0,
    deductible: policy.deductible ?? 0,
    pricingBasis: policy.pricingBasis || 'indicative_sample',
    quoteSource: policy.quoteSource || 'Demonstration sample pricing',
    benefits: (policy.benefits || []).map((b) => (typeof b === 'string' ? b : b.title)),
  };
}

function deduplicatePolicies(policies) {
  const seen = new Set();
  const unique = [];
  for (const policy of policies) {
    if (!policy) continue;
    const key = policy._id
      ? String(policy._id)
      : `${String(policy.name).toLowerCase()}|${String(policy.provider).toLowerCase()}|${policy.type}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(policy);
    }
  }
  return unique;
}

function recommendPolicies(policies = [], requirements = {}, options = {}) {
  const startTime = Date.now();
  const reqCheck = validateRequirements(requirements);
  if (!reqCheck.valid) {
    const err = new Error(reqCheck.errors.join(' '));
    err.code = 'INVALID_REQUIREMENTS';
    err.statusCode = 400;
    err.details = reqCheck.errors;
    throw err;
  }

  const mode = options.mode === 'portfolio' ? 'portfolio' : 'single';
  const limits = { ...DEFAULT_LIMITS, ...(options.limits || {}) };
  const weightsUsed = normalizeWeights(options.scoringWeights);
  const now = options.now instanceof Date ? options.now : new Date();

  const totalScanned = Array.isArray(policies) ? policies.length : 0;
  const uniquePolicies = deduplicatePolicies(Array.isArray(policies) ? policies : []);

  const rejectedPolicies = [];
  const meta = {
    engine: 'backtracking',
    mode,
    totalScanned,
    duplicatesRemoved: totalScanned - uniquePolicies.length,
    candidatesAfterPrefilter: 0,
    branchesExplored: 0,
    branchesPruned: 0,
    executionTimeMs: 0,
    truncated: false,
  };

  if (uniquePolicies.length === 0) {
    meta.executionTimeMs = Date.now() - startTime;
    return {
      mode,
      scoringWeightsUsed: weightsUsed,
      recommendedResults: [],
      rejectedPolicies: [],
      algorithmMeta: meta,
    };
  }

  // Pre-validate base constraints & collect exact rejections before recursion
  const prefiltered = [];
  for (const policy of uniquePolicies) {
    const check = validatePolicyConstraints(policy, requirements, {
      now,
      ignoreIndividualBudgetCoverage: mode === 'portfolio',
    });

    if (!check.isEligible) {
      rejectedPolicies.push(buildRejectionRecord(policy, check));
      meta.branchesPruned += 1;
    } else {
      prefiltered.push({ policy, check });
    }
  }

  // Sort for deterministic exploration and stronger pruning in portfolio mode
  prefiltered.sort((a, b) => a.policy.premium - b.policy.premium || b.policy.coverage - a.policy.coverage);

  const maxCandidates =
    mode === 'portfolio' ? limits.maxPortfolioCandidates : limits.maxSingleCandidates;
  const candidates = prefiltered.slice(0, maxCandidates);
  if (prefiltered.length > maxCandidates) {
    meta.truncated = true;
  }
  meta.candidatesAfterPrefilter = candidates.length;

  const validResults = [];

  if (mode === 'single') {
    // Recursive backtracking exploration for single-policy selection
    function backtrackSingle(index, selected) {
      if (Date.now() - startTime > limits.maxExecutionMs) {
        meta.truncated = true;
        return;
      }
      if (validResults.length >= limits.maxResults) {
        meta.truncated = true;
        return;
      }
      meta.branchesExplored += 1;

      if (selected.length === 1) {
        validResults.push([...selected]);
        return;
      }
      if (index >= candidates.length) {
        return;
      }

      const candidate = candidates[index];
      // Re-verify inside backtracking step to guarantee strict correctness
      if (candidate.check.isEligible) {
        selected.push(candidate);
        backtrackSingle(index + 1, selected);
        selected.pop(); // backtrack
      } else {
        meta.branchesPruned += 1;
      }

      backtrackSingle(index + 1, selected);
    }

    backtrackSingle(0, []);
  } else {
    // Portfolio combination backtracking with aggregate budget, coverage & suffix pruning
    const budget = Number(requirements.budget);
    const minCoverage = Number(requirements.requiredCoverage || 0);
    const suffixMaxCoverage = new Array(candidates.length + 1).fill(0);
    for (let i = candidates.length - 1; i >= 0; i -= 1) {
      suffixMaxCoverage[i] = suffixMaxCoverage[i + 1] + Number(candidates[i].policy.coverage || 0);
    }

    function backtrackPortfolio(index, selected, currentPremium, currentCoverage) {
      if (Date.now() - startTime > limits.maxExecutionMs || validResults.length >= limits.maxResults) {
        meta.truncated = true;
        return;
      }
      meta.branchesExplored += 1;

      if (selected.length > 0) {
        const comboCheck = validatePortfolioConstraints(
          selected.map((c) => c.policy),
          requirements
        );
        if (comboCheck.isEligible) {
          validResults.push([...selected]);
        }
      }

      if (index >= candidates.length || selected.length >= limits.maxPortfolioSize) {
        return;
      }

      // Branch-and-bound pruning: remaining policies cannot meet minimum coverage
      if (currentCoverage + suffixMaxCoverage[index] < minCoverage) {
        meta.branchesPruned += 1;
        return;
      }

      const candidate = candidates[index];
      const nextPremium = currentPremium + Number(candidate.policy.premium || 0);
      const nextCoverage = currentCoverage + Number(candidate.policy.coverage || 0);

      // Include current policy if aggregate budget holds
      if (!Number.isFinite(budget) || nextPremium <= budget) {
        selected.push(candidate);
        backtrackPortfolio(index + 1, selected, nextPremium, nextCoverage);
        selected.pop(); // backtrack
      } else {
        meta.branchesPruned += 1;
      }

      // Exclude current policy
      backtrackPortfolio(index + 1, selected, currentPremium, currentCoverage);
    }

    backtrackPortfolio(0, [], 0, 0);
  }

  // Separate ranking stage using configurable scoring weights
  const scoredResults = validResults.map((group) => {
    const groupPolicies = group.map((g) => g.policy);
    const totalPremium = groupPolicies.reduce((s, p) => s + Number(p.premium || 0), 0);
    const totalCoverage = groupPolicies.reduce((s, p) => s + Number(p.coverage || 0), 0);
    const { score, scoreBreakdown } = scoreCandidate(groupPolicies, requirements, weightsUsed);
    const primaryChecks = group[0].check.checks;
    const matchedBenefits = [...new Set(group.flatMap((g) => g.check.matchedBenefits))];

    return {
      policyIds: groupPolicies.map((p) => p._id).filter(Boolean),
      policySnapshots: groupPolicies.map(buildPolicySnapshot),
      totalPremium,
      totalCoverage,
      score,
      scoreBreakdown,
      checks: primaryChecks,
      matchedBenefits,
      summary: buildRecommendationSummary(
        groupPolicies,
        primaryChecks,
        totalPremium,
        totalCoverage,
        mode
      ),
    };
  });

  scoredResults.sort((a, b) => b.score - a.score || a.totalPremium - b.totalPremium);
  meta.executionTimeMs = Date.now() - startTime;

  return {
    mode,
    scoringWeightsUsed: weightsUsed,
    recommendedResults: scoredResults,
    rejectedPolicies,
    algorithmMeta: meta,
  };
}

module.exports = {
  recommendPolicies,
  buildPolicySnapshot,
  deduplicatePolicies,
  DEFAULT_LIMITS,
};
