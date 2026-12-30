const express = require('express');
const enquiryService = require('../services/enquiryService');
const { authenticate, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { validate } = require('../middleware/validate');
const { ROLES } = require('../config/constants');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { idParamSchema } = require('../validators/commonValidators');
const {
  createEnquirySchema,
  updateEnquiryStatusSchema,
  historyQuerySchema,
} = require('../validators/featureValidators');

const router = express.Router();
router.use(authenticate);

router.get(
  '/',
  validate({ query: historyQuerySchema }),
  asyncHandler(async (req, res) => {
    const data = await enquiryService.listEnquiries(req.user, req.validatedQuery || req.query);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Enquiries fetched.',
      data: { enquiries: data.enquiries },
      meta: data.pagination,
    });
  })
);

router.post(
  '/',
  validate({ body: createEnquirySchema }),
  asyncHandler(async (req, res) => {
    const enquiry = await enquiryService.createEnquiry(req.user, req.body, req);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Enquiry submitted successfully.',
      data: { enquiry },
    });
  })
);

router.post(
  '/:id/documents',
  validate({ params: idParamSchema }),
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const document = await enquiryService.uploadEnquiryDocument(req.params.id, req.file, req.user);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Supporting document uploaded.',
      data: { document },
    });
  })
);

router.patch(
  '/:id/status',
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema, body: updateEnquiryStatusSchema }),
  asyncHandler(async (req, res) => {
    const enquiry = await enquiryService.updateEnquiryStatus(
      req.params.id,
      req.body,
      req.user,
      req
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Enquiry status updated.',
      data: { enquiry },
    });
  })
);

module.exports = router;
