import express from 'express';
import { getCurrentUser, loginUser, registerUser } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateLogin, validateRegistration } from '../middleware/validation.js';

const router = express.Router();

router.post('/register', validateRegistration, registerUser);
router.post('/login', validateLogin, loginUser);
router.get('/me', requireAuth, getCurrentUser);

export default router;
