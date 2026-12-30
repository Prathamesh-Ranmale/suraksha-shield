const express = require('express');
const policyController = require('../controllers/policyController');
const { authenticate, optionalAuth, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { ROLES } = require('../config/constants');
const { idParamSchema, subItemIdParamSchema } = require('../validators/commonValidators');
const {
  createPolicySchema,
  updatePolicySchema,
  updatePolicyStatusSchema,
  listPoliciesQuerySchema,
  createBenefitSchema,
  createExclusionSchema,
  createEligibilityRuleSchema,
  csvImportSchema,
} = require('../validators/policyValidators');

const router = express.Router();

// Static routes MUST be registered before /:id
router.get('/filters', policyController.filters);
router.get('/search', optionalAuth, validate({ query: listPoliciesQuerySchema }), policyController.list);
router.get('/', optionalAuth, validate({ query: listPoliciesQuerySchema }), policyController.list);

router.post(
  '/import-csv',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ body: csvImportSchema }),
  policyController.importCsv
);

router.get('/:id', optionalAuth, validate({ params: idParamSchema }), policyController.getById);

router.post(
  '/',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ body: createPolicySchema }),
  policyController.create
);
router.put(
  '/:id',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema, body: updatePolicySchema }),
  policyController.update
);
router.patch(
  '/:id/status',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema, body: updatePolicyStatusSchema }),
  policyController.updateStatus
);
router.delete(
  '/:id',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema }),
  policyController.remove
);

// Policy Benefits
router.post(
  '/:id/benefits',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema, body: createBenefitSchema }),
  policyController.addBenefit
);
router.delete(
  '/:id/benefits/:itemId',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: subItemIdParamSchema }),
  policyController.removeBenefit
);

// Policy Exclusions
router.post(
  '/:id/exclusions',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema, body: createExclusionSchema }),
  policyController.addExclusion
);
router.delete(
  '/:id/exclusions/:itemId',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: subItemIdParamSchema }),
  policyController.removeExclusion
);

// Eligibility Rules
router.post(
  '/:id/eligibility',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema, body: createEligibilityRuleSchema }),
  policyController.addEligibilityRule
);
router.delete(
  '/:id/eligibility/:itemId',
  authenticate,
  authorize(ROLES.ADMIN),
  validate({ params: subItemIdParamSchema }),
  policyController.removeEligibilityRule
);

module.exports = router;
