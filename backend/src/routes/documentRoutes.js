const express = require('express');
const documentService = require('../services/documentService');
const { authenticate, optionalAuth, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { validate } = require('../middleware/validate');
const { ROLES } = require('../config/constants');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { idParamSchema, subItemIdParamSchema } = require('../validators/commonValidators');
const { uploadDocumentBodySchema } = require('../validators/featureValidators');

const router = express.Router();

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const documents = await documentService.listAllDocuments(req.user);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Policy documents fetched.',
      data: { documents },
    });
  })
);

router.post(
  '/policies/:id',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema }),
  upload.single('file'),
  validate({ body: uploadDocumentBodySchema }),
  asyncHandler(async (req, res) => {
    const document = await documentService.uploadPolicyDocument(
      req.params.id,
      req.file,
      req.body,
      req.user,
      req
    );
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Policy document uploaded successfully.',
      data: { document },
    });
  })
);

router.get(
  '/policies/:id/:itemId/download',
  optionalAuth,
  validate({ params: subItemIdParamSchema }),
  asyncHandler(async (req, res) => {
    const { doc, stream } = await documentService.getDocumentDownload(
      req.params.id,
      req.params.itemId,
      req.user
    );
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${doc.originalName.replace(/"/g, '')}"`);
    stream.pipe(res);
  })
);

module.exports = router;
