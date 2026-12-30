const express = require('express');
const chatbotService = require('../services/chatbotService');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { chatbotQuerySchema } = require('../validators/featureValidators');

const router = express.Router();
router.use(authenticate);

router.post(
  '/ask',
  validate({ body: chatbotQuerySchema }),
  asyncHandler(async (req, res) => {
    const reply = await chatbotService.answerQuestion(req.body, req.user);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Response generated from verified records.',
      data: reply,
    });
  })
);

module.exports = router;
