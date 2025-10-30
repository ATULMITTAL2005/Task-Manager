import { User } from '../models/index.js';
import { body, validationResult } from 'express-validator';
import { asyncHandler } from '../middleware/errorHandler.js';
import config from '../config/config.js';

// Validation rules
export const registerValidation = [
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
    
    body('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long')
        .matches(/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number'),
    
    body('confirmPassword')
        .custom((value, { req }) => {
            if (value !== req.body.password) {
                throw new Error('Passwords do not match');
            }
            return true;
        })
];

export const loginValidation = [
    body('email')
        .trim()
        .isEmail()
        .withMessage('Please provide a valid email address')
        .normalizeEmail(),
    
    body('password')
        .notEmpty()
        .withMessage('Password is required')
];

export class AuthController {
    // Show login page
    static showLogin = asyncHandler(async (req, res) => {
        res.render('auth/login', {
            title: 'Login',
            error: req.session.error,
            oldInput: req.session.oldInput || {}
        });
        
        // Clear session messages
        delete req.session.error;
        delete req.session.oldInput;
    });

    // Handle login
    static login = asyncHandler(async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            req.session.error = errors.array()[0].msg;
            req.session.oldInput = req.body;
            return res.redirect('/auth/login');
        }

        const { email, password } = req.body;

        try {
            // Find user by email
            const user = await User.findByEmail(email);
            if (!user) {
                req.session.error = 'Invalid email or password';
                req.session.oldInput = { email };
                return res.redirect('/auth/login');
            }

            // Verify password
            const isValidPassword = await user.verifyPassword(password);
            if (!isValidPassword) {
                req.session.error = 'Invalid email or password';
                req.session.oldInput = { email };
                return res.redirect('/auth/login');
            }

            // Set session
            req.session.userId = user.id;
            req.session.userRole = user.role;

            // Redirect to intended page or dashboard
            const redirectTo = req.session.redirectTo || '/dashboard';
            delete req.session.redirectTo;
            
            res.redirect(redirectTo);
        } catch (error) {
            console.error('Login error:', error);
            req.session.error = 'An error occurred during login';
            req.session.oldInput = { email };
            res.redirect('/auth/login');
        }
    });

    // Show register page
    static showRegister = asyncHandler(async (req, res) => {
        res.render('auth/register', {
            title: 'Register',
            error: req.session.error,
            success: req.session.success,
            oldInput: req.session.oldInput || {}
        });
        
        // Clear session messages
        delete req.session.error;
        delete req.session.success;
        delete req.session.oldInput;
    });

    // Handle registration
    static register = asyncHandler(async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            req.session.error = errors.array()[0].msg;
            req.session.oldInput = req.body;
            return res.redirect('/auth/register');
        }

        const { username, email, password } = req.body;

        try {
            // Check if user already exists
            const existingUserByEmail = await User.findByEmail(email);
            if (existingUserByEmail) {
                req.session.error = 'Email already registered';
                req.session.oldInput = { username, email };
                return res.redirect('/auth/register');
            }

            const existingUserByUsername = await User.findByUsername(username);
            if (existingUserByUsername) {
                req.session.error = 'Username already taken';
                req.session.oldInput = { username, email };
                return res.redirect('/auth/register');
            }

            // Create new user
            const userId = await User.create({
                username,
                email,
                password,
                role: config.userRoles.MEMBER
            });

            req.session.success = 'Registration successful! Please login.';
            res.redirect('/auth/login');
        } catch (error) {
            console.error('Registration error:', error);
            req.session.error = 'An error occurred during registration';
            req.session.oldInput = { username, email };
            res.redirect('/auth/register');
        }
    });

    // Handle logout
    static logout = asyncHandler(async (req, res) => {
        req.session.destroy((err) => {
            if (err) {
                console.error('Logout error:', err);
                return res.redirect('/dashboard');
            }
            res.redirect('/auth/login');
        });
    });

    // Show profile page
    static showProfile = asyncHandler(async (req, res) => {
        const user = req.user;
        const tasksCount = await user.getTasksCount();
        
        res.render('auth/profile', {
            title: 'Profile',
            user,
            tasksCount,
            success: req.session.success,
            error: req.session.error
        });
        
        // Clear session messages
        delete req.session.success;
        delete req.session.error;
    });

    // Update profile
    static updateProfile = asyncHandler(async (req, res) => {
        const { username, email } = req.body;
        const userId = req.user.id;

        try {
            // Check if email is taken by another user
            const existingUser = await User.findByEmail(email);
            if (existingUser && existingUser.id !== userId) {
                req.session.error = 'Email already taken by another user';
                return res.redirect('/profile');
            }

            // Check if username is taken by another user
            const existingUsername = await User.findByUsername(username);
            if (existingUsername && existingUsername.id !== userId) {
                req.session.error = 'Username already taken by another user';
                return res.redirect('/profile');
            }

            // Update user
            await User.update(userId, { username, email, role: req.user.role });
            req.session.success = 'Profile updated successfully';
            res.redirect('/profile');
        } catch (error) {
            console.error('Profile update error:', error);
            req.session.error = 'An error occurred while updating profile';
            res.redirect('/profile');
        }
    });

    // Change password
    static changePassword = asyncHandler(async (req, res) => {
        const { currentPassword, newPassword, confirmPassword } = req.body;
        const userId = req.user.id;

        try {
            // Verify current password
            const isValidPassword = await req.user.verifyPassword(currentPassword);
            if (!isValidPassword) {
                req.session.error = 'Current password is incorrect';
                return res.redirect('/profile');
            }

            // Check if new passwords match
            if (newPassword !== confirmPassword) {
                req.session.error = 'New passwords do not match';
                return res.redirect('/profile');
            }

            // Validate new password
            if (newPassword.length < 6) {
                req.session.error = 'New password must be at least 6 characters long';
                return res.redirect('/profile');
            }

            // Update password
            await User.updatePassword(userId, newPassword);
            req.session.success = 'Password changed successfully';
            res.redirect('/profile');
        } catch (error) {
            console.error('Password change error:', error);
            req.session.error = 'An error occurred while changing password';
            res.redirect('/profile');
        }
    });
}