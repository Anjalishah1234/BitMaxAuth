const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { generateOtp, hashOtp } = require('../utils/otpHelper');
const { generateAccessToken, generateRefreshToken } = require('../utils/tokenHelper');
const { sendOtpEmail } = require('../services/emailService');

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const MAX_OTP_ATTEMPTS = 5;
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_TIME_MS = 15 * 60 * 1000; // 15 minutes

// Helper to record latest 10 login entries
const recordLoginHistory = (user, method, req) => {
  const rawIp = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || req.ip || 'Unknown';
  const ip = typeof rawIp === 'string' ? rawIp.split(',')[0].trim() : 'Unknown';
  const userAgent = req.headers['user-agent'] || 'Unknown';

  user.loginHistory.unshift({
    method,
    ip,
    userAgent,
    loggedInAt: new Date(),
  });

  if (user.loginHistory.length > 10) {
    user.loginHistory = user.loginHistory.slice(0, 10);
  }
};

// Helper to set refresh token cookie and return access token
const issueTokens = async (user, res) => {
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  user.refreshToken = refreshToken;
  await user.save();

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  return { accessToken, refreshToken };
};

// POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { name, email, phone } = req.body;

    if (!name || !email || !phone) {
      return res.status(400).json({ message: 'Name, email, and phone are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    const existingUser = await User.findOne({
      $or: [{ email: normalizedEmail }, { phone: cleanPhone }],
    });

    if (existingUser && existingUser.isVerified) {
      return res.status(409).json({ message: 'User with this email or phone already exists' });
    }

    const otp = generateOtp();
    const otpHash = hashOtp(otp);

    let user;
    if (existingUser && !existingUser.isVerified) {
      existingUser.name = name.trim();
      existingUser.email = normalizedEmail;
      existingUser.phone = cleanPhone;
      existingUser.otpHash = otpHash;
      existingUser.otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
      existingUser.otpPurpose = 'register';
      existingUser.otpAttempts = 0;
      existingUser.lastOtpSentAt = new Date();
      user = await existingUser.save();
    } else {
      user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        phone: cleanPhone,
        otpHash,
        otpExpiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
        otpPurpose: 'register',
        otpAttempts: 0,
        lastOtpSentAt: new Date(),
      });
    }

    await sendOtpEmail({
      toEmail: user.email,
      toName: user.name,
      otp,
      purpose: 'register',
    });

    return res.status(201).json({
      message: 'Registration started. OTP sent to your email.',
      email: user.email,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/verify-otp
const verifyOtp = async (req, res, next) => {
  try {
    const { email, otp, purpose = 'register' } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP are required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.otpHash || !user.otpExpiresAt || user.otpPurpose !== purpose) {
      return res.status(400).json({ message: 'No active OTP found. Please request a new one.' });
    }

    if (user.otpExpiresAt < new Date()) {
      return res.status(400).json({ message: 'OTP has expired. Please request a new one.' });
    }

    if (user.otpAttempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({ message: 'Too many invalid OTP attempts. Please resend OTP.' });
    }

    if (hashOtp(otp.trim()) !== user.otpHash) {
      user.otpAttempts += 1;
      await user.save();
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    // OTP is valid
    user.otpHash = null;
    user.otpExpiresAt = null;
    user.otpPurpose = null;
    user.otpAttempts = 0;
    await user.save();

    return res.status(200).json({
      message: 'OTP verified successfully',
      email: user.email,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/set-password
const setPassword = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    user.isVerified = true;
    await user.save();

    return res.status(200).json({
      message: 'Password set successfully. Account is now verified.',
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/resend-otp
const resendOtp = async (req, res, next) => {
  try {
    const { email, purpose = 'register' } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.lastOtpSentAt && Date.now() - user.lastOtpSentAt.getTime() < RESEND_COOLDOWN_MS) {
      const waitSeconds = Math.ceil(
        (RESEND_COOLDOWN_MS - (Date.now() - user.lastOtpSentAt.getTime())) / 1000
      );
      return res.status(429).json({
        message: `Please wait ${waitSeconds} seconds before requesting a new OTP.`,
      });
    }

    const otp = generateOtp();
    user.otpHash = hashOtp(otp);
    user.otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    user.otpPurpose = purpose;
    user.otpAttempts = 0;
    user.lastOtpSentAt = new Date();
    await user.save();

    await sendOtpEmail({
      toEmail: user.email,
      toName: user.name,
      otp,
      purpose,
    });

    return res.status(200).json({ message: 'New OTP sent to your email.' });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/login-password
const loginPassword = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.isVerified || !user.password) {
      return res.status(403).json({ message: 'Please complete account verification first' });
    }

    if (user.lockUntil && user.lockUntil > new Date()) {
      const minutesLeft = Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000);
      return res.status(423).json({
        message: `Account temporarily locked. Try again in ${minutesLeft} minute(s).`,
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_TIME_MS);
      }
      await user.save();
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    recordLoginHistory(user, 'password', req);

    const { accessToken, refreshToken } = await issueTokens(user, res);

    return res.status(200).json({
      message: 'Login successful',
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        isVerified: user.isVerified,
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/login-otp
const loginOtp = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.isVerified) {
      return res.status(403).json({ message: 'Account is not verified yet' });
    }

    const otp = generateOtp();
    user.otpHash = hashOtp(otp);
    user.otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    user.otpPurpose = 'login';
    user.otpAttempts = 0;
    user.lastOtpSentAt = new Date();
    await user.save();

    await sendOtpEmail({
      toEmail: user.email,
      toName: user.name,
      otp,
      purpose: 'login',
    });

    return res.status(200).json({ message: 'Login OTP sent to your email.' });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/verify-login-otp
const verifyLoginOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP are required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.otpHash || !user.otpExpiresAt || user.otpPurpose !== 'login') {
      return res.status(400).json({ message: 'No active login OTP found' });
    }

    if (user.otpExpiresAt < new Date()) {
      return res.status(400).json({ message: 'OTP has expired' });
    }

    if (user.otpAttempts >= MAX_OTP_ATTEMPTS) {
      return res.status(429).json({ message: 'Too many invalid attempts. Request a new OTP.' });
    }

    if (hashOtp(otp.trim()) !== user.otpHash) {
      user.otpAttempts += 1;
      await user.save();
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    user.otpHash = null;
    user.otpExpiresAt = null;
    user.otpPurpose = null;
    user.otpAttempts = 0;
    recordLoginHistory(user, 'otp', req);

    const { accessToken, refreshToken } = await issueTokens(user, res);

    return res.status(200).json({
      message: 'Login successful',
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        isVerified: user.isVerified,
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/refresh-token
const refreshToken = async (req, res, next) => {
  try {
    const incomingToken = req.cookies?.refreshToken || req.body?.refreshToken;

    if (!incomingToken) {
      return res.status(401).json({ message: 'Refresh token missing' });
    }

    let decoded;
    try {
      decoded = jwt.verify(incomingToken, process.env.JWT_REFRESH_SECRET);
    } catch (err) {
      return res.status(403).json({ message: 'Invalid or expired refresh token' });
    }

    const user = await User.findById(decoded.userId);
    if (!user || user.refreshToken !== incomingToken) {
      return res.status(403).json({ message: 'Refresh token mismatch' });
    }

    // Rotate refresh token
    const tokens = await issueTokens(user, res);

    return res.status(200).json({
      message: 'Token refreshed',
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/logout
const logout = async (req, res, next) => {
  try {
    const incomingToken = req.cookies?.refreshToken || req.body?.refreshToken;

    if (incomingToken) {
      await User.findOneAndUpdate(
        { refreshToken: incomingToken },
        { $set: { refreshToken: null } }
      );
    }

    res.clearCookie('refreshToken');
    return res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/forgot-password
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const otp = generateOtp();
    user.otpHash = hashOtp(otp);
    user.otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    user.otpPurpose = 'reset-password';
    user.otpAttempts = 0;
    user.lastOtpSentAt = new Date();
    await user.save();

    await sendOtpEmail({
      toEmail: user.email,
      toName: user.name,
      otp,
      purpose: 'reset-password',
    });

    return res.status(200).json({ message: 'Password reset OTP sent to your email.' });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/reset-password
const resetPassword = async (req, res, next) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({ message: 'Email, OTP, and new password are required' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.otpHash || !user.otpExpiresAt || user.otpPurpose !== 'reset-password') {
      return res.status(400).json({ message: 'No active password reset OTP found' });
    }

    if (user.otpExpiresAt < new Date()) {
      return res.status(400).json({ message: 'OTP has expired' });
    }

    if (hashOtp(otp.trim()) !== user.otpHash) {
      user.otpAttempts += 1;
      await user.save();
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    user.otpHash = null;
    user.otpExpiresAt = null;
    user.otpPurpose = null;
    user.otpAttempts = 0;
    // Invalidate previous refresh tokens
    user.refreshToken = null;
    await user.save();

    res.clearCookie('refreshToken');
    return res.status(200).json({ message: 'Password reset successfully. Please login again.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  verifyOtp,
  setPassword,
  resendOtp,
  loginPassword,
  loginOtp,
  verifyLoginOtp,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
};
