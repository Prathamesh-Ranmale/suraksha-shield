const { recommendPolicies } = require('../src/algorithms/backtracking');
const { validatePolicyConstraints } = require('../src/algorithms/constraintValidator');
const { scoreCandidate } = require('../src/algorithms/scoring');

const NOW = new Date('2026-06-01T00:00:00.000Z');

function makePolicy(overrides = {}) {
  return {
    _id: overrides._id || Math.random().toString(16).slice(2, 14),
    name: 'Standard Health Plan',
    type: 'health',
    provider: 'Star Health',
    premium: 6000,
    coverage: 500000,
    riskLevel: 'low',
    minAge: 18,
    maxAge: 65,
    status: 'active',
    validityStart: new Date('2025-01-01'),
    validityEnd: new Date('2030-12-31'),
    benefits: [{ title: 'Cashless Hospitalization' }, { title: 'Daycare Procedures' }],
    ...overrides,
  };
}

describe('Phase 7 Backtracking Recommendation Engine (12+ Edge Cases)', () => {
  test('1. All policies satisfy requirements', () => {
    const policies = [
      makePolicy({ _id: 'p1', name: 'Plan A', premium: 4000, coverage: 500000 }),
      makePolicy({ _id: 'p2', name: 'Plan B', premium: 6000, coverage: 700000 }),
    ];
    const res = recommendPolicies(
      policies,
      { category: 'health', budget: 10000, requiredCoverage: 400000, age: 30 },
      { now: NOW }
    );
    expect(res.recommendedResults).toHaveLength(2);
    expect(res.rejectedPolicies).toHaveLength(0);
    expect(res.algorithmMeta.engine).toBe('backtracking');
  });

  test('2. No policies satisfy requirements', () => {
    const policies = [
      makePolicy({ _id: 'p1', premium: 25000, coverage: 200000 }),
      makePolicy({ _id: 'p2', premium: 30000, coverage: 300000 }),
    ];
    const res = recommendPolicies(
      policies,
      { category: 'health', budget: 10000, requiredCoverage: 500000, age: 30 },
      { now: NOW }
    );
    expect(res.recommendedResults).toHaveLength(0);
    expect(res.rejectedPolicies).toHaveLength(2);
  });

  test('3. Premium exceeds budget explanation', () => {
    const res = recommendPolicies(
      [makePolicy({ _id: 'p1', premium: 15000 })],
      { category: 'health', budget: 10000, requiredCoverage: 300000 },
      { now: NOW }
    );
    expect(res.recommendedResults).toHaveLength(0);
    expect(res.rejectedPolicies[0].reasons).toContain('Premium exceeds budget.');
  });

  test('4. Coverage insufficient explanation', () => {
    const res = recommendPolicies(
      [makePolicy({ _id: 'p1', coverage: 200000 })],
      { category: 'health', budget: 10000, requiredCoverage: 500000 },
      { now: NOW }
    );
    expect(res.recommendedResults).toHaveLength(0);
    expect(res.rejectedPolicies[0].reasons).toContain('Coverage is insufficient.');
  });

  test('5. Age eligibility fails', () => {
    const res = recommendPolicies(
      [makePolicy({ _id: 'p1', minAge: 18, maxAge: 50 })],
      { category: 'health', budget: 10000, requiredCoverage: 300000, age: 58 },
      { now: NOW }
    );
    expect(res.recommendedResults).toHaveLength(0);
    expect(res.rejectedPolicies[0].reasons).toContain('Age eligibility fails.');
  });

  test('6. Wrong insurance category', () => {
    const res = recommendPolicies(
      [makePolicy({ _id: 'p1', type: 'car' })],
      { category: 'health', budget: 10000, requiredCoverage: 300000 },
      { now: NOW }
    );
    expect(res.recommendedResults).toHaveLength(0);
    expect(res.rejectedPolicies[0].reasons).toContain('Wrong insurance category.');
  });

  test('7. Inactive policies rejected', () => {
    const res = recommendPolicies(
      [makePolicy({ _id: 'p1', status: 'inactive' })],
      { category: 'health', budget: 10000, requiredCoverage: 300000 },
      { now: NOW }
    );
    expect(res.recommendedResults).toHaveLength(0);
    expect(res.rejectedPolicies[0].reasons).toContain('Policy is inactive.');
  });

  test('8. Expired policies rejected', () => {
    const res = recommendPolicies(
      [makePolicy({ _id: 'p1', validityEnd: new Date('2025-12-31') })],
      { category: 'health', budget: 10000, requiredCoverage: 300000 },
      { now: NOW }
    );
    expect(res.recommendedResults).toHaveLength(0);
    expect(res.rejectedPolicies[0].reasons).toContain(
      'Policy is expired or outside validity period.'
    );
  });

  test('9. Multiple eligible policies ranked by separate scoring module', () => {
    const policies = [
      makePolicy({
        _id: 'p1',
        name: 'Basic Plan',
        provider: 'Other Co',
        premium: 9500,
        coverage: 500000,
        benefits: [],
      }),
      makePolicy({
        _id: 'p2',
        name: 'Preferred Rich Plan',
        provider: 'Star Health',
        premium: 6000,
        coverage: 800000,
        benefits: [{ title: 'Cashless Hospitalization' }, { title: 'Daycare Procedures' }],
      }),
    ];
    const res = recommendPolicies(
      policies,
      {
        category: 'health',
        budget: 10000,
        requiredCoverage: 500000,
        preferredProviders: ['Star Health'],
        desiredBenefits: ['cashless'],
      },
      { now: NOW }
    );
    expect(res.recommendedResults).toHaveLength(2);
    expect(res.recommendedResults[0].policySnapshots[0].name).toBe('Preferred Rich Plan');
    expect(res.recommendedResults[0].score).toBeGreaterThan(res.recommendedResults[1].score);
  });

  test('10. Empty database / policy list returns safely', () => {
    const res = recommendPolicies(
      [],
      { category: 'health', budget: 10000, requiredCoverage: 300000 },
      { now: NOW }
    );
    expect(res.recommendedResults).toEqual([]);
    expect(res.rejectedPolicies).toEqual([]);
    expect(res.algorithmMeta.totalScanned).toBe(0);
  });

  test('11. Duplicate policies are deduplicated before recursion', () => {
    const p = makePolicy({ _id: 'dup1', name: 'Duplicate Plan' });
    const res = recommendPolicies(
      [p, { ...p }],
      { category: 'health', budget: 10000, requiredCoverage: 300000 },
      { now: NOW }
    );
    expect(res.recommendedResults).toHaveLength(1);
    expect(res.algorithmMeta.duplicatesRemoved).toBe(1);
  });

  test('12. Invalid requirements throw 400 error', () => {
    expect(() =>
      recommendPolicies([], { budget: -100, requiredCoverage: 500000 })
    ).toThrow(/Budget/);
  });

  test('13. Portfolio mode finds compatible combinations within aggregate budget', () => {
    const policies = [
      makePolicy({ _id: 'a', name: 'Base Cover', premium: 4000, coverage: 300000 }),
      makePolicy({ _id: 'b', name: 'Top-Up Cover', premium: 3500, coverage: 400000 }),
      makePolicy({ _id: 'c', name: 'Expensive Plan', premium: 9000, coverage: 350000 }),
    ];
    const res = recommendPolicies(
      policies,
      { category: 'health', budget: 8000, requiredCoverage: 600000, age: 30 },
      { mode: 'portfolio', now: NOW }
    );
    expect(res.recommendedResults.length).toBeGreaterThanOrEqual(1);
    const best = res.recommendedResults[0];
    expect(best.totalPremium).toBeLessThanOrEqual(8000);
    expect(best.totalCoverage).toBeGreaterThanOrEqual(600000);
    expect(best.policyIds.sort()).toEqual(['a', 'b']);
  });

  test('14. Performance safeguard finishes quickly on 200 policies', () => {
    const many = Array.from({ length: 200 }, (_, i) =>
      makePolicy({
        _id: `pol-${i}`,
        name: `Plan ${i}`,
        premium: 2000 + i * 50,
        coverage: 300000 + i * 10000,
      })
    );
    const res = recommendPolicies(
      many,
      { category: 'health', budget: 10000, requiredCoverage: 400000, age: 30 },
      { mode: 'single', now: NOW }
    );
    expect(res.algorithmMeta.executionTimeMs).toBeLessThan(250);
    expect(res.recommendedResults.length).toBeGreaterThan(0);
  });

  test('scoring module stays normalized & validatePolicyConstraints returns checks', () => {
    const policy = makePolicy();
    const check = validatePolicyConstraints(policy, { category: 'health', budget: 10000, requiredCoverage: 300000 }, { now: NOW });
    expect(check.isEligible).toBe(true);
    const scored = scoreCandidate([policy], { budget: 10000, requiredCoverage: 300000 });
    expect(scored.score).toBeGreaterThan(0);
    expect(scored.score).toBeLessThanOrEqual(100);
  });
});
