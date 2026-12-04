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

module.exports = {
  getProfile,
};
