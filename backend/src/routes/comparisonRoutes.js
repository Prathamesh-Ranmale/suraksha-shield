const express = require('express');
const ctrl = require('../controllers/comparisonController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { idParamSchema } = require('../validators/commonValidators');
const { createComparisonSchema, historyQuerySchema } = require('../validators/featureValidators');

const router = express.Router();
router.use(authenticate);

router.post('/', validate({ body: createComparisonSchema }), ctrl.create);
router.get('/history', validate({ query: historyQuerySchema }), ctrl.history);
router.get('/:id/pdf', validate({ params: idParamSchema }), ctrl.pdf);
router.get('/:id', validate({ params: idParamSchema }), ctrl.getById);

module.exports = router;
