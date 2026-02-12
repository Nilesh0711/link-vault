import { User } from '../models/User.js';
import { createAccessToken, hashPassword, verifyPassword } from '../utils/auth.js';

export async function registerUser(req, res, next) {
  try {
    const { name, email, password } = req.body;

    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: 'Email is already registered',
      });
    }

    const { hash, salt } = hashPassword(password);
    const user = await User.create({
      name,
      email,
      passwordHash: hash,
      passwordSalt: salt,
    });

    const safeUser = User.sanitizeUser(user);
    const token = createAccessToken(safeUser);

    return res.status(201).json({
      success: true,
      data: {
        token,
        user: safeUser,
      },
    });
  } catch (error) {
    console.error('Register user error:', error);
    next(error);
  }
}

export async function loginUser(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password',
      });
    }

    const isPasswordValid = verifyPassword(password, user.passwordSalt, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password',
      });
    }

    await User.updateLastLogin(user._id.toString());
    const updatedUser = await User.findById(user._id.toString());
    const safeUser = User.sanitizeUser(updatedUser || user);
    const token = createAccessToken(safeUser);

    return res.json({
      success: true,
      data: {
        token,
        user: safeUser,
      },
    });
  } catch (error) {
    console.error('Login user error:', error);
    next(error);
  }
}

export async function getCurrentUser(req, res, next) {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'User not found',
      });
    }

    return res.json({
      success: true,
      data: {
        user: User.sanitizeUser(user),
      },
    });
  } catch (error) {
    console.error('Get current user error:', error);
    next(error);
  }
}
