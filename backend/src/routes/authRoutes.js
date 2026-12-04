const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authLimiter, otpLimiter } = require('../middleware/rateLimiter');

router.post('/register', otpLimiter, authController.register);
router.post('/verify-otp', authLimiter, authController.verifyOtp);
router.post('/set-password', authLimiter, authController.setPassword);
router.post('/resend-otp', otpLimiter, authController.resendOtp);

router.post('/login-password', authLimiter, authController.loginPassword);
router.post('/login-otp', otpLimiter, authController.loginOtp);
router.post('/verify-login-otp', authLimiter, authController.verifyLoginOtp);

router.post('/refresh-token', authController.refreshToken);
router.post('/logout', authController.logout);

router.post('/forgot-password', otpLimiter, authController.forgotPassword);
router.post('/reset-password', authLimiter, authController.resetPassword);

module.exports = router;
