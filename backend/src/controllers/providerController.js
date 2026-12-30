const providerService = require('../services/providerService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const list = asyncHandler(async (req, res) => {
  const data = await providerService.listProviders(req.validatedQuery || req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Providers fetched.',
    data: { providers: data.providers },
    meta: data.pagination,
  });
});

const getById = asyncHandler(async (req, res) => {
  const provider = await providerService.getProviderById(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Provider fetched.',
    data: { provider },
  });
});

const create = asyncHandler(async (req, res) => {
  const provider = await providerService.createProvider(req.body, req.user, req);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Provider created successfully.',
    data: { provider },
  });
});

const update = asyncHandler(async (req, res) => {
  const provider = await providerService.updateProvider(req.params.id, req.body, req.user, req);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Provider updated successfully.',
    data: { provider },
  });
});

const remove = asyncHandler(async (req, res) => {
  const provider = await providerService.deactivateProvider(req.params.id, req.user, req);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Provider deactivated successfully.',
    data: { provider },
  });
});

module.exports = { list, getById, create, update, remove };
