const bcrypt = require('bcryptjs');
const User = require('../models/User');

// GET /api/user/profile
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select(
      '-password -otpHash -otpExpiresAt -otpPurpose -otpAttempts -refreshToken'
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};

// PUT /api/user/profile
const updateProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body;

    if (!name || !phone) {
      return res.status(400).json({ message: 'Name and phone are required' });
    }

    const cleanPhone = phone.trim();
    const existingPhoneUser = await User.findOne({
      phone: cleanPhone,
      _id: { $ne: req.userId },
    });

    if (existingPhoneUser) {
      return res.status(409).json({ message: 'Phone number is already in use' });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { name: name.trim(), phone: cleanPhone },
      { new: true, runValidators: true }
    ).select('-password -otpHash -otpExpiresAt -otpPurpose -otpAttempts -refreshToken');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.status(200).json({ message: 'Profile updated successfully', user });
  } catch (error) {
    next(error);
  }
};

// PUT /api/user/change-password
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'New password must be at least 8 characters long' });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password || '');
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    return res.status(200).json({ message: 'Password changed successfully' });
  } catch (error) {
    next(error);
  }
};

// GET /api/user/login-history
const getLoginHistory = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select('loginHistory');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.status(200).json({ loginHistory: user.loginHistory || [] });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  getLoginHistory,
};
