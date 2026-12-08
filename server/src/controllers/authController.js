import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { signToken, setAuthCookie, clearAuthCookie } from '../utils/token.js';

export const register = async (req, res, next) => {
  try {
    const { name, email, password, usn } = req.body;
    const normalizedEmail = email.toLowerCase().trim();
    const normalizedUsn = usn.trim().toUpperCase();

    // Check if email or USN already exists
    const [existingEmail, existingUsn] = await Promise.all([
      User.findOne({ email: normalizedEmail }),
      User.findOne({ usn: normalizedUsn }),
    ]);

    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }

    if (existingUsn) {
      return res.status(409).json({
        success: false,
        message: `An account with USN '${normalizedUsn}' already exists.`,
      });
    }

    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Enforce role: 'student' (public registration cannot create admin accounts)
    const newUser = new User({
      name: name.trim(),
      email: normalizedEmail,
      usn: normalizedUsn,
      passwordHash,
      role: 'student',
    });

    await newUser.save();

    const token = signToken({ id: newUser._id, role: newUser.role });
    setAuthCookie(res, token);

    res.status(201).json({
      success: true,
      message: 'Account created successfully. Welcome to EventEase AI!',
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        usn: newUser.usn,
        role: newUser.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = signToken({ id: user._id, role: user.role });
    setAuthCookie(res, token);

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        usn: user.usn || '',
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res) => {
  clearAuthCookie(res);
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
};

export const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      usn: req.user.usn || '',
      role: req.user.role,
      createdAt: req.user.createdAt,
    },
  });
};

export const updateProfile = async (req, res, next) => {
  try {
    const { name, usn } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.',
      });
    }

    if (name !== undefined && name.trim()) {
      user.name = name.trim();
    }

    if (usn !== undefined) {
      const normalizedUsn = usn.trim().toUpperCase();
      const duplicate = await User.findOne({
        usn: normalizedUsn,
        _id: { $ne: user._id },
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: `USN '${normalizedUsn}' is already associated with another student account.`,
        });
      }
      user.usn = normalizedUsn;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        usn: user.usn || '',
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};
