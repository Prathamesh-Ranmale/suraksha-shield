const {
  Policy,
  Provider,
  PolicyBenefit,
  PolicyExclusion,
  EligibilityRule,
} = require('../models');
const { ROLES } = require('../config/constants');
const AppError = require('../utils/AppError');
const { escapeRegex } = require('../utils/regexEscape');
const { recordAuditLog } = require('../utils/audit');
const { slugifyProvider } = require('./providerService');
const { createPolicySchema } = require('../validators/policyValidators');

const SORT_MAP = {
  premium_asc: { premium: 1 },
  premium_desc: { premium: -1 },
  coverage_asc: { coverage: 1 },
  coverage_desc: { coverage: -1 },
  newest: { createdAt: -1 },
  name_asc: { name: 1 },
};

async function listPolicies(query = {}, viewer = null) {
  const page = query.page || 1;
  const limit = query.limit || 12;
  const filter = {};
  const isAdmin = viewer && viewer.role === ROLES.ADMIN;

  // Non-admins only ever see active policies
  if (isAdmin) {
    if (query.status && query.status !== 'all') {
      filter.status = query.status;
    }
  } else {
    filter.status = 'active';
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ name: regex }, { provider: regex }, { description: regex }];
  }

  if (query.type && query.type !== 'all') {
    const normalizedType = query.type.toLowerCase() === 'vehicle' ? 'car' : query.type.toLowerCase();
    filter.type = normalizedType;
  }

  if (query.provider) {
    filter.provider = new RegExp(escapeRegex(query.provider), 'i');
  }
  if (query.providerId) {
    filter.providerId = query.providerId;
  }
  if (query.riskLevel && query.riskLevel !== 'all') {
    filter.riskLevel = query.riskLevel;
  }

  if (query.minPremium != null || query.maxPremium != null) {
    filter.premium = {};
    if (query.minPremium != null) filter.premium.$gte = query.minPremium;
    if (query.maxPremium != null) filter.premium.$lte = query.maxPremium;
  }

  if (query.minCoverage != null || query.maxCoverage != null) {
    filter.coverage = {};
    if (query.minCoverage != null) filter.coverage.$gte = query.minCoverage;
    if (query.maxCoverage != null) filter.coverage.$lte = query.maxCoverage;
  }

  if (query.age != null) {
    filter.minAge = { $lte: query.age };
    filter.maxAge = { $gte: query.age };
  }

  if (query.durationYears != null) {
    filter.durationYears = { $gte: query.durationYears };
  }

  if (query.benefit) {
    const matchingPolicyIds = await PolicyBenefit.distinct('policyId', {
      title: new RegExp(escapeRegex(query.benefit), 'i'),
      isActive: true,
    });
    filter._id = { $in: matchingPolicyIds };
  }

  const sort = SORT_MAP[query.sortBy] || { premium: 1 };

  const [policies, total] = await Promise.all([
    Policy.find(filter)
      .populate('providerId', 'name slug logoUrl website isVerified claimSettlementInfo')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Policy.countDocuments(filter),
  ]);

  return {
    policies,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function getFilterMetadata() {
  const [categories, providers, riskLevels, benefitTitles, priceStats] = await Promise.all([
    Policy.distinct('type', { status: 'active' }),
    Provider.find({ isActive: true }).select('name slug isVerified').sort({ name: 1 }).lean(),
    Policy.distinct('riskLevel', { status: 'active' }),
    PolicyBenefit.distinct('title', { isActive: true }),
    Policy.aggregate([
      { $match: { status: 'active' } },
      {
        $group: {
          _id: null,
          minPremium: { $min: '$premium' },
          maxPremium: { $max: '$premium' },
          minCoverage: { $min: '$coverage' },
          maxCoverage: { $max: '$coverage' },
          totalActive: { $sum: 1 },
        },
      },
    ]),
  ]);

  return {
    categories: categories.sort(),
    providers,
    riskLevels: riskLevels.sort(),
    benefits: benefitTitles.sort().slice(0, 50),
    ranges: priceStats[0] || {
      minPremium: 0,
      maxPremium: 0,
      minCoverage: 0,
      maxCoverage: 0,
      totalActive: 0,
    },
  };
}

async function getPolicyById(id, viewer = null) {
  const policy = await Policy.findById(id)
    .populate('providerId', 'name slug description logoUrl website contactEmail contactPhone isVerified claimSettlementInfo')
    .lean();

  if (!policy) {
    throw new AppError('Policy not found.', 404, 'POLICY_NOT_FOUND');
  }

  const isAdmin = viewer && viewer.role === ROLES.ADMIN;
  if (!isAdmin && policy.status !== 'active') {
    throw new AppError('Policy is no longer available.', 404, 'POLICY_NOT_FOUND');
  }

  const [benefits, exclusions, eligibilityRules] = await Promise.all([
    PolicyBenefit.find({ policyId: id, isActive: true }).sort({ isCore: -1, title: 1 }).lean(),
    PolicyExclusion.find({ policyId: id, isActive: true }).sort({ title: 1 }).lean(),
    EligibilityRule.find({ policyId: id, isActive: true }).lean(),
  ]);

  return {
    ...policy,
    benefits,
    exclusions,
    eligibilityRules,
  };
}

async function resolveProviderRef(providerName, providerId) {
  if (providerId) {
    const prov = await Provider.findById(providerId).lean();
    if (!prov) {
      throw new AppError('Referenced provider not found.', 404, 'PROVIDER_NOT_FOUND');
    }
    return { providerId: prov._id, providerName: prov.name };
  }
  const slug = slugifyProvider(providerName);
  const existing = await Provider.findOne({ slug }).lean();
  if (existing) {
    return { providerId: existing._id, providerName: existing.name };
  }
  return { providerId: null, providerName };
}

async function createPolicy(payload, actor, req = null) {
  const normalizedType = payload.type === 'vehicle' ? 'car' : payload.type.toLowerCase();
  const { providerId, providerName } = await resolveProviderRef(
    payload.provider,
    payload.providerId
  );

  const policy = await Policy.create({
    ...payload,
    type: normalizedType,
    provider: providerName,
    providerId,
    createdBy: actor._id,
    updatedBy: actor._id,
  });

  await recordAuditLog({
    actor,
    action: 'POLICY_CREATED',
    entityType: 'Policy',
    entityId: policy._id,
    changes: { name: policy.name, type: policy.type, premium: policy.premium },
    req,
  });

  return policy;
}

async function updatePolicy(id, payload, actor, req = null) {
  const policy = await Policy.findById(id);
  if (!policy) {
    throw new AppError('Policy not found.', 404, 'POLICY_NOT_FOUND');
  }

  const prevPremium = policy.premium;
  const prevStatus = policy.status;

  if (payload.type) {
    payload.type = payload.type === 'vehicle' ? 'car' : payload.type.toLowerCase();
  }
  if (payload.provider || payload.providerId) {
    const { providerId, providerName } = await resolveProviderRef(
      payload.provider || policy.provider,
      payload.providerId
    );
    payload.provider = providerName;
    payload.providerId = providerId;
  }

  const mergedMinAge = payload.minAge ?? policy.minAge;
  const mergedMaxAge = payload.maxAge ?? policy.maxAge;
  if (mergedMaxAge < mergedMinAge) {
    throw new AppError('maxAge must be greater than or equal to minAge.', 400, 'VALIDATION_ERROR');
  }

  const mergedStart = payload.validityStart ?? policy.validityStart;
  const mergedEnd = payload.validityEnd ?? policy.validityEnd;
  if (mergedStart && mergedEnd && mergedEnd < mergedStart) {
    throw new AppError('validityEnd must be on or after validityStart.', 400, 'VALIDATION_ERROR');
  }

  Object.assign(policy, payload);
  policy.version = (policy.version || 1) + 1;
  policy.updatedBy = actor._id;
  await policy.save();

  await recordAuditLog({
    actor,
    action:
      prevStatus !== policy.status && policy.status !== 'active'
        ? 'POLICY_DEACTIVATED'
        : 'POLICY_UPDATED',
    entityType: 'Policy',
    entityId: policy._id,
    changes: {
      fields: Object.keys(payload),
      premiumChange:
        prevPremium !== policy.premium ? { from: prevPremium, to: policy.premium } : undefined,
      statusChange:
        prevStatus !== policy.status ? { from: prevStatus, to: policy.status } : undefined,
    },
    req,
  });

  return policy;
}

async function updatePolicyStatus(id, status, actor, req = null) {
  return updatePolicy(id, { status }, actor, req);
}

/**
 * Safe soft-delete / archive: preserves historical references in savedPolicies,
 * recommendations, comparisons, and enquiries.
 */
async function archivePolicy(id, actor, req = null) {
  const policy = await Policy.findById(id);
  if (!policy) {
    throw new AppError('Policy not found.', 404, 'POLICY_NOT_FOUND');
  }
  policy.status = 'archived';
  policy.version = (policy.version || 1) + 1;
  policy.updatedBy = actor._id;
  await policy.save();

  await recordAuditLog({
    actor,
    action: 'POLICY_ARCHIVED',
    entityType: 'Policy',
    entityId: policy._id,
    changes: { name: policy.name },
    req,
  });

  return policy;
}

// --- Sub-resources: Benefits, Exclusions, Eligibility Rules ---

async function ensurePolicyExists(policyId) {
  const exists = await Policy.exists({ _id: policyId });
  if (!exists) {
    throw new AppError('Policy not found.', 404, 'POLICY_NOT_FOUND');
  }
}

async function addBenefit(policyId, payload, actor, req = null) {
  await ensurePolicyExists(policyId);
  const benefit = await PolicyBenefit.create({ ...payload, policyId });
  await recordAuditLog({
    actor,
    action: 'POLICY_BENEFIT_ADDED',
    entityType: 'PolicyBenefit',
    entityId: benefit._id,
    metadata: { policyId },
    req,
  });
  return benefit;
}

async function removeBenefit(policyId, itemId, actor, req = null) {
  const benefit = await PolicyBenefit.findOneAndUpdate(
    { _id: itemId, policyId },
    { isActive: false },
    { new: true }
  );
  if (!benefit) throw new AppError('Benefit not found.', 404, 'BENEFIT_NOT_FOUND');
  await recordAuditLog({
    actor,
    action: 'POLICY_BENEFIT_REMOVED',
    entityType: 'PolicyBenefit',
    entityId: benefit._id,
    metadata: { policyId },
    req,
  });
  return benefit;
}

async function addExclusion(policyId, payload, actor, req = null) {
  await ensurePolicyExists(policyId);
  const exclusion = await PolicyExclusion.create({ ...payload, policyId });
  await recordAuditLog({
    actor,
    action: 'POLICY_EXCLUSION_ADDED',
    entityType: 'PolicyExclusion',
    entityId: exclusion._id,
    metadata: { policyId },
    req,
  });
  return exclusion;
}

async function removeExclusion(policyId, itemId, actor, req = null) {
  const exclusion = await PolicyExclusion.findOneAndUpdate(
    { _id: itemId, policyId },
    { isActive: false },
    { new: true }
  );
  if (!exclusion) throw new AppError('Exclusion not found.', 404, 'EXCLUSION_NOT_FOUND');
  await recordAuditLog({
    actor,
    action: 'POLICY_EXCLUSION_REMOVED',
    entityType: 'PolicyExclusion',
    entityId: exclusion._id,
    metadata: { policyId },
    req,
  });
  return exclusion;
}

async function addEligibilityRule(policyId, payload, actor, req = null) {
  await ensurePolicyExists(policyId);
  const rule = await EligibilityRule.create({ ...payload, policyId });
  await recordAuditLog({
    actor,
    action: 'ELIGIBILITY_RULE_ADDED',
    entityType: 'EligibilityRule',
    entityId: rule._id,
    metadata: { policyId },
    req,
  });
  return rule;
}

async function removeEligibilityRule(policyId, itemId, actor, req = null) {
  const rule = await EligibilityRule.findOneAndUpdate(
    { _id: itemId, policyId },
    { isActive: false },
    { new: true }
  );
  if (!rule) throw new AppError('Eligibility rule not found.', 404, 'RULE_NOT_FOUND');
  await recordAuditLog({
    actor,
    action: 'ELIGIBILITY_RULE_REMOVED',
    entityType: 'EligibilityRule',
    entityId: rule._id,
    metadata: { policyId },
    req,
  });
  return rule;
}

/**
 * RFC-4180 compliant minimal CSV parser (supports quoted commas & escaped quotes).
 */
function parseCsvLines(csvText) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  const text = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

async function importPoliciesFromCsv(csvText, actor, req = null) {
  const rows = parseCsvLines(csvText);
  if (rows.length < 2) {
    throw new AppError('CSV must contain a header row and at least one data row.', 400, 'INVALID_CSV');
  }

  const headers = rows[0].map((h) => h.trim());
  const created = [];
  const failed = [];

  for (let i = 1; i < rows.length; i += 1) {
    const record = {};
    headers.forEach((h, idx) => {
      if (rows[i][idx] !== undefined && rows[i][idx] !== '') {
        record[h] = rows[i][idx];
      }
    });

    if (typeof record.addOns === 'string') {
      record.addOns = record.addOns.split('|').map((s) => s.trim()).filter(Boolean);
    }

    const parsed = createPolicySchema.safeParse(record);
    if (!parsed.success) {
      failed.push({
        row: i + 1,
        errors: parsed.error.issues.map((iss) => `${iss.path.join('.')}: ${iss.message}`),
      });
      continue;
    }

    const policy = await createPolicy(parsed.data, actor, req);
    created.push({ _id: policy._id, name: policy.name });
  }

  await recordAuditLog({
    actor,
    action: 'POLICY_CSV_IMPORT',
    entityType: 'Policy',
    metadata: { createdCount: created.length, failedCount: failed.length },
    req,
  });

  return {
    createdCount: created.length,
    failedCount: failed.length,
    created,
    failed,
  };
}

module.exports = {
  listPolicies,
  getFilterMetadata,
  getPolicyById,
  createPolicy,
  updatePolicy,
  updatePolicyStatus,
  archivePolicy,
  addBenefit,
  removeBenefit,
  addExclusion,
  removeExclusion,
  addEligibilityRule,
  removeEligibilityRule,
  parseCsvLines,
  importPoliciesFromCsv,
};
