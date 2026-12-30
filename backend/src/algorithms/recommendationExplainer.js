/**
 * Generates auditable selection & rejection explanations strictly from constraint checks.
 */

function buildRecommendationSummary(policies, validationChecks, totalPremium, totalCoverage, mode) {
  const names = policies.map((p) => p.name).join(' + ');
  const passedCount = validationChecks.filter((c) => c.passed).length;
  const label = mode === 'portfolio' && policies.length > 1 ? 'Compatible portfolio' : 'Policy';

  return `${label} "${names}" passed ${passedCount}/${validationChecks.length} checks with total coverage ₹${totalCoverage.toLocaleString('en-IN')} at an indicative annual premium of ₹${totalPremium.toLocaleString('en-IN')}.`;
}

function buildRejectionRecord(policy, validationResult) {
  return {
    policyId: policy._id || null,
    policyName: policy.name || 'Unknown Policy',
    provider: policy.provider || '',
    reasons: validationResult.rejectionReasons,
    checks: validationResult.checks,
  };
}

module.exports = {
  buildRecommendationSummary,
  buildRejectionRecord,
};
