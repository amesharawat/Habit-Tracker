import { Router } from 'express';
import { register, login, getMe, updateTimezone } from '../controllers/authController';
import { authenticate } from '../middleware/auth';

const router = Router();

// Public routes
router.post('/register', register);
router.post('/login', login);

// Protected routes
router.get('/me', authenticate, getMe);
router.patch('/timezone', authenticate, updateTimezone);

export default router;