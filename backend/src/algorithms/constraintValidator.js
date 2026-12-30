/**
 * Pure constraint validation module for the backtracking engine.
 * Zero Express or MongoDB dependencies.
 */

function normalizeText(value) {
  return String(value || '').trim().toLowerCase();
}

function getBenefitTitles(policy) {
  const raw = policy.benefits || [];
  return raw
    .map((b) => (typeof b === 'string' ? b : b && b.title ? b.title : ''))
    .filter(Boolean);
}

/**
 * Evaluates a single policy against customer requirements.
 * Every check produces an auditable { constraint, passed, message } entry.
 */
function validatePolicyConstraints(policy, requirements, options = {}) {
  const now = options.now instanceof Date ? options.now : new Date();
  const ignoreIndividualBudgetCoverage = Boolean(options.ignoreIndividualBudgetCoverage);

  const checks = [];
  const rejectionReasons = [];

  // 1. Policy status
  const isActive = (policy.status || 'active') === 'active';
  checks.push({
    constraint: 'status',
    passed: isActive,
    message: isActive
      ? 'Policy is currently active.'
      : `Policy is inactive/unavailable (status: ${policy.status}).`,
  });
  if (!isActive) rejectionReasons.push('Policy is inactive.');

  // 2. Policy validity dates
  const start = policy.validityStart ? new Date(policy.validityStart) : null;
  const end = policy.validityEnd ? new Date(policy.validityEnd) : null;
  const isNotExpired = (!start || start <= now) && (!end || end >= now);
  checks.push({
    constraint: 'validity',
    passed: isNotExpired,
    message: isNotExpired
      ? 'Policy is within its validity period.'
      : 'Policy has expired or is not yet valid.',
  });
  if (!isNotExpired) rejectionReasons.push('Policy is expired or outside validity period.');

  // 3. Insurance category
  const reqCategory = normalizeText(requirements.category);
  const policyType = normalizeText(policy.type);
  const categoryMatches = !reqCategory || reqCategory === 'all' || policyType === reqCategory;
  checks.push({
    constraint: 'category',
    passed: categoryMatches,
    message: categoryMatches
      ? `Matches requested category (${policy.type}).`
      : `Wrong insurance category (policy is ${policy.type}, requested ${requirements.category}).`,
  });
  if (!categoryMatches) rejectionReasons.push('Wrong insurance category.');

  // 4. Premium budget
  const budget = Number(requirements.budget);
  const premium = Number(policy.premium);
  const budgetOk =
    ignoreIndividualBudgetCoverage || !Number.isFinite(budget) || premium <= budget;
  checks.push({
    constraint: 'budget',
    passed: budgetOk,
    message: budgetOk
      ? `Annual premium (₹${premium.toLocaleString('en-IN')}) is within budget (₹${budget.toLocaleString('en-IN')}).`
      : `Premium (₹${premium.toLocaleString('en-IN')}) exceeds budget (₹${budget.toLocaleString('en-IN')}).`,
  });
  if (!budgetOk) rejectionReasons.push('Premium exceeds budget.');

  // 5. Coverage requirement
  const minCoverage = Number(requirements.requiredCoverage || 0);
  const maxCoverage =
    requirements.maxCoverage != null && requirements.maxCoverage !== ''
      ? Number(requirements.maxCoverage)
      : null;
  const coverage = Number(policy.coverage);
  const coverageOk =
    ignoreIndividualBudgetCoverage ||
    (coverage >= minCoverage && (maxCoverage === null || coverage <= maxCoverage));
  checks.push({
    constraint: 'coverage',
    passed: coverageOk,
    message: coverageOk
      ? `Coverage (₹${coverage.toLocaleString('en-IN')}) meets minimum requirement (₹${minCoverage.toLocaleString('en-IN')}).`
      : coverage < minCoverage
        ? `Coverage (₹${coverage.toLocaleString('en-IN')}) is below minimum requirement (₹${minCoverage.toLocaleString('en-IN')}).`
        : `Coverage (₹${coverage.toLocaleString('en-IN')}) exceeds maximum filter (₹${maxCoverage.toLocaleString('en-IN')}).`,
  });
  if (!coverageOk) {
    rejectionReasons.push(
      coverage < minCoverage ? 'Coverage is insufficient.' : 'Coverage exceeds maximum limit.'
    );
  }

  // 6. Age eligibility
  const hasAge = requirements.age !== undefined && requirements.age !== null && requirements.age !== '';
  const age = hasAge ? Number(requirements.age) : null;
  const minAge = policy.minAge != null ? Number(policy.minAge) : 0;
  const maxAge = policy.maxAge != null ? Number(policy.maxAge) : 120;
  const ageOk = !hasAge || (age >= minAge && age <= maxAge);
  checks.push({
    constraint: 'age_eligibility',
    passed: ageOk,
    message: ageOk
      ? hasAge
        ? `Age ${age} is within eligible range (${minAge}–${maxAge} years).`
        : `No age specified (policy supports ${minAge}–${maxAge} years).`
      : `Age ${age} fails eligibility (${minAge}–${maxAge} years required).`,
  });
  if (!ageOk) rejectionReasons.push('Age eligibility fails.');

  // 7. Risk preference (soft by default unless strictRisk is true)
  const reqRisk = normalizeText(requirements.riskPreference);
  const policyRisk = normalizeText(policy.riskLevel);
  const riskMatches = !reqRisk || reqRisk === 'any' || policyRisk === reqRisk;
  const strictRisk = Boolean(requirements.strictRisk);
  checks.push({
    constraint: 'risk_preference',
    passed: riskMatches || !strictRisk,
    message: riskMatches
      ? `Matches risk preference (${policy.riskLevel}).`
      : `Policy risk (${policy.riskLevel}) differs from preferred (${requirements.riskPreference}).`,
  });
  if (strictRisk && !riskMatches) rejectionReasons.push('Risk level does not match preference.');

  // 8. Provider preference (informational match for scoring, strict only if requested)
  const preferredProviders = Array.isArray(requirements.preferredProviders)
    ? requirements.preferredProviders.map(normalizeText).filter(Boolean)
    : [];
  const providerMatches =
    preferredProviders.length === 0 || preferredProviders.includes(normalizeText(policy.provider));
  checks.push({
    constraint: 'provider_preference',
    passed: providerMatches,
    message:
      preferredProviders.length === 0
        ? 'No specific provider preference requested.'
        : providerMatches
          ? `Matches preferred provider (${policy.provider}).`
          : `Provider (${policy.provider}) is outside preferred list.`,
  });

  // 9. Benefit match (informational for scoring)
  const desiredBenefits = Array.isArray(requirements.desiredBenefits)
    ? requirements.desiredBenefits.map(normalizeText).filter(Boolean)
    : [];
  const policyBenefits = getBenefitTitles(policy);
  const matchedBenefits = desiredBenefits.length
    ? policyBenefits.filter((title) =>
        desiredBenefits.some((want) => normalizeText(title).includes(want))
      )
    : policyBenefits.slice(0, 3);

  checks.push({
    constraint: 'benefits',
    passed: desiredBenefits.length === 0 || matchedBenefits.length > 0,
    message:
      desiredBenefits.length === 0
        ? `${policyBenefits.length} documented benefit(s) available.`
        : matchedBenefits.length > 0
          ? `Matched ${matchedBenefits.length} of ${desiredBenefits.length} desired benefit(s).`
          : 'No desired benefits directly matched.',
  });

  return {
    isEligible: rejectionReasons.length === 0,
    checks,
    rejectionReasons,
    matchedBenefits,
    providerMatches,
    riskMatches,
  };
}

/**
 * Validates aggregate constraints for a combination/portfolio of policies.
 */
function validatePortfolioConstraints(selectedPolicies, requirements) {
  const totalPremium = selectedPolicies.reduce((sum, p) => sum + Number(p.premium || 0), 0);
  const totalCoverage = selectedPolicies.reduce((sum, p) => sum + Number(p.coverage || 0), 0);
  const budget = Number(requirements.budget);
  const minCoverage = Number(requirements.requiredCoverage || 0);
  const maxCoverage =
    requirements.maxCoverage != null && requirements.maxCoverage !== ''
      ? Number(requirements.maxCoverage)
      : null;

  const budgetOk = !Number.isFinite(budget) || totalPremium <= budget;
  const coverageOk = totalCoverage >= minCoverage && (maxCoverage === null || totalCoverage <= maxCoverage);

  // Deduplicate exact same policy IDs
  const ids = selectedPolicies.map((p) => String(p._id || p.id || p.name));
  const uniqueIdsOk = new Set(ids).size === ids.length;

  return {
    isEligible: selectedPolicies.length > 0 && budgetOk && coverageOk && uniqueIdsOk,
    totalPremium,
    totalCoverage,
    budgetOk,
    coverageOk,
    uniqueIdsOk,
  };
}

/**
 * Validates incoming customer requirements object before running backtracking.
 */
function validateRequirements(requirements) {
  const errors = [];
  if (!requirements || typeof requirements !== 'object') {
    return { valid: false, errors: ['Requirements object is required.'] };
  }

  const budget = Number(requirements.budget);
  if (!Number.isFinite(budget) || budget < 0) {
    errors.push('Budget must be a non-negative number.');
  }

  const requiredCoverage = Number(requirements.requiredCoverage ?? 0);
  if (!Number.isFinite(requiredCoverage) || requiredCoverage < 0) {
    errors.push('Required coverage must be a non-negative number.');
  }

  if (requirements.maxCoverage != null && requirements.maxCoverage !== '') {
    const maxCoverage = Number(requirements.maxCoverage);
    if (!Number.isFinite(maxCoverage) || maxCoverage < requiredCoverage) {
      errors.push('Maximum coverage must be greater than or equal to required coverage.');
    }
  }

  if (requirements.age != null && requirements.age !== '') {
    const age = Number(requirements.age);
    if (!Number.isFinite(age) || age < 0 || age > 120) {
      errors.push('Age must be between 0 and 120.');
    }
  }

  return { valid: errors.length === 0, errors };
}

module.exports = {
  validatePolicyConstraints,
  validatePortfolioConstraints,
  validateRequirements,
  getBenefitTitles,
};
