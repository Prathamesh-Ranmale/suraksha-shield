const recommendationService = require('../services/recommendationService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const create = asyncHandler(async (req, res) => {
  const rec = await recommendationService.generateRecommendation(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Recommendations generated via backtracking engine.',
    data: { recommendation: rec },
  });
});

const history = asyncHandler(async (req, res) => {
  const data = await recommendationService.getRecommendationHistory(
    req.user._id,
    req.validatedQuery || req.query
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Recommendation history fetched.',
    data: { recommendations: data.recommendations },
    meta: data.pagination,
  });
});

const getById = asyncHandler(async (req, res) => {
  const rec = await recommendationService.getRecommendationById(req.params.id, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Recommendation fetched.',
    data: { recommendation: rec },
  });
});

const remove = asyncHandler(async (req, res) => {
  await recommendationService.deleteRecommendation(req.params.id, req.user);
  return sendSuccess(res, { statusCode: 200, message: 'Recommendation deleted.' });
});

const pdf = asyncHandler(async (req, res) => {
  const { buffer, fileName } = await recommendationService.getRecommendationPdf(
    req.params.id,
    req.user
  );
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  return res.send(buffer);
});

module.exports = { create, history, getById, remove, pdf };
