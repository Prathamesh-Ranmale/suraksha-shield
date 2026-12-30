const {
  Policy,
  PolicyBenefit,
  PolicyExclusion,
  Recommendation,
} = require('../models');

const VERIFIED_GLOSSARY = [
  {
    keywords: ['waiting period'],
    answer:
      'A waiting period is the initial duration specified in a policy during which certain illnesses or conditions are not covered for claims. Exact durations depend on the specific insurer policy wording.',
  },
  {
    keywords: ['deductible'],
    answer:
      'A deductible is the fixed amount you agree to pay out of pocket toward an eligible claim before the insurer pays the remaining covered amount per policy terms.',
  },
  {
    keywords: ['sum insured', 'coverage'],
    answer:
      'Sum insured (or coverage amount) is the maximum financial limit the insurer pays for eligible claims during the policy period, subject to terms, sub-limits, and exclusions.',
  },
  {
    keywords: ['claim settlement'],
    answer:
      'Claim settlement ratio reflects the proportion of claims settled by an insurer over a specific reporting period. Always check the reporting period and official regulatory source before comparing insurers.',
  },
  {
    keywords: ['family floater'],
    answer:
      'A family floater health plan covers multiple eligible family members under one shared sum insured limit, rather than separate individual limits for each member.',
  },
  {
    keywords: ['third-party', 'comprehensive'],
    answer:
      'Third-party motor insurance covers legal liability for injury or property damage caused to others. Comprehensive cover generally adds protection for own-vehicle damage and theft, subject to policy exclusions.',
  },
  {
    keywords: ['backtracking', 'recommend', 'algorithm'],
    answer:
      'Suraksha Shield uses a recursive backtracking engine to check mandatory constraints (category, status, validity, budget, minimum coverage, age eligibility) before applying a separate multi-factor scoring model to rank eligible candidates.',
  },
];

/**
 * Grounded insurance assistant — answers strictly from verified glossary entries
 * and stored database policy/benefit/exclusion/recommendation records.
 */
async function answerQuestion({ question, policyIds = [], recommendationId = null }, user) {
  const q = String(question || '').toLowerCase();
  const sources = [];
  const parts = [];

  // 1. Check rejection explanation query tied to a stored recommendation
  if (recommendationId && (q.includes('reject') || q.includes('why') || q.includes('fail'))) {
    const rec = await Recommendation.findOne({ _id: recommendationId, userId: user._id }).lean();
    if (rec && rec.rejectedPolicies.length > 0) {
      const sample = rec.rejectedPolicies.slice(0, 5);
      const summaryLines = sample.map(
        (r) => `• ${r.policyName} (${r.provider}): ${(r.reasons || []).join(' ')}`
      );
      parts.push(
        `Based on your saved recommendation (${rec.category}, budget ₹${rec.requirementsSnapshot?.budget}), these policies were rejected:\n${summaryLines.join('\n')}`
      );
      sources.push({ type: 'recommendation', id: String(rec._id) });
    }
  }

  // 2. Policy-specific facts from MongoDB
  if (Array.isArray(policyIds) && policyIds.length > 0) {
    const policies = await Policy.find({ _id: { $in: policyIds }, status: 'active' }).lean();
    if (policies.length > 0) {
      const [benefits, exclusions] = await Promise.all([
        PolicyBenefit.find({ policyId: { $in: policyIds }, isActive: true }).lean(),
        PolicyExclusion.find({ policyId: { $in: policyIds }, isActive: true }).lean(),
      ]);

      if (q.includes('difference') || q.includes('compare') || policies.length >= 2) {
        const lines = policies.map(
          (p) =>
            `• ${p.name} (${p.provider}): ₹${p.premium.toLocaleString('en-IN')}/yr indicative, ₹${p.coverage.toLocaleString('en-IN')} cover, ${p.waitingPeriodDays}d waiting, ₹${p.deductible} deductible, ages ${p.minAge}–${p.maxAge}.`
        );
        parts.push(`Here is a verified side-by-side summary from stored records:\n${lines.join('\n')}`);
        policies.forEach((p) => sources.push({ type: 'policy', id: String(p._id), name: p.name }));
      } else {
        const p = policies[0];
        const pBen = benefits.filter((b) => String(b.policyId) === String(p._id)).map((b) => b.title);
        const pExc = exclusions.filter((e) => String(e.policyId) === String(p._id)).map((e) => e.title);

        if (q.includes('exclu')) {
          parts.push(
            pExc.length
              ? `Recorded exclusions for ${p.name}: ${pExc.join(', ')}. Verify official policy wording for complete terms.`
              : `No exclusions are currently stored for ${p.name}. Please refer to the official insurer policy wording.`
          );
        } else if (q.includes('benefit') || q.includes('includ') || q.includes('cover')) {
          parts.push(
            pBen.length
              ? `Recorded benefits for ${p.name}: ${pBen.join(', ')}.`
              : `No detailed benefits are currently stored for ${p.name}.`
          );
        } else if (q.includes('wait')) {
          parts.push(`The stored waiting period for ${p.name} is ${p.waitingPeriodDays} day(s) (indicative record).`);
        } else if (q.includes('deduct')) {
          parts.push(`The stored deductible for ${p.name} is ₹${Number(p.deductible || 0).toLocaleString('en-IN')} (indicative record).`);
        } else {
          parts.push(
            `${p.name} (${p.provider}) — ${p.type} plan, indicative premium ₹${p.premium.toLocaleString('en-IN')}/yr, coverage ₹${p.coverage.toLocaleString('en-IN')}, ages ${p.minAge}–${p.maxAge}.`
          );
        }
        sources.push({ type: 'policy', id: String(p._id), name: p.name });
      }
    }
  }

  // 3. Verified glossary match
  for (const entry of VERIFIED_GLOSSARY) {
    if (entry.keywords.some((kw) => q.includes(kw))) {
      parts.push(entry.answer);
      sources.push({ type: 'glossary', topic: entry.keywords[0] });
    }
  }

  // Safe fallback — never invent facts
  if (parts.length === 0) {
    return {
      answer:
        'I can only answer using verified platform records and standard insurance definitions (waiting periods, deductibles, sum insured, recorded policy benefits/exclusions, policy comparisons, or recommendation rejection reasons). Please select a policy or ask about one of those topics.',
      grounded: true,
      sources: [],
      disclaimer: 'Responses do not constitute legal, tax, or underwriting advice and make no coverage guarantees.',
    };
  }

  return {
    answer: parts.join('\n\n'),
    grounded: true,
    sources,
    disclaimer: 'Responses are generated strictly from stored demonstration data and standard definitions. Always verify official insurer policy wording.',
  };
}

module.exports = { answerQuestion };
