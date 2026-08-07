const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController.cjs');
const { verifyToken } = require('../middleware/authMiddleware.cjs');

router.post('/register', authController.register);
router.post('/verify-otp', authController.verifyOTP);
router.post('/resend-otp', authController.resendOTP);
router.get('/check-username/:username', authController.checkUsername);
router.post('/login', authController.login);
router.get('/profile', verifyToken, authController.getProfile);

module.exports = router;