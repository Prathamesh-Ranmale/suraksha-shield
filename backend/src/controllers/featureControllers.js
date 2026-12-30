const savedPolicyService = require('../services/savedPolicyService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const save = asyncHandler(async (req, res) => {
  const saved = await savedPolicyService.savePolicy(req.user._id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Policy saved to favourites.',
    data: { savedPolicy: saved },
  });
});

const list = asyncHandler(async (req, res) => {
  const savedPolicies = await savedPolicyService.listSavedPolicies(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Saved policies fetched.',
    data: { savedPolicies },
  });
});

const remove = asyncHandler(async (req, res) => {
  await savedPolicyService.removeSavedPolicy(req.params.id, req.user._id);
  return sendSuccess(res, { statusCode: 200, message: 'Removed from favourites.' });
});

const pdf = asyncHandler(async (req, res) => {
  const { buffer, fileName } = await savedPolicyService.getSavedPoliciesPdf(req.user._id);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  return res.send(buffer);
});

module.exports = { save, list, remove, pdf };
