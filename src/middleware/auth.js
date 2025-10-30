import { User } from '../models/index.js';
import config from '../config/config.js';

// Add user to request if authenticated
export const addUserToRequest = async (req, res, next) => {
    try {
        if (req.session && req.session.userId) {
            const user = await User.findById(req.session.userId);
            if (user) {
                req.user = user;
                res.locals.user = user;
            } else {
                // User not found, clear session
                req.session.destroy();
            }
        }
    } catch (error) {
        console.error('Auth middleware error:', error);
    }
    next();
};

// Authentication middleware
export const requireAuth = (req, res, next) => {
    if (!req.user) {
        if (req.xhr || req.headers.accept?.includes('application/json')) {
            return res.status(401).json({ error: 'Authentication required' });
        }
        
        // Store the original URL for redirect after login
        req.session.redirectTo = req.originalUrl;
        return res.redirect('/auth/login');
    }
    next();
};

// Guest middleware (for login/register pages)
export const requireGuest = (req, res, next) => {
    if (req.user) {
        return res.redirect('/dashboard');
    }
    next();
};

// Role-based authorization middleware
export const requireRole = (requiredRole) => {
    return (req, res, next) => {
        if (!req.user) {
            if (req.xhr || req.headers.accept?.includes('application/json')) {
                return res.status(401).json({ error: 'Authentication required' });
            }
            return res.redirect('/auth/login');
        }

        if (!req.user.hasPermission(requiredRole)) {
            if (req.xhr || req.headers.accept?.includes('application/json')) {
                return res.status(403).json({ error: 'Insufficient permissions' });
            }
            return res.status(403).render('error', {
                title: 'Access Denied',
                message: 'You do not have permission to access this resource.',
                user: req.user
            });
        }

        next();
    };
};

// Require admin role
export const requireAdmin = requireRole(config.userRoles.ADMIN);

// Require manager or admin role
export const requireManager = requireRole(config.userRoles.MANAGER);

// Check if user owns the resource or has sufficient permissions
export const requireOwnershipOrRole = (getResourceUserId, requiredRole = config.userRoles.ADMIN) => {
    return async (req, res, next) => {
        if (!req.user) {
            if (req.xhr || req.headers.accept?.includes('application/json')) {
                return res.status(401).json({ error: 'Authentication required' });
            }
            return res.redirect('/auth/login');
        }

        try {
            const resourceUserId = await getResourceUserId(req);
            
            // Allow if user owns the resource or has required role
            if (req.user.id === resourceUserId || req.user.hasPermission(requiredRole)) {
                return next();
            }

            if (req.xhr || req.headers.accept?.includes('application/json')) {
                return res.status(403).json({ error: 'Access denied' });
            }
            return res.status(403).render('error', {
                title: 'Access Denied',
                message: 'You do not have permission to access this resource.',
                user: req.user
            });
        } catch (error) {
            console.error('Ownership check error:', error);
            next(error);
        }
    };
};

// Task ownership middleware
export const requireTaskOwnership = (req, res, next) => {
    // Allow if user is admin or manager
    if (req.user.role === config.userRoles.ADMIN || req.user.role === config.userRoles.MANAGER) {
        return next();
    }

    // For members, check if they are assigned to the task or created it
    // This will be checked in the controller after fetching the task
    return next();
};

// Rate limiting middleware (simple implementation)
const requestCounts = new Map();

export const rateLimit = (maxRequests = 100, windowMs = 15 * 60 * 1000) => {
    return (req, res, next) => {
        const key = req.ip;
        const now = Date.now();
        
        if (!requestCounts.has(key)) {
            requestCounts.set(key, { count: 1, resetTime: now + windowMs });
            return next();
        }
        
        const requestData = requestCounts.get(key);
        
        if (now > requestData.resetTime) {
            requestData.count = 1;
            requestData.resetTime = now + windowMs;
            return next();
        }
        
        if (requestData.count >= maxRequests) {
            return res.status(429).json({
                error: 'Too many requests, please try again later'
            });
        }
        
        requestData.count++;
        next();
    };
};