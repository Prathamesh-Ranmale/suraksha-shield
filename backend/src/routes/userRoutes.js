const express = require('express');
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { updateProfileSchema, changePasswordSchema } = require('../validators/authValidators');

const router = express.Router();

router.use(authenticate);

router.get('/profile', userController.getProfile);
router.put('/profile', validate({ body: updateProfileSchema }), userController.updateProfile);
router.patch('/password', validate({ body: changePasswordSchema }), userController.changePassword);
router.get('/history', userController.getHistory);

module.exports = router;
