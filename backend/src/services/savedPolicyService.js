const { SavedPolicy, Policy } = require('../models');
const AppError = require('../utils/AppError');
const { generateSavedPoliciesPdf } = require('../utils/pdfGenerator');

async function savePolicy(userId, { policyId, notes = '' }) {
  const policy = await Policy.findById(policyId).lean();
  if (!policy || policy.status !== 'active') {
    throw new AppError('Active policy not found.', 404, 'POLICY_NOT_FOUND');
  }

  const saved = await SavedPolicy.findOneAndUpdate(
    { userId, policyId },
    {
      $set: { notes },
      $setOnInsert: {
        userId,
        policyId,
        savedPriceSnapshot: {
          premium: policy.premium,
          coverage: policy.coverage,
          policyVersion: policy.version || 1,
        },
        lastNotifiedVersion: policy.version || 1,
      },
    },
    { upsert: true, new: true }
  ).populate('policyId', 'name provider type premium coverage riskLevel status version minAge maxAge');

  return saved;
}

async function listSavedPolicies(userId) {
  const items = await SavedPolicy.find({ userId })
    .sort({ createdAt: -1 })
    .populate('policyId', 'name provider type premium coverage riskLevel status version minAge maxAge pricingBasis')
    .lean();

  // Annotate if policy version/premium changed since user saved it
  return items.map((item) => {
    const current = item.policyId;
    const hasUpdated =
      current &&
      ((item.savedPriceSnapshot?.premium != null && current.premium !== item.savedPriceSnapshot.premium) ||
        (item.savedPriceSnapshot?.policyVersion != null && current.version !== item.savedPriceSnapshot.policyVersion));
    return { ...item, hasPolicyUpdated: Boolean(hasUpdated) };
  });
}

async function removeSavedPolicy(id, userId) {
  const removed = await SavedPolicy.findOneAndDelete({
    $or: [{ _id: id, userId }, { policyId: id, userId }],
  });
  if (!removed) {
    throw new AppError('Saved policy not found.', 404, 'SAVED_POLICY_NOT_FOUND');
  }
  return removed;
}

async function getSavedPoliciesPdf(userId) {
  const saved = await listSavedPolicies(userId);
  const buffer = await generateSavedPoliciesPdf(saved);
  return { buffer, fileName: 'saved-policies.pdf' };
}

module.exports = {
  savePolicy,
  listSavedPolicies,
  removeSavedPolicy,
  getSavedPoliciesPdf,
};
