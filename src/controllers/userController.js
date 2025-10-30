import { User } from '../models/index.js';
import { body, validationResult } from 'express-validator';
import { asyncHandler } from '../middleware/errorHandler.js';
import config from '../config/config.js';

// Validation rules for user management
export const userUpdateValidation = [
    body('username')
        .trim()
        .isLength({ min: 3, max: 30 })
        .withMessage('Username must be between 3 and 30 characters')
        .matches(/^[a-zA-Z0-9_]+$/)
        .withMessage('Username can only contain letters, numbers, and underscores'),
    
    body('email')
        .trim()
        .isEmail()
        .withMessage('Please provide a valid email address')
        .normalizeEmail(),
    
    body('role')
        .isIn(Object.values(config.userRoles))
        .withMessage('Invalid role')
];

export class UserController {
    // List all users (Admin and Manager only)
    static index = asyncHandler(async (req, res) => {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || config.pagination.usersPerPage;
        const role = req.query.role || null;

        const [users, totalCount] = await Promise.all([
            User.findAll(page, limit, role),
            User.getTotalCount(role)
        ]);

        // Calculate pagination
        const totalPages = Math.ceil(totalCount / limit);
        const hasNextPage = page < totalPages;
        const hasPrevPage = page > 1;

        res.render('users/index', {
            title: 'Users',
            users,
            filters: req.query,
            pagination: {
                currentPage: page,
                totalPages,
                hasNextPage,
                hasPrevPage,
                totalCount
            },
            userRoles: config.userRoles
        });
    });

    // Show user details
    static show = asyncHandler(async (req, res) => {
        const userId = parseInt(req.params.id);
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).render('error', {
                title: 'User Not Found',
                message: 'The requested user could not be found.',
                user: req.user
            });
        }

        // Get user's task count
        const tasksCount = await user.getTasksCount();

        res.render('users/show', {
            title: `User: ${user.username}`,
            viewedUser: user,
            tasksCount,
            userRoles: config.userRoles
        });
    });

    // Show create user form (Admin only)
    static showCreate = asyncHandler(async (req, res) => {
        res.render('users/create', {
            title: 'Create User',
            userRoles: config.userRoles,
            error: req.session.error,
            success: req.session.success,
            oldInput: req.session.oldInput || {}
        });

        // Clear session messages
        delete req.session.error;
        delete req.session.success;
        delete req.session.oldInput;
    });

    // Create new user (Admin only)
    static create = asyncHandler(async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            req.session.error = errors.array()[0].msg;
            req.session.oldInput = req.body;
            return res.redirect('/users/create');
        }

        const { username, email, password, role } = req.body;

        try {
            // Check if user already exists
            const existingUserByEmail = await User.findByEmail(email);
            if (existingUserByEmail) {
                req.session.error = 'Email already registered';
                req.session.oldInput = req.body;
                return res.redirect('/users/create');
            }

            const existingUserByUsername = await User.findByUsername(username);
            if (existingUserByUsername) {
                req.session.error = 'Username already taken';
                req.session.oldInput = req.body;
                return res.redirect('/users/create');
            }

            // Create new user
            const userId = await User.create({
                username,
                email,
                password,
                role: role || config.userRoles.MEMBER
            });

            req.session.success = 'User created successfully';
            res.redirect(`/users/${userId}`);
        } catch (error) {
            console.error('User creation error:', error);
            req.session.error = 'An error occurred while creating the user';
            req.session.oldInput = req.body;
            res.redirect('/users/create');
        }
    });

    // Show edit user form
    static showEdit = asyncHandler(async (req, res) => {
        const userId = parseInt(req.params.id);
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).render('error', {
                title: 'User Not Found',
                message: 'The requested user could not be found.',
                user: req.user
            });
        }

        // Managers can only edit members, admins can edit everyone except other admins
        if (req.user.role === config.userRoles.MANAGER) {
            if (user.role !== config.userRoles.MEMBER) {
                return res.status(403).render('error', {
                    title: 'Access Denied',
                    message: 'You can only edit member accounts.',
                    user: req.user
                });
            }
        }

        res.render('users/edit', {
            title: `Edit User: ${user.username}`,
            editedUser: user,
            userRoles: config.userRoles,
            error: req.session.error,
            success: req.session.success,
            oldInput: req.session.oldInput || {}
        });

        // Clear session messages
        delete req.session.error;
        delete req.session.success;
        delete req.session.oldInput;
    });

    // Update user
    static update = asyncHandler(async (req, res) => {
        const userId = parseInt(req.params.id);
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).render('error', {
                title: 'User Not Found',
                message: 'The requested user could not be found.',
                user: req.user
            });
        }

        // Permission checks
        if (req.user.role === config.userRoles.MANAGER && user.role !== config.userRoles.MEMBER) {
            return res.status(403).render('error', {
                title: 'Access Denied',
                message: 'You can only edit member accounts.',
                user: req.user
            });
        }

        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            req.session.error = errors.array()[0].msg;
            req.session.oldInput = req.body;
            return res.redirect(`/users/${userId}/edit`);
        }

        const { username, email, role } = req.body;

        try {
            // Check if email is taken by another user
            const existingUserByEmail = await User.findByEmail(email);
            if (existingUserByEmail && existingUserByEmail.id !== userId) {
                req.session.error = 'Email already taken by another user';
                req.session.oldInput = req.body;
                return res.redirect(`/users/${userId}/edit`);
            }

            // Check if username is taken by another user
            const existingUserByUsername = await User.findByUsername(username);
            if (existingUserByUsername && existingUserByUsername.id !== userId) {
                req.session.error = 'Username already taken by another user';
                req.session.oldInput = req.body;
                return res.redirect(`/users/${userId}/edit`);
            }

            // Managers cannot change roles to admin or manager
            let finalRole = role;
            if (req.user.role === config.userRoles.MANAGER) {
                if (role !== config.userRoles.MEMBER) {
                    req.session.error = 'You can only assign member role';
                    req.session.oldInput = req.body;
                    return res.redirect(`/users/${userId}/edit`);
                }
            }

            await User.update(userId, { username, email, role: finalRole });
            req.session.success = 'User updated successfully';
            res.redirect(`/users/${userId}`);
        } catch (error) {
            console.error('User update error:', error);
            req.session.error = 'An error occurred while updating the user';
            req.session.oldInput = req.body;
            res.redirect(`/users/${userId}/edit`);
        }
    });

    // Update user role (AJAX)
    static updateRole = asyncHandler(async (req, res) => {
        const userId = parseInt(req.params.id);
        const { role } = req.body;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Permission checks
        if (req.user.role === config.userRoles.MANAGER) {
            if (user.role !== config.userRoles.MEMBER || role !== config.userRoles.MEMBER) {
                return res.status(403).json({ error: 'Permission denied' });
            }
        }

        if (!Object.values(config.userRoles).includes(role)) {
            return res.status(400).json({ error: 'Invalid role' });
        }

        try {
            await User.update(userId, { 
                username: user.username, 
                email: user.email, 
                role 
            });
            
            const updatedUser = await User.findById(userId);
            res.json({ 
                success: true, 
                user: updatedUser.toJSON(),
                message: 'User role updated successfully'
            });
        } catch (error) {
            console.error('Role update error:', error);
            res.status(500).json({ error: 'Failed to update user role' });
        }
    });

    // Delete user (Admin only)
    static delete = asyncHandler(async (req, res) => {
        const userId = parseInt(req.params.id);
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Cannot delete yourself
        if (userId === req.user.id) {
            return res.status(400).json({ error: 'You cannot delete your own account' });
        }

        // Admin cannot delete other admins
        if (user.role === config.userRoles.ADMIN && req.user.role === config.userRoles.ADMIN) {
            return res.status(403).json({ error: 'You cannot delete other admin accounts' });
        }

        try {
            await User.delete(userId);
            
            if (req.xhr || req.headers.accept?.includes('application/json')) {
                res.json({ success: true, message: 'User deleted successfully' });
            } else {
                req.session.success = 'User deleted successfully';
                res.redirect('/users');
            }
        } catch (error) {
            console.error('User deletion error:', error);
            if (req.xhr || req.headers.accept?.includes('application/json')) {
                res.status(500).json({ error: 'Failed to delete user' });
            } else {
                req.session.error = 'An error occurred while deleting the user';
                res.redirect(`/users/${userId}`);
            }
        }
    });

    // Reset user password (Admin only)
    static resetPassword = asyncHandler(async (req, res) => {
        const userId = parseInt(req.params.id);
        const { newPassword } = req.body;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        if (!newPassword || newPassword.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters long' });
        }

        try {
            await User.updatePassword(userId, newPassword);
            res.json({ success: true, message: 'Password reset successfully' });
        } catch (error) {
            console.error('Password reset error:', error);
            res.status(500).json({ error: 'Failed to reset password' });
        }
    });
}