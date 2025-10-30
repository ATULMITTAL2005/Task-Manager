import express from 'express';
import authRoutes from './auth.js';
import taskRoutes from './tasks.js';
import userRoutes from './users.js';
import dashboardRoutes from './dashboard.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Root redirect
router.get('/', (req, res) => {
    if (req.user) {
        res.redirect('/dashboard');
    } else {
        res.redirect('/auth/login');
    }
});

// Mount routes
router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/tasks', taskRoutes);
router.use('/users', userRoutes);

// Profile route shortcut
router.get('/profile', requireAuth, (req, res) => res.redirect('/auth/profile'));

export default router;