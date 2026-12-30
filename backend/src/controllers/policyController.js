const policyService = require('../services/policyService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const list = asyncHandler(async (req, res) => {
  const data = await policyService.listPolicies(req.validatedQuery || req.query, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Policies fetched.',
    data: { policies: data.policies },
    meta: data.pagination,
  });
});

const filters = asyncHandler(async (_req, res) => {
  const metadata = await policyService.getFilterMetadata();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Policy filter metadata fetched.',
    data: metadata,
  });
});

const getById = asyncHandler(async (req, res) => {
  const policy = await policyService.getPolicyById(req.params.id, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Policy fetched.',
    data: { policy },
  });
});

const create = asyncHandler(async (req, res) => {
  const policy = await policyService.createPolicy(req.body, req.user, req);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Policy created successfully.',
    data: { policy },
  });
});

const update = asyncHandler(async (req, res) => {
  const policy = await policyService.updatePolicy(req.params.id, req.body, req.user, req);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Policy updated successfully.',
    data: { policy },
  });
});

const updateStatus = asyncHandler(async (req, res) => {
  const policy = await policyService.updatePolicyStatus(
    req.params.id,
    req.body.status,
    req.user,
    req
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: `Policy status updated to ${policy.status}.`,
    data: { policy },
  });
});

const remove = asyncHandler(async (req, res) => {
  const policy = await policyService.archivePolicy(req.params.id, req.user, req);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Policy archived safely.',
    data: { policy },
  });
});

const addBenefit = asyncHandler(async (req, res) => {
  const benefit = await policyService.addBenefit(req.params.id, req.body, req.user, req);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Benefit added.',
    data: { benefit },
  });
});

const removeBenefit = asyncHandler(async (req, res) => {
  await policyService.removeBenefit(req.params.id, req.params.itemId, req.user, req);
  return sendSuccess(res, { statusCode: 200, message: 'Benefit removed.' });
});

const addExclusion = asyncHandler(async (req, res) => {
  const exclusion = await policyService.addExclusion(req.params.id, req.body, req.user, req);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Exclusion added.',
    data: { exclusion },
  });
});

const removeExclusion = asyncHandler(async (req, res) => {
  await policyService.removeExclusion(req.params.id, req.params.itemId, req.user, req);
  return sendSuccess(res, { statusCode: 200, message: 'Exclusion removed.' });
});

const addEligibilityRule = asyncHandler(async (req, res) => {
  const rule = await policyService.addEligibilityRule(req.params.id, req.body, req.user, req);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Eligibility rule added.',
    data: { rule },
  });
});

const removeEligibilityRule = asyncHandler(async (req, res) => {
  await policyService.removeEligibilityRule(req.params.id, req.params.itemId, req.user, req);
  return sendSuccess(res, { statusCode: 200, message: 'Eligibility rule removed.' });
});

const importCsv = asyncHandler(async (req, res) => {
  const result = await policyService.importPoliciesFromCsv(req.body.csv, req.user, req);
  return sendSuccess(res, {
    statusCode: 201,
    message: `Imported ${result.createdCount} policy records (${result.failedCount} failed).`,
    data: result,
  });
});

module.exports = {
  list,
  filters,
  getById,
  create,
  update,
  updateStatus,
  remove,
  addBenefit,
  removeBenefit,
  addExclusion,
  removeExclusion,
  addEligibilityRule,
  removeEligibilityRule,
  importCsv,
};
