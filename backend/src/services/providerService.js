const { Provider, Policy } = require('../models');
const AppError = require('../utils/AppError');
const { escapeRegex } = require('../utils/regexEscape');
const { recordAuditLog } = require('../utils/audit');

function slugifyProvider(name) {
  return String(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function listProviders(query = {}) {
  const page = query.page || 1;
  const limit = query.limit || 20;
  const filter = {};

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ name: regex }, { description: regex }];
  }
  if (query.isActive === 'true') filter.isActive = true;
  if (query.isActive === 'false') filter.isActive = false;
  if (query.isVerified === 'true') filter.isVerified = true;
  if (query.isVerified === 'false') filter.isVerified = false;

  const [items, total] = await Promise.all([
    Provider.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Provider.countDocuments(filter),
  ]);

  // Attach active policy counts cleanly in one aggregation
  const providerIds = items.map((p) => p._id);
  const counts = await Policy.aggregate([
    { $match: { providerId: { $in: providerIds }, status: 'active' } },
    { $group: { _id: '$providerId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  const providers = items.map((p) => ({
    ...p,
    activePolicyCount: countMap.get(String(p._id)) || 0,
  }));

  return {
    providers,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function getProviderById(id) {
  const provider = await Provider.findById(id).lean();
  if (!provider) {
    throw new AppError('Provider not found.', 404, 'PROVIDER_NOT_FOUND');
  }
  const activePolicies = await Policy.find({ providerId: id, status: 'active' })
    .select('name type premium coverage riskLevel')
    .sort({ premium: 1 })
    .lean();

  return { ...provider, activePolicies };
}

async function createProvider(payload, actor, req = null) {
  const slug = slugifyProvider(payload.name);
  const exists = await Provider.findOne({ $or: [{ slug }, { name: payload.name }] }).lean();
  if (exists) {
    throw new AppError('A provider with this name already exists.', 409, 'PROVIDER_EXISTS');
  }

  const provider = await Provider.create({
    ...payload,
    slug,
    createdBy: actor._id,
  });

  await recordAuditLog({
    actor,
    action: 'PROVIDER_CREATED',
    entityType: 'Provider',
    entityId: provider._id,
    changes: { name: provider.name },
    req,
  });

  return provider;
}

async function updateProvider(id, payload, actor, req = null) {
  const provider = await Provider.findById(id);
  if (!provider) {
    throw new AppError('Provider not found.', 404, 'PROVIDER_NOT_FOUND');
  }

  if (payload.name && payload.name !== provider.name) {
    const newSlug = slugifyProvider(payload.name);
    const conflict = await Provider.findOne({ slug: newSlug, _id: { $ne: id } }).lean();
    if (conflict) {
      throw new AppError('Another provider already uses this name.', 409, 'PROVIDER_EXISTS');
    }
    provider.slug = newSlug;
  }

  Object.assign(provider, payload);
  await provider.save();

  await recordAuditLog({
    actor,
    action: 'PROVIDER_UPDATED',
    entityType: 'Provider',
    entityId: provider._id,
    changes: Object.keys(payload),
    req,
  });

  return provider;
}

async function deactivateProvider(id, actor, req = null) {
  const provider = await Provider.findById(id);
  if (!provider) {
    throw new AppError('Provider not found.', 404, 'PROVIDER_NOT_FOUND');
  }
  provider.isActive = false;
  await provider.save();

  await recordAuditLog({
    actor,
    action: 'PROVIDER_DEACTIVATED',
    entityType: 'Provider',
    entityId: provider._id,
    req,
  });

  return provider;
}

module.exports = {
  slugifyProvider,
  listProviders,
  getProviderById,
  createProvider,
  updateProvider,
  deactivateProvider,
};
