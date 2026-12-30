const comparisonService = require('../services/comparisonService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const create = asyncHandler(async (req, res) => {
  const data = await comparisonService.createComparison(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Comparison created.',
    data,
  });
});

const history = asyncHandler(async (req, res) => {
  const data = await comparisonService.getComparisonHistory(
    req.user._id,
    req.validatedQuery || req.query
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Comparison history fetched.',
    data: { comparisons: data.comparisons },
    meta: data.pagination,
  });
});

const getById = asyncHandler(async (req, res) => {
  const data = await comparisonService.getComparisonById(req.params.id, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Comparison fetched.',
    data,
  });
});

const pdf = asyncHandler(async (req, res) => {
  const { buffer, fileName } = await comparisonService.getComparisonPdf(req.params.id, req.user);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  return res.send(buffer);
});

module.exports = { create, history, getById, pdf };
