const express = require('express');
const ctrl = require('../controllers/featureControllers');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { idParamSchema } = require('../validators/commonValidators');
const { savePolicySchema } = require('../validators/featureValidators');

const router = express.Router();
router.use(authenticate);

router.get('/', ctrl.list);
router.get('/pdf', ctrl.pdf);
router.post('/', validate({ body: savePolicySchema }), ctrl.save);
router.delete('/:id', validate({ params: idParamSchema }), ctrl.remove);

module.exports = router;
