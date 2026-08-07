const jwt = require('jsonwebtoken');
const User = require('../models/userModel.cjs');
const OTP = require('../models/otpModel.cjs');
const { sendOTPEmail } = require('../config/email.cjs');

const generateToken = (userId, username, role) => {
  return jwt.sign(
    { userId, username, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRY || '24h' }
  );
};

// ---- Validation helpers ----
const NAME_REGEX = /^[A-Za-z ]{3,}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^\+[1-9]\d{0,3}\d{6,12}$/; // country code + number, e.g. +919876543210
const USERNAME_REGEX = /^[a-zA-Z0-9_]{4,20}$/;

const getDeviceInfo = (req) => req.headers['x-device-info'] || req.get('user-agent') || null;

const register = async (req, res) => {
  try {
    const { name, mobile, username, password, email, role } = req.body;

    if (!name || !mobile || !username || !password || !email) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    if (!NAME_REGEX.test(name.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Name must contain only letters and spaces, at least 3 letters'
      });
    }

    if (!EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address'
      });
    }

    if (!MOBILE_REGEX.test(mobile.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid mobile number with country code, e.g. +919876543210'
      });
    }

    if (!USERNAME_REGEX.test(username.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Username must be 4-20 characters: letters, numbers, underscores only'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters'
      });
    }

    const existingUsername = await User.findByUsernameOnly(username.trim());
    if (existingUsername) {
      return res.status(409).json({
        success: false,
        message: 'This username is already taken. Please choose another.'
      });
    }

    const existingEmail = await User.findByEmail(email.trim());
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.'
      });
    }

    const userId = await User.createUser({
      name: name.trim(),
      mobile: mobile.trim(),
      username: username.trim(),
      password,
      email: email.trim(),
      role: role || 'customer'
    });

    const otpCode = OTP.generate();
    await OTP.invalidatePending(email.trim(), 'register');
    await OTP.create({
      userId,
      email: email.trim(),
      otpCode,
      purpose: 'register',
      deviceInfo: getDeviceInfo(req)
    });

    try {
      await sendOTPEmail(email.trim(), otpCode, name.trim());
    } catch (mailErr) {
      // Don't fail registration if email sending has an issue - log it so it's visible in dev
      console.error('Failed to send OTP email:', mailErr.message);
      console.log(`[DEV] OTP for ${email.trim()}: ${otpCode}`);
    }

    res.status(201).json({
      success: true,
      message: 'Registration successful! Please check your email for the OTP to verify your account.',
      data: { email: email.trim() }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed. Please try again.'
    });
  }
};

const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Email and OTP are required'
      });
    }

    const result = await OTP.verify(email.trim(), otp.trim(), 'register');
    if (!result.ok) {
      const messages = {
        not_found: 'No pending OTP found for this email. Please register or resend OTP.',
        expired: 'This OTP has expired. Please resend a new one.',
        locked: 'Too many incorrect attempts. Please resend a new OTP.',
        mismatch: 'Invalid OTP. Please try again.'
      };
      return res.status(400).json({
        success: false,
        message: messages[result.reason] || 'Invalid or expired OTP'
      });
    }

    await User.markVerified(email.trim());

    res.json({
      success: true,
      message: 'Email verified successfully. You can now login.'
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'OTP verification failed'
    });
  }
};

const resendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    const user = await User.findByEmail(email.trim());
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (user.otp_verified) {
      return res.status(400).json({
        success: false,
        message: 'Email already verified'
      });
    }

    const otpCode = OTP.generate();
    await OTP.invalidatePending(email.trim(), 'register');
    await OTP.create({
      userId: user.id,
      email: email.trim(),
      otpCode,
      purpose: 'register',
      deviceInfo: getDeviceInfo(req)
    });

    try {
      await sendOTPEmail(email.trim(), otpCode, user.name);
    } catch (mailErr) {
      console.error('Failed to send OTP email:', mailErr.message);
      console.log(`[DEV] OTP for ${email.trim()}: ${otpCode}`);
    }

    res.json({
      success: true,
      message: 'A new OTP has been sent to your email'
    });
  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to resend OTP'
    });
  }
};

// Live username-availability check while the user is typing on the register form
const checkUsername = async (req, res) => {
  try {
    const { username } = req.params;

    if (!USERNAME_REGEX.test(username)) {
      return res.json({ success: true, available: false, message: 'Invalid format' });
    }

    const existing = await User.findByUsernameOnly(username);
    res.json({ success: true, available: !existing });
  } catch (error) {
    console.error('Check username error:', error);
    res.status(500).json({ success: false, message: 'Failed to check username' });
  }
};

const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required'
      });
    }

    const user = await User.findByUsername(username.trim());
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const validPassword = await User.validatePassword(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    if (!user.otp_verified) {
      return res.status(403).json({
        success: false,
        message: 'Please verify your email with the OTP sent to you before logging in.',
        code: 'NOT_VERIFIED',
        data: { email: user.email }
      });
    }

    const token = generateToken(user.id, user.username, user.role);

    res.json({
      success: true,
      data: {
        token,
        userId: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed. Please try again.'
    });
  }
};

const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch profile'
    });
  }
};

module.exports = {
  register,
  verifyOTP,
  resendOTP,
  checkUsername,
  login,
  getProfile
};
