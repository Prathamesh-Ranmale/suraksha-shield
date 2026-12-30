const express = require('express');
const providerController = require('../controllers/providerController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { ROLES } = require('../config/constants');
const { idParamSchema } = require('../validators/commonValidators');
const {
  createProviderSchema,
  updateProviderSchema,
  listProvidersQuerySchema,
} = require('../validators/providerValidators');

const router = express.Router();

router.get('/', validate({ query: listProvidersQuerySchema }), providerController.list);
router.get('/:id', validate({ params: idParamSchema }), providerController.getById);

router.post(
  '/',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ body: createProviderSchema }),
  providerController.create
);
router.put(
  '/:id',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema, body: updateProviderSchema }),
  providerController.update
);
router.delete(
  '/:id',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema }),
  providerController.remove
);

module.exports = router;
